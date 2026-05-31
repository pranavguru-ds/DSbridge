import { differenceInDays, parseISO } from 'date-fns';
import type { DbOpportunity } from '@/hooks/useOpportunities';

// ===================== Types =====================
export type HealthCategory = 'Excellent' | 'Healthy' | 'Moderate' | 'Risky' | 'Critical';
export type TrendIndicator = 'up' | 'down' | 'flat' | 'risk' | 'hot';

export interface ScoreContributor {
  label: string;
  points: number; // can be negative
  reason?: string;
}

export interface ScoreDimension {
  raw: number;          // 0..100 raw dimension score (before weight)
  weighted: number;     // raw * weight
  contributors: ScoreContributor[];
}

export interface HealthInsight {
  // Backward-compatible fields used by the existing dashboard UI
  score: number;
  category: HealthCategory;
  color: string;
  daysSinceActivity: number;
  age: number;
  suggestedAction: string;
  trend: 'up' | 'down' | 'flat';

  // New transparent breakdown
  trendIndicator: TrendIndicator; // ▲ ▬ ▼ ⚠ 🔥
  dimensions: {
    engagement: ScoreDimension;
    momentum: ScoreDimension;
    fit: ScoreDimension;
    quality: ScoreDimension;
  };
  riskPenalty: { total: number; contributors: ScoreContributor[] };
  positives: ScoreContributor[];
  negatives: ScoreContributor[];
  recommendedActions: string[];
}

// ===================== Configurable engine =====================
// Admin-tunable weights, thresholds and rules. Designed so future UI / ML
// layers can override any value without touching scoring logic.
export interface HealthScoringConfig {
  weights: {
    engagement: number;   // default 0.40
    momentum: number;     // default 0.25
    fit: number;          // default 0.20
    quality: number;      // default 0.15
  };
  engagement: {
    recency: { d0_3: number; d4_7: number; d8_14: number; d15_21: number; dGt21: number };
    stage:   { progressed7: number; updated14: number; idle21: number; rollback: number };
    task:    { completed: number; upcoming: number; overdue: number };
  };
  momentum: {
    progressedStages: string[];        // proposal/negotiation/pilot/POC etc.
    progressedBonus: number;           // +pts when in those stages
    stagnantPenaltyPerWeek: number;    // -pts per week of stagnation beyond 14d
    forwardMovementBonus: number;
  };
  fit: {
    smallDeal: number; midDeal: number; largeDeal: number; strategic: number;
    smallThreshold: number; largeThreshold: number;
    multiServiceBonus: number;
    existingCustomerBonus: number;
  };
  quality: {
    hasComments: number;
    hasScripts: number;
    hasProposal: number;
    hasBusinessValue: number;
    stageProgressionBonus: number;
  };
  risk: {
    inactivity14: number;
    noStageMovement21: number;
    missingValue: number;
    reopened: number;
    highValueStagnant: number;
    highValueThreshold: number;
  };
  categories: {
    excellent: number; // >=
    healthy: number;
    moderate: number;
    risky: number;
  };
  closedWonStages: string[];
  closedLostStages: string[];
  reopenedStageHints: string[];
}

export const DEFAULT_HEALTH_CONFIG: HealthScoringConfig = {
  weights: { engagement: 0.40, momentum: 0.25, fit: 0.20, quality: 0.15 },
  engagement: {
    recency: { d0_3: 35, d4_7: 25, d8_14: 10, d15_21: -10, dGt21: -25 },
    stage:   { progressed7: 25, updated14: 15, idle21: -15, rollback: -20 },
    task:    { completed: 15, upcoming: 10, overdue: -10 },
  },
  momentum: {
    progressedStages: [
      'Proposal/Price Quote', 'Negotiation/Review', 'Pilot',
      'Proof Of Concept (POC)', 'Proposal', 'Negotiation', 'POC / Pilot',
    ],
    progressedBonus: 30,
    stagnantPenaltyPerWeek: 8,
    forwardMovementBonus: 20,
  },
  fit: {
    smallDeal: 10, midDeal: 25, largeDeal: 40, strategic: 20,
    smallThreshold: 25_000, largeThreshold: 100_000,
    multiServiceBonus: 15,
    existingCustomerBonus: 15,
  },
  quality: {
    hasComments: 15, hasScripts: 20, hasProposal: 25,
    hasBusinessValue: 15, stageProgressionBonus: 25,
  },
  risk: {
    inactivity14: 15, noStageMovement21: 10, missingValue: 5,
    reopened: 15, highValueStagnant: 20, highValueThreshold: 100_000,
  },
  categories: { excellent: 90, healthy: 75, moderate: 60, risky: 40 },
  closedWonStages: ['Closed Won', 'Amount received', 'Project completed'],
  closedLostStages: ['Closed Lost', 'Closed-Lost to Competition'],
  reopenedStageHints: ['Reopen', 'Reopened'],
};

// ===================== Helpers =====================
export function getHealthCategory(
  score: number,
  cfg: HealthScoringConfig = DEFAULT_HEALTH_CONFIG,
): { category: HealthCategory; color: string } {
  if (score >= cfg.categories.excellent) return { category: 'Excellent', color: '#059669' };
  if (score >= cfg.categories.healthy)   return { category: 'Healthy',   color: '#10b981' };
  if (score >= cfg.categories.moderate)  return { category: 'Moderate',  color: '#f59e0b' };
  if (score >= cfg.categories.risky)     return { category: 'Risky',     color: '#f97316' };
  return { category: 'Critical', color: '#ef4444' };
}

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const arrLen = (v: any) => (Array.isArray(v) ? v.length : 0);

// ===================== Dimension calculators =====================
function scoreEngagement(opp: DbOpportunity, daysIdle: number, cfg: HealthScoringConfig): ScoreDimension {
  const c: ScoreContributor[] = [];
  let s = 50; // baseline

  const r = cfg.engagement.recency;
  if (daysIdle <= 3)       { s += r.d0_3;  c.push({ label: 'Very recent activity (≤3d)', points: r.d0_3 }); }
  else if (daysIdle <= 7)  { s += r.d4_7;  c.push({ label: 'Recent activity (4–7d)',     points: r.d4_7 }); }
  else if (daysIdle <= 14) { s += r.d8_14; c.push({ label: 'Activity within 14 days',    points: r.d8_14 }); }
  else if (daysIdle <= 21) { s += r.d15_21; c.push({ label: 'Idle 15–21 days',           points: r.d15_21 }); }
  else                     { s += r.dGt21; c.push({ label: `Idle >21 days (${daysIdle}d)`, points: r.dGt21 }); }

  // Stage movement (proxied by updated_at vs opening_date because no audit log exists yet)
  const sm = cfg.engagement.stage;
  if (daysIdle <= 7)        { s += sm.progressed7; c.push({ label: 'Stage updated within 7 days', points: sm.progressed7 }); }
  else if (daysIdle <= 14)  { s += sm.updated14;   c.push({ label: 'Stage updated within 14 days', points: sm.updated14 }); }
  else if (daysIdle > 21)   { s += sm.idle21;      c.push({ label: 'No stage movement >21 days',  points: sm.idle21 }); }

  // Notes / comments
  if (opp.comments && opp.comments.trim().length > 0) {
    s += 8; c.push({ label: 'Notes / comments captured', points: 8 });
  }
  // Document/script attachments proxy
  const totalScripts =
    arrLen(opp.source_db_scripts) + arrLen(opp.target_db_scripts) +
    arrLen(opp.source_etl_scripts) + arrLen(opp.target_etl_scripts);
  if (totalScripts > 0) {
    s += 6; c.push({ label: 'Technical artifacts attached', points: 6 });
  }
  // Ownership activity
  if (opp.created_by) { s += 4; c.push({ label: 'Owned by team member', points: 4 }); }

  const raw = clamp(s);
  return { raw, weighted: raw * cfg.weights.engagement, contributors: c };
}

function scoreMomentum(opp: DbOpportunity, daysIdle: number, age: number, cfg: HealthScoringConfig): ScoreDimension {
  const c: ScoreContributor[] = [];
  let s = 50;
  const stage = opp.stage || '';

  if (cfg.closedWonStages.includes(stage)) {
    s = 100; c.push({ label: 'Deal won / completed', points: 50 });
  } else if (cfg.closedLostStages.includes(stage)) {
    s = 10;  c.push({ label: 'Deal lost', points: -40 });
  } else if (cfg.momentum.progressedStages.includes(stage)) {
    s += cfg.momentum.progressedBonus;
    c.push({ label: `Late-funnel stage (${stage})`, points: cfg.momentum.progressedBonus });
  } else {
    c.push({ label: `Early-funnel stage (${stage || 'n/a'})`, points: 0 });
  }

  if (daysIdle > 14 && !cfg.closedWonStages.includes(stage)) {
    const weeks = Math.floor((daysIdle - 14) / 7) + 1;
    const pen = -weeks * cfg.momentum.stagnantPenaltyPerWeek;
    s += pen; c.push({ label: `Stagnant ${weeks} week(s) past 14d`, points: pen });
  }
  if (age <= 30 && !cfg.closedLostStages.includes(stage)) {
    s += cfg.momentum.forwardMovementBonus;
    c.push({ label: 'Fresh opportunity (<30d)', points: cfg.momentum.forwardMovementBonus });
  }

  const raw = clamp(s);
  return { raw, weighted: raw * cfg.weights.momentum, contributors: c };
}

function scoreFit(opp: DbOpportunity, cfg: HealthScoringConfig): ScoreDimension {
  const c: ScoreContributor[] = [];
  let s = 30;
  const amt = opp.amount || 0;
  if (amt >= cfg.fit.largeThreshold)      { s += cfg.fit.largeDeal; c.push({ label: `Large deal ≥ $${cfg.fit.largeThreshold.toLocaleString()}`, points: cfg.fit.largeDeal }); }
  else if (amt >= cfg.fit.smallThreshold) { s += cfg.fit.midDeal;   c.push({ label: 'Mid-size deal', points: cfg.fit.midDeal }); }
  else if (amt > 0)                       { s += cfg.fit.smallDeal; c.push({ label: 'Small deal', points: cfg.fit.smallDeal }); }
  else                                    { c.push({ label: 'Missing deal value', points: 0 }); }

  // Multi-service: combination of DB + ETL or source + target tech captured
  const techs = [opp.source_db_tech, opp.target_db_tech, opp.source_etl_tech, opp.target_etl_tech].filter(Boolean).length;
  if (techs >= 2) { s += cfg.fit.multiServiceBonus; c.push({ label: 'Multi-service opportunity', points: cfg.fit.multiServiceBonus }); }

  // Strategic / existing-customer proxy: partner repeats across pipeline handled at aggregate layer.
  // Here we award when contact + partner + product are all set (well-qualified).
  if (opp.partner && opp.contact_name && opp.product_type) {
    s += cfg.fit.strategic / 2; c.push({ label: 'Well-qualified account', points: cfg.fit.strategic / 2 });
  }

  const raw = clamp(s);
  return { raw, weighted: raw * cfg.weights.fit, contributors: c };
}

function scoreQuality(opp: DbOpportunity, cfg: HealthScoringConfig): ScoreDimension {
  const c: ScoreContributor[] = [];
  let s = 30;
  if (opp.comments && opp.comments.length > 20) {
    s += cfg.quality.hasComments; c.push({ label: 'Detailed notes', points: cfg.quality.hasComments });
  }
  const totalScripts = (opp.total_script_count || 0) +
    arrLen(opp.source_db_scripts) + arrLen(opp.target_db_scripts) +
    arrLen(opp.source_etl_scripts) + arrLen(opp.target_etl_scripts);
  if (totalScripts > 0) { s += cfg.quality.hasScripts; c.push({ label: 'Scripts/objects captured', points: cfg.quality.hasScripts }); }

  if (cfg.momentum.progressedStages.includes(opp.stage)) {
    s += cfg.quality.hasProposal; c.push({ label: 'Reached proposal/POC stage', points: cfg.quality.hasProposal });
  }
  if ((opp.amount || 0) > 0) { s += cfg.quality.hasBusinessValue; c.push({ label: 'Business value defined', points: cfg.quality.hasBusinessValue }); }

  const raw = clamp(s);
  return { raw, weighted: raw * cfg.weights.quality, contributors: c };
}

function calcRiskPenalty(opp: DbOpportunity, daysIdle: number, cfg: HealthScoringConfig): { total: number; contributors: ScoreContributor[] } {
  const c: ScoreContributor[] = [];
  let total = 0;
  const isWon = cfg.closedWonStages.includes(opp.stage);
  if (!isWon && daysIdle > 14)  { total += cfg.risk.inactivity14;       c.push({ label: 'No updates >14 days', points: -cfg.risk.inactivity14 }); }
  if (!isWon && daysIdle > 21)  { total += cfg.risk.noStageMovement21;  c.push({ label: 'No stage movement >21 days', points: -cfg.risk.noStageMovement21 }); }
  if (!opp.amount || opp.amount <= 0) { total += cfg.risk.missingValue; c.push({ label: 'Missing opportunity value', points: -cfg.risk.missingValue }); }
  if (cfg.reopenedStageHints.some(h => (opp.stage || '').toLowerCase().includes(h.toLowerCase()))) {
    total += cfg.risk.reopened; c.push({ label: 'Reopened opportunity', points: -cfg.risk.reopened });
  }
  if ((opp.amount || 0) >= cfg.risk.highValueThreshold && daysIdle > 14 && !isWon) {
    total += cfg.risk.highValueStagnant;
    c.push({ label: 'High-value deal stagnant', points: -cfg.risk.highValueStagnant });
  }
  return { total, contributors: c };
}

// ===================== Main =====================
export function computeHealth(
  opp: DbOpportunity,
  config: HealthScoringConfig = DEFAULT_HEALTH_CONFIG,
): HealthInsight {
  const now = new Date();
  const updated = opp.updated_at ? parseISO(opp.updated_at) : now;
  const opened  = opp.opening_date ? parseISO(opp.opening_date) : now;
  const daysSinceActivity = Math.max(0, differenceInDays(now, updated));
  const age = Math.max(0, differenceInDays(now, opened));

  const engagement = scoreEngagement(opp, daysSinceActivity, config);
  const momentum   = scoreMomentum(opp, daysSinceActivity, age, config);
  const fit        = scoreFit(opp, config);
  const quality    = scoreQuality(opp, config);
  const risk       = calcRiskPenalty(opp, daysSinceActivity, config);

  const score = clamp(
    Math.round(engagement.weighted + momentum.weighted + fit.weighted + quality.weighted - risk.total),
  );
  const { category, color } = getHealthCategory(score, config);

  // Aggregate transparent contributors
  const all: ScoreContributor[] = [
    ...engagement.contributors, ...momentum.contributors,
    ...fit.contributors, ...quality.contributors,
  ];
  const positives = all.filter(x => x.points > 0).sort((a, b) => b.points - a.points);
  const negatives = [...all.filter(x => x.points < 0), ...risk.contributors].sort((a, b) => a.points - b.points);

  // Recommended actions (dynamic)
  const recommendedActions: string[] = [];
  const isWon = config.closedWonStages.includes(opp.stage);
  if (isWon) recommendedActions.push('Move to delivery / invoicing workflow');
  else {
    if (daysSinceActivity > 21) recommendedActions.push('Escalate — no contact in 3+ weeks');
    else if (daysSinceActivity > 14) recommendedActions.push('Reach out today — 14+ day silence');
    else if (daysSinceActivity > 7)  recommendedActions.push('Schedule a follow-up call within 24h');
    if (opp.stage === 'Proposal/Price Quote') recommendedActions.push('Confirm pricing acceptance with client');
    if (opp.stage === 'Proof Of Concept (POC)' || opp.stage === 'Pilot') recommendedActions.push('Drive technical validation milestones');
    if (!opp.amount || opp.amount <= 0) recommendedActions.push('Capture deal value to enable forecasting');
    if ((opp.amount || 0) >= config.risk.highValueThreshold && score < 60) recommendedActions.push('High-value deal at risk — assign senior owner');
    if (score < 40) recommendedActions.push('Risk review with sales leadership');
  }
  const suggestedAction = recommendedActions[0] || 'Monitor progress';

  // Trend / status indicator
  let trendIndicator: TrendIndicator;
  if (score >= 90) trendIndicator = 'hot';
  else if (score < 40) trendIndicator = 'risk';
  else if (daysSinceActivity <= 7) trendIndicator = 'up';
  else if (daysSinceActivity > 21) trendIndicator = 'down';
  else trendIndicator = 'flat';
  const trend: 'up' | 'down' | 'flat' =
    trendIndicator === 'up' || trendIndicator === 'hot' ? 'up'
    : trendIndicator === 'down' || trendIndicator === 'risk' ? 'down'
    : 'flat';

  return {
    score, category, color, daysSinceActivity, age,
    suggestedAction, trend, trendIndicator,
    dimensions: { engagement, momentum, fit, quality },
    riskPenalty: risk,
    positives, negatives, recommendedActions,
  };
}

export const TREND_GLYPH: Record<TrendIndicator, string> = {
  up: '▲', flat: '▬', down: '▼', risk: '⚠', hot: '🔥',
};
