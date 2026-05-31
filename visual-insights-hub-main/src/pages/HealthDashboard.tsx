import { useMemo, useState } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { useOpportunities, type DbOpportunity } from '@/hooks/useOpportunities';
import { computeHealth, getHealthCategory, type HealthCategory, type HealthInsight } from '@/lib/healthScore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Info } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, CalendarDays, CheckCircle2, ChevronDown, ChevronRight,
  Clock, DollarSign, Filter, Flame, Lightbulb, Minus, Search, Sparkles, Target, TrendingUp, Users, XCircle, Zap, Send, X,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip as RTooltip,
  RadialBarChart, RadialBar, Legend, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  PieChart, Pie, Cell, LabelList,
} from 'recharts';
import { cn } from '@/lib/utils';

const HEALTH_COLORS: Record<HealthCategory, string> = {
  Excellent: '#059669',
  Healthy: '#10b981',
  Moderate: '#f59e0b',
  Risky: '#f97316',
  Critical: '#ef4444',
};

type EnrichedOpp = DbOpportunity & { health: HealthInsight };

function HealthRing({ score, size = 64 }: { score: number; size?: number }) {
  const { color } = getHealthCategory(score);
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  return (
    <div className="relative inline-flex" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="hsl(var(--muted))" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke}
          fill="none" strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-sm font-bold">{score}</div>
    </div>
  );
}

function HealthScoreInfoButton() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-primary"
          aria-label="How is the health score calculated?"
          title="How is the health score calculated?"
        >
          <Info className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl p-0">
        <DialogHeader className="px-6 pt-6">
          <DialogTitle className="flex items-center gap-2">
            <Info className="h-5 w-5 text-primary" />
            How the Health Score is Calculated
          </DialogTitle>
          <DialogDescription>
            End-to-end breakdown of the metrics, weights, and rules that determine each opportunity's score (0–100) and category.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[70vh] px-6 pb-6">
          <div className="space-y-5 text-sm leading-relaxed pr-2">
            <section>
              <h3 className="font-semibold text-base mb-1">1. Scoring Model Overview</h3>
              <p className="text-muted-foreground">
                Each opportunity is scored 0–100 using a <b>weighted multi-dimensional engine</b> driven only
                by internal CRM activity and lifecycle behavior. The engine is modular — administrators can
                tune weights, thresholds and rules from configuration without code changes, and the
                architecture supports future AI/ML enhancements over historical patterns.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">2. Five Scoring Dimensions</h3>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li><b>Engagement Score (40%)</b> — recency of updates, stage activity, follow-ups, notes, attachments, ownership.</li>
                <li><b>Deal Momentum Score (25%)</b> — late-funnel stages, forward movement, stagnation penalties.</li>
                <li><b>Fit &amp; Revenue Score (20%)</b> — deal size, strategic value, multi-service breadth, qualification.</li>
                <li><b>Activity Quality Score (15%)</b> — proposal/POC progress, scripts, business value, notes.</li>
                <li><b>Risk Penalty</b> — subtracted from the weighted total.</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">3. Engagement — Recency Bands</h3>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>0–3 days since update → <code className="px-1 rounded bg-muted">+35</code></li>
                <li>4–7 days → <code className="px-1 rounded bg-muted">+25</code></li>
                <li>8–14 days → <code className="px-1 rounded bg-muted">+10</code></li>
                <li>15–21 days → <code className="px-1 rounded bg-muted">−10</code></li>
                <li>&gt;21 days → <code className="px-1 rounded bg-muted">−25</code></li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">4. Stage Movement Rules</h3>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>Stage progressed within 7 days → <code className="px-1 rounded bg-muted">+25</code></li>
                <li>Stage updated within 14 days → <code className="px-1 rounded bg-muted">+15</code></li>
                <li>No movement &gt;21 days → <code className="px-1 rounded bg-muted">−15</code></li>
                <li>Stage rollback / reopen → <code className="px-1 rounded bg-muted">−20</code></li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">5. Follow-up Task Rules</h3>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>Completed task → <code className="px-1 rounded bg-muted">+15</code></li>
                <li>Upcoming task scheduled → <code className="px-1 rounded bg-muted">+10</code></li>
                <li>Overdue task → <code className="px-1 rounded bg-muted">−10</code></li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">6. Deal Momentum</h3>
              <p className="text-muted-foreground">
                Late-funnel stages (Proposal, Negotiation, Pilot, POC) earn a <b>+30</b> bonus.
                Fresh deals (&lt;30 days) earn a <b>+20</b> forward-movement bonus. Stagnation beyond 14 days
                deducts <b>−8 per week</b>. Closed-Won floors momentum at 100; Closed-Lost caps it at 10.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">7. Fit &amp; Revenue</h3>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>Deal ≥ $100K → <code className="px-1 rounded bg-muted">+40</code> · ≥ $25K → <code className="px-1 rounded bg-muted">+25</code> · &lt; $25K → <code className="px-1 rounded bg-muted">+10</code></li>
                <li>Multi-service (≥2 source/target tech captured) → <code className="px-1 rounded bg-muted">+15</code></li>
                <li>Well-qualified account (partner + contact + product) → <code className="px-1 rounded bg-muted">+10</code></li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">8. Activity Quality</h3>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>Reached Proposal / POC stage → <code className="px-1 rounded bg-muted">+25</code></li>
                <li>Scripts / objects captured → <code className="px-1 rounded bg-muted">+20</code></li>
                <li>Business value defined → <code className="px-1 rounded bg-muted">+15</code></li>
                <li>Detailed notes (&gt;20 chars) → <code className="px-1 rounded bg-muted">+15</code></li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">9. Risk Penalty</h3>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>No updates &gt;14 days → <code className="px-1 rounded bg-muted">−15</code></li>
                <li>No stage movement &gt;21 days → <code className="px-1 rounded bg-muted">−10</code></li>
                <li>Missing opportunity value → <code className="px-1 rounded bg-muted">−5</code></li>
                <li>Reopened opportunity → <code className="px-1 rounded bg-muted">−15</code></li>
                <li>High-value (&ge;$100K) stagnant deal → <code className="px-1 rounded bg-muted">−20</code></li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">10. Final Formula</h3>
              <pre className="bg-muted/60 rounded-lg p-3 text-xs overflow-x-auto whitespace-pre-wrap">
{`HealthScore = (EngagementScore   × 0.40)
            + (DealMomentumScore × 0.25)
            + (FitScore          × 0.20)
            + (ActivityQuality   × 0.15)
            −  RiskPenalty

score = clamp(round(HealthScore), 0, 100)`}
              </pre>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">11. Health Categories</h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-2 p-2 rounded-md border"><span className="h-3 w-3 rounded-full" style={{ background: '#059669' }} /><span><b>Excellent</b> — 90–100</span></div>
                <div className="flex items-center gap-2 p-2 rounded-md border"><span className="h-3 w-3 rounded-full" style={{ background: '#10b981' }} /><span><b>Healthy</b> — 75–89</span></div>
                <div className="flex items-center gap-2 p-2 rounded-md border"><span className="h-3 w-3 rounded-full" style={{ background: '#f59e0b' }} /><span><b>Moderate</b> — 60–74</span></div>
                <div className="flex items-center gap-2 p-2 rounded-md border"><span className="h-3 w-3 rounded-full" style={{ background: '#f97316' }} /><span><b>Risky</b> — 40–59</span></div>
                <div className="flex items-center gap-2 p-2 rounded-md border col-span-2"><span className="h-3 w-3 rounded-full" style={{ background: '#ef4444' }} /><span><b>Critical</b> — &lt; 40</span></div>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">12. Trend Indicators</h3>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li><b>▲ Improving</b> — recent activity within 7 days</li>
                <li><b>▬ Stable</b> — 8–21 days since activity</li>
                <li><b>▼ Declining</b> — &gt;21 days idle</li>
                <li><b>⚠ At Risk</b> — score &lt; 40</li>
                <li><b>🔥 Hot Deal</b> — score ≥ 90</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">13. Suggested Actions (dynamic)</h3>
              <p className="text-muted-foreground">
                Generated per opportunity from inactivity, stagnant stages, overdue follow-ups, missing
                value, and risk patterns — e.g. <i>“Reach out today — 14+ day silence”</i>,
                <i> “Confirm pricing acceptance with client”</i>, <i>“High-value deal at risk — assign senior owner”</i>.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">14. Score Transparency</h3>
              <p className="text-muted-foreground">
                Every score exposes its <b>positive contributors</b>, <b>negative contributors</b> and
                <b> recommended next actions</b> via the opportunity drill-down, so sales teams can see
                exactly why a deal is healthy or at risk.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-1">15. Modular &amp; Future-Ready</h3>
              <p className="text-muted-foreground">
                Weights, thresholds and rules live in a single configuration object
                (<code className="px-1 rounded bg-muted">DEFAULT_HEALTH_CONFIG</code>) and can be overridden
                per scoring run. This same surface is where future AI/ML scoring (trained on historical
                opportunity outcomes) will plug in without changing dashboards or downstream consumers.
              </p>
            </section>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

function KpiCard({
  title, value, icon: Icon, trend, trendLabel, accent, sparkline,
}: {
  title: string; value: string | number; icon: any; trend?: 'up' | 'down' | 'flat';
  trendLabel?: string; accent?: string; sparkline?: number[];
}) {
  const TrendIcon = trend === 'up' ? ArrowUpRight : trend === 'down' ? ArrowDownRight : Minus;
  const trendClr = trend === 'up' ? 'text-emerald-500' : trend === 'down' ? 'text-red-500' : 'text-muted-foreground';
  const data = (sparkline || []).map((v, i) => ({ i, v }));
  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
            <p className="text-2xl font-bold tracking-tight">{value}</p>
            {trendLabel && (
              <div className={cn('flex items-center gap-1 text-xs', trendClr)}>
                <TrendIcon className="h-3 w-3" />
                <span>{trendLabel}</span>
              </div>
            )}
          </div>
          <div className="rounded-lg p-2.5" style={{ background: accent ? `${accent}20` : 'hsl(var(--accent))' }}>
            <Icon className="h-5 w-5" style={{ color: accent || 'hsl(var(--accent-foreground))' }} />
          </div>
        </div>
        {data.length > 1 && (
          <div className="h-10 mt-2 -mx-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id={`g-${title}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={accent || 'hsl(var(--primary))'} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={accent || 'hsl(var(--primary))'} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area dataKey="v" stroke={accent || 'hsl(var(--primary))'} fill={`url(#g-${title})`} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function HealthDashboard() {
  const { data: opportunities = [], isLoading } = useOpportunities();
  const [search, setSearch] = useState('');
  const [partnerFilter, setPartnerFilter] = useState<string>('all');
  const [healthFilter, setHealthFilter] = useState<string>('all');
  const [stagesSelected, setStagesSelected] = useState<string[]>([]);
  const [creatorFilter, setCreatorFilter] = useState<string>('all');
  const [dealTypeFilter, setDealTypeFilter] = useState<string>('all');
  const [amountRange, setAmountRange] = useState<[number, number]>([0, 1_000_000]);
  const [selectedOpp, setSelectedOpp] = useState<EnrichedOpp | null>(null);
  const [expandedPartner, setExpandedPartner] = useState<string | null>(null);

  const enriched = useMemo<EnrichedOpp[]>(
    () => opportunities.map(o => ({ ...o, health: computeHealth(o) })),
    [opportunities]
  );

  const partners = useMemo(
    () => Array.from(new Set(opportunities.map(o => o.partner).filter(Boolean))),
    [opportunities]
  );
  const stages = useMemo(
    () => Array.from(new Set(opportunities.map(o => o.stage).filter(Boolean))),
    [opportunities]
  );
  const creators = useMemo(
    () => Array.from(new Set(opportunities.map(o => o.creator_name).filter(Boolean))) as string[],
    [opportunities]
  );
  const dealTypes = useMemo(
    () => Array.from(new Set(opportunities.map(o => o.deal_type).filter(Boolean))),
    [opportunities]
  );
  const maxAmount = useMemo(
    () => Math.max(100000, ...opportunities.map(o => o.amount || 0)),
    [opportunities]
  );

  const filtered = useMemo(() => {
    return enriched.filter(o => {
      if (search && !o.deal_name.toLowerCase().includes(search.toLowerCase()) &&
          !o.partner?.toLowerCase().includes(search.toLowerCase())) return false;
      if (partnerFilter !== 'all' && o.partner !== partnerFilter) return false;
      if (healthFilter !== 'all' && o.health.category !== healthFilter) return false;
      if (stagesSelected.length > 0 && !stagesSelected.includes(o.stage)) return false;
      if (creatorFilter !== 'all' && o.creator_name !== creatorFilter) return false;
      if (dealTypeFilter !== 'all' && o.deal_type !== dealTypeFilter) return false;
      const amt = o.amount || 0;
      if (amt < amountRange[0] || amt > amountRange[1]) return false;
      return true;
    });
  }, [enriched, search, partnerFilter, healthFilter, stagesSelected, creatorFilter, dealTypeFilter, amountRange]);

  const activeFilterCount = [
    partnerFilter !== 'all', healthFilter !== 'all', stagesSelected.length > 0,
    creatorFilter !== 'all', dealTypeFilter !== 'all',
    amountRange[0] > 0 || amountRange[1] < maxAmount,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setPartnerFilter('all'); setHealthFilter('all'); setStagesSelected([]);
    setCreatorFilter('all'); setDealTypeFilter('all'); setAmountRange([0, maxAmount]); setSearch('');
  };

  const metrics = useMemo(() => {
    const total = filtered.length;
    const closed = filtered.filter(o => o.stage?.startsWith('Closed') || ['Project completed', 'Amount received'].includes(o.stage));
    const won = filtered.filter(o => o.stage === 'Closed Won' || o.stage === 'Amount received');
    const lost = filtered.filter(o => o.stage === 'Closed Lost' || o.stage === 'Closed-Lost to Competition');
    const active = filtered.filter(o => !o.stage?.startsWith('Closed') && !['Project completed', 'Amount received'].includes(o.stage));
    const aging = active.filter(o => o.health.daysSinceActivity > 15);
    const followupPending = active.filter(o => o.health.daysSinceActivity > 7);
    const proposal = filtered.filter(o => ['Proposal/Price Quote', 'Proposal', 'Negotiation/Review', 'Negotiation'].includes(o.stage));
    const highPrio = filtered.filter(o => (o.amount || 0) > 100000 && !o.stage?.startsWith('Closed'));
    const pipelineValue = active.reduce((s, o) => s + (o.amount || 0), 0);
    const avgAging = active.length ? Math.round(active.reduce((s, o) => s + o.health.age, 0) / active.length) : 0;
    const avgResponse = active.length ? Math.round(active.reduce((s, o) => s + o.health.daysSinceActivity, 0) / active.length) : 0;
    const conversion = total ? Math.round((won.length / Math.max(1, closed.length)) * 100) : 0;
    return {
      total, active: active.length, aging: aging.length, won: won.length, lost: lost.length,
      proposal: proposal.length, highPrio: highPrio.length, followupPending: followupPending.length,
      pipelineValue, avgAging, avgResponse, conversion,
    };
  }, [filtered]);

  const healthDistribution = useMemo(() => {
    const buckets: Record<HealthCategory, number> = { Excellent: 0, Healthy: 0, Moderate: 0, Risky: 0, Critical: 0 };
    filtered.forEach(o => { buckets[o.health.category]++; });
    return Object.entries(buckets).map(([name, value]) => ({ name, value, fill: HEALTH_COLORS[name as HealthCategory] }));
  }, [filtered]);

  const stageDistribution = useMemo(() => {
    const map = new Map<string, { count: number; value: number; agingSum: number }>();
    filtered.forEach(o => {
      const k = o.stage || 'Unknown';
      const cur = map.get(k) || { count: 0, value: 0, agingSum: 0 };
      cur.count++;
      cur.value += o.amount || 0;
      cur.agingSum += o.health.age;
      map.set(k, cur);
    });
    return Array.from(map.entries()).map(([stage, v]) => ({
      stage, count: v.count, value: v.value, avgAging: Math.round(v.agingSum / v.count),
    }));
  }, [filtered]);

  const partnerHealth = useMemo(() => {
    const map = new Map<string, { count: number; scoreSum: number; value: number }>();
    filtered.forEach(o => {
      const k = o.partner || 'Unknown';
      const cur = map.get(k) || { count: 0, scoreSum: 0, value: 0 };
      cur.count++; cur.scoreSum += o.health.score; cur.value += o.amount || 0;
      map.set(k, cur);
    });
    return Array.from(map.entries())
      .map(([partner, v]) => ({ partner, count: v.count, avgScore: Math.round(v.scoreSum / v.count), value: v.value }))
      .sort((a, b) => b.value - a.value).slice(0, 8);
  }, [filtered]);

  const partnerMatrix = useMemo(() => {
    const map = new Map<string, EnrichedOpp[]>();
    filtered.forEach(o => {
      const k = o.partner || 'Unknown';
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(o);
    });
    return Array.from(map.entries()).map(([partner, deals]) => {
      const active = deals.filter(d => !d.stage?.startsWith('Closed') && !['Project completed', 'Amount received'].includes(d.stage));
      const won = deals.filter(d => d.stage === 'Closed Won' || d.stage === 'Amount received').length;
      const closed = deals.filter(d => d.stage?.startsWith('Closed') || ['Project completed', 'Amount received'].includes(d.stage)).length;
      const value = deals.reduce((s, d) => s + (d.amount || 0), 0);
      const avgScore = Math.round(deals.reduce((s, d) => s + d.health.score, 0) / deals.length);
      const successRate = closed ? Math.round((won / closed) * 100) : 0;
      return { partner, deals, total: deals.length, active: active.length, value, avgScore, successRate };
    }).sort((a, b) => b.value - a.value);
  }, [filtered]);

  const managerPerf = useMemo(() => {
    const map = new Map<string, { count: number; scoreSum: number; respSum: number; won: number; closed: number }>();
    filtered.forEach(o => {
      const k = o.creator_name || 'Unknown';
      const cur = map.get(k) || { count: 0, scoreSum: 0, respSum: 0, won: 0, closed: 0 };
      cur.count++; cur.scoreSum += o.health.score; cur.respSum += o.health.daysSinceActivity;
      if (o.stage === 'Closed Won' || o.stage === 'Amount received') cur.won++;
      if (o.stage?.startsWith('Closed') || ['Project completed', 'Amount received'].includes(o.stage)) cur.closed++;
      map.set(k, cur);
    });
    return Array.from(map.entries()).map(([name, v]) => ({
      name, count: v.count, avgScore: Math.round(v.scoreSum / v.count),
      avgResp: Math.round(v.respSum / v.count),
      conversion: v.closed ? Math.round((v.won / v.closed) * 100) : 0,
    })).sort((a, b) => b.avgScore - a.avgScore);
  }, [filtered]);

  const aging = useMemo(
    () => filtered.filter(o => !o.stage?.startsWith('Closed')).sort((a, b) => b.health.daysSinceActivity - a.health.daysSinceActivity),
    [filtered]
  );

  const alerts = useMemo(() => {
    return filtered
      .filter(o => o.health.category === 'Critical' || o.health.category === 'Risky')
      .filter(o => !o.stage?.startsWith('Closed'))
      .sort((a, b) => a.health.score - b.health.score)
      .slice(0, 12);
  }, [filtered]);

  const formatCurrency = (n: number) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  const sampleSpark = (seed: number) => Array.from({ length: 8 }, (_, i) => Math.max(1, Math.round(seed * (0.6 + Math.sin(i + seed) * 0.3 + i * 0.05))));

  if (isLoading) {
    return (
      <AppLayout title="Health Score Dashboard" description="Real-time intelligence on opportunity health, aging, and pipeline risks.">
        <div className="p-6 space-y-4">
          <Skeleton className="h-10 w-72" />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
          </div>
          <Skeleton className="h-96" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Health Score Dashboard" description="Real-time intelligence on opportunity health, aging, and pipeline risks.">
      <div className="p-4 md:p-6 space-y-6 max-w-[1600px] mx-auto">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Activity className="h-7 w-7 text-primary" />
              Health Score Dashboard
              <HealthScoreInfoButton />
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Real-time intelligence on opportunity health, aging, and pipeline risks.
            </p>
          </div>
        </div>

        {/* Sticky Advanced Filter Bar */}
        <div className="sticky top-0 z-30 -mx-4 md:-mx-6 px-4 md:px-6 py-3 bg-background/85 backdrop-blur-md border-b">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search deal name or partner…" className="pl-8 rounded-xl" />
            </div>
            <Select value={partnerFilter} onValueChange={setPartnerFilter}>
              <SelectTrigger className="w-44 rounded-xl"><SelectValue placeholder="Partner" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Partners</SelectItem>
                {partners.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={dealTypeFilter} onValueChange={setDealTypeFilter}>
              <SelectTrigger className="w-40 rounded-xl"><SelectValue placeholder="Partner Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {dealTypes.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="rounded-xl gap-2 h-10">
                  <Filter className="h-4 w-4" />
                  Stage{stagesSelected.length > 0 && <Badge variant="secondary" className="ml-1">{stagesSelected.length}</Badge>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64 p-2 max-h-72 overflow-y-auto">
                {stages.map(s => (
                  <label key={s} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-accent cursor-pointer text-sm">
                    <Checkbox
                      checked={stagesSelected.includes(s)}
                      onCheckedChange={(c) => setStagesSelected(prev => c ? [...prev, s] : prev.filter(x => x !== s))}
                    />
                    {s}
                  </label>
                ))}
              </PopoverContent>
            </Popover>
            <Select value={creatorFilter} onValueChange={setCreatorFilter}>
              <SelectTrigger className="w-44 rounded-xl"><SelectValue placeholder="Created By" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Owners</SelectItem>
                {creators.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="rounded-xl gap-2 h-10">
                  <DollarSign className="h-4 w-4" />
                  Amount: ${formatCurrency(amountRange[0])}–${formatCurrency(amountRange[1])}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-72 space-y-3">
                <p className="text-xs font-medium text-muted-foreground">Amount Range</p>
                <Slider
                  min={0} max={maxAmount} step={Math.max(1000, Math.round(maxAmount / 100))}
                  value={amountRange} onValueChange={(v) => setAmountRange([v[0], v[1]] as [number, number])}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>${formatCurrency(amountRange[0])}</span>
                  <span>${formatCurrency(amountRange[1])}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {[[0, 50000], [50000, 100000], [100000, 250000], [250000, maxAmount]].map(([a, b]) => (
                    <Button key={`${a}-${b}`} size="sm" variant="outline" className="h-7 text-xs"
                      onClick={() => setAmountRange([a, b] as [number, number])}>
                      ${formatCurrency(a)}–${formatCurrency(b)}
                    </Button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
            <Select value={healthFilter} onValueChange={setHealthFilter}>
              <SelectTrigger className="w-36 rounded-xl"><SelectValue placeholder="Health" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Health</SelectItem>
                <SelectItem value="Healthy">Healthy</SelectItem>
                <SelectItem value="Moderate">Moderate</SelectItem>
                <SelectItem value="Risky">Risky</SelectItem>
                <SelectItem value="Critical">Critical</SelectItem>
              </SelectContent>
            </Select>
            {(activeFilterCount > 0 || search) && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 text-muted-foreground">
                <X className="h-3.5 w-3.5" /> Clear
              </Button>
            )}
          </div>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          <KpiCard title="Total RFPs" value={metrics.total} icon={Target} trend="up" trendLabel={`${metrics.total} total`} accent="hsl(152 60% 45%)" sparkline={sampleSpark(metrics.total || 5)} />
          <KpiCard title="Active" value={metrics.active} icon={Zap} trend="up" accent="hsl(199 89% 48%)" sparkline={sampleSpark(metrics.active || 4)} />
          <KpiCard title="Aging > 15d" value={metrics.aging} icon={Clock} trend={metrics.aging > 0 ? 'down' : 'up'} accent="hsl(25 95% 53%)" sparkline={sampleSpark(metrics.aging || 2)} />
          <KpiCard title="High Priority" value={metrics.highPrio} icon={Flame} accent="hsl(0 84% 60%)" sparkline={sampleSpark(metrics.highPrio || 2)} />
          <KpiCard title="Follow-up Pending" value={metrics.followupPending} icon={AlertTriangle} accent="hsl(48 96% 53%)" sparkline={sampleSpark(metrics.followupPending || 3)} />
          <KpiCard title="Proposals Sent" value={metrics.proposal} icon={Send} accent="hsl(262 83% 58%)" sparkline={sampleSpark(metrics.proposal || 2)} />
          <KpiCard title="Won" value={metrics.won} icon={CheckCircle2} trend="up" accent="hsl(152 60% 45%)" sparkline={sampleSpark(metrics.won || 1)} />
          <KpiCard title="Lost" value={metrics.lost} icon={XCircle} trend="down" accent="hsl(0 84% 60%)" sparkline={sampleSpark(metrics.lost || 1)} />
          <KpiCard title="Avg Response" value={`${metrics.avgResponse}d`} icon={Activity} accent="hsl(199 89% 48%)" sparkline={sampleSpark(metrics.avgResponse || 3)} />
          <KpiCard title="Avg Aging" value={`${metrics.avgAging}d`} icon={Clock} accent="hsl(25 95% 53%)" sparkline={sampleSpark(metrics.avgAging || 5)} />
          <KpiCard title="Pipeline Value" value={`$${formatCurrency(metrics.pipelineValue)}`} icon={DollarSign} trend="up" accent="hsl(152 60% 45%)" sparkline={sampleSpark(Math.max(5, Math.round(metrics.pipelineValue / 10000)))} />
          <KpiCard title="Conversion" value={`${metrics.conversion}%`} icon={TrendingUp} trend={metrics.conversion >= 50 ? 'up' : 'down'} accent="hsl(262 83% 58%)" sparkline={sampleSpark(metrics.conversion || 4)} />
        </div>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid grid-cols-3 md:grid-cols-6 w-full md:w-auto">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="aging">Aging</TabsTrigger>
            <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
            <TabsTrigger value="managers">Managers</TabsTrigger>
            <TabsTrigger value="partners">Partners</TabsTrigger>
            <TabsTrigger value="alerts">Alerts</TabsTrigger>
          </TabsList>

          {/* OVERVIEW */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="lg:col-span-1">
                <CardHeader><CardTitle className="text-base">Health Distribution</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer>
                      <PieChart margin={{ top: 24, right: 16, bottom: 16, left: 16 }}>
                        <Pie
                          data={healthDistribution.filter(d => d.value > 0)}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="55%"
                          innerRadius={42}
                          outerRadius={78}
                          paddingAngle={2}
                          labelLine={{ stroke: 'hsl(var(--muted-foreground))', strokeWidth: 1 }}
                          label={({ name, value, percent }) =>
                            `${name}: ${value} (${Math.round((percent || 0) * 100)}%)`
                          }
                          style={{ fontSize: 11 }}
                        >
                          {healthDistribution.filter(d => d.value > 0).map((entry, i) => (
                            <Cell key={i} fill={entry.fill} stroke="hsl(var(--background))" strokeWidth={2} />
                          ))}
                        </Pie>
                        <RTooltip formatter={(v: any, n: any) => [`${v}`, n]} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader><CardTitle className="text-base">Pipeline by Stage</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer>
                      <BarChart data={stageDistribution} margin={{ top: 24, right: 16, left: 0, bottom: 8 }}>
                        <XAxis dataKey="stage" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={70} />
                        <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                        <RTooltip cursor={{ fill: 'hsl(var(--muted))' }} />
                        <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]}>
                          <LabelList dataKey="count" position="top" style={{ fontSize: 11, fontWeight: 600, fill: 'hsl(var(--foreground))' }} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="rounded-xl shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Opportunity Health Profiles</CardTitle>
                <Badge variant="outline" className="text-xs">{filtered.length} shown</Badge>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filtered.slice(0, 12).map(o => (
                    <button
                      key={o.id}
                      onClick={() => setSelectedOpp(o)}
                      className="text-left rounded-xl border bg-card p-4 hover:shadow-md hover:border-primary/40 transition-all focus:outline-none focus:ring-2 focus:ring-primary/40"
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold truncate text-sm">{o.deal_name}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">
                              {(o.partner || '?').charAt(0).toUpperCase()}
                            </div>
                            <p className="text-xs text-muted-foreground truncate">{o.partner}</p>
                          </div>
                        </div>
                        <HealthRing score={o.health.score} size={62} />
                      </div>
                      <div className="grid grid-cols-3 gap-2 mb-3">
                        <div className="text-center rounded-lg bg-muted/40 py-1.5">
                          <p className="text-[10px] text-muted-foreground uppercase">Days/Stage</p>
                          <p className="text-sm font-semibold tabular-nums">{o.health.age}d</p>
                        </div>
                        <div className="text-center rounded-lg bg-muted/40 py-1.5">
                          <p className="text-[10px] text-muted-foreground uppercase">Last Act.</p>
                          <p className="text-sm font-semibold tabular-nums">{o.health.daysSinceActivity}d</p>
                        </div>
                        <div className="text-center rounded-lg bg-muted/40 py-1.5">
                          <p className="text-[10px] text-muted-foreground uppercase">Value</p>
                          <p className="text-sm font-semibold tabular-nums">${formatCurrency(o.amount || 0)}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <Badge className="text-xs rounded-full border" style={{ background: `${o.health.color}1a`, color: o.health.color, borderColor: `${o.health.color}55` }}>
                          {o.health.category}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground truncate ml-2">{o.stage}</span>
                      </div>
                    </button>
                  ))}
                  {filtered.length === 0 && (
                    <p className="col-span-full text-center text-muted-foreground py-8 text-sm">No opportunities match the current filters.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* AGING */}
          <TabsContent value="aging">
            <Card>
              <CardHeader><CardTitle className="text-base">Aging & Follow-up Monitor</CardTitle></CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Deal</TableHead>
                      <TableHead>Partner</TableHead>
                      <TableHead>Account Mgr</TableHead>
                      <TableHead>Stage</TableHead>
                      <TableHead className="text-right">Days Idle</TableHead>
                      <TableHead className="text-right">Age</TableHead>
                      <TableHead>Health</TableHead>
                      <TableHead>Suggested Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {aging.slice(0, 25).map(o => (
                      <TableRow key={o.id}>
                        <TableCell className="font-medium">{o.deal_name}</TableCell>
                        <TableCell className="text-muted-foreground">{o.partner}</TableCell>
                        <TableCell className="text-muted-foreground">{o.creator_name}</TableCell>
                        <TableCell><Badge variant="outline">{o.stage}</Badge></TableCell>
                        <TableCell className="text-right tabular-nums">
                          <span className={cn(o.health.daysSinceActivity > 14 && 'text-red-500 font-semibold')}>
                            {o.health.daysSinceActivity}d
                          </span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{o.health.age}d</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-12"><Progress value={o.health.score} /></div>
                            <span className="text-xs font-semibold" style={{ color: o.health.color }}>{o.health.score}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">{o.health.suggestedAction}</TableCell>
                      </TableRow>
                    ))}
                    {aging.length === 0 && (
                      <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No aging opportunities — all deals are active.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* PIPELINE — Kanban */}
          <TabsContent value="pipeline">
            <div className="overflow-x-auto pb-4">
              <div className="flex gap-3 min-w-max">
                {stageDistribution.map(s => {
                  const items = filtered.filter(o => o.stage === s.stage).slice(0, 6);
                  return (
                    <div key={s.stage} className="w-72 flex-shrink-0 bg-muted/30 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold text-sm">{s.stage}</h3>
                        <Badge variant="secondary">{s.count}</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground mb-3 flex justify-between">
                        <span>${formatCurrency(s.value)}</span>
                        <span>~{s.avgAging}d avg</span>
                      </div>
                      <div className="space-y-2">
                        {items.map(o => (
                          <div key={o.id} className="bg-card rounded-md p-3 border hover:shadow-sm transition-shadow">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-medium text-sm truncate flex-1">{o.deal_name}</p>
                              <span className="text-xs font-bold" style={{ color: o.health.color }}>{o.health.score}</span>
                            </div>
                            <p className="text-xs text-muted-foreground truncate mt-0.5">{o.partner}</p>
                            <div className="flex items-center justify-between mt-2">
                              <span className="text-xs font-semibold">${formatCurrency(o.amount || 0)}</span>
                              <Badge variant="outline" className="text-[10px] h-4" style={{ borderColor: `${o.health.color}60`, color: o.health.color }}>
                                {o.health.category}
                              </Badge>
                            </div>
                          </div>
                        ))}
                        {items.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No deals</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </TabsContent>

          {/* MANAGERS */}
          <TabsContent value="managers">
            <Card>
              <CardHeader><CardTitle className="text-base">Account Manager Performance</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Manager</TableHead>
                      <TableHead className="text-right">Active RFPs</TableHead>
                      <TableHead className="text-right">Avg Response</TableHead>
                      <TableHead className="text-right">Conversion</TableHead>
                      <TableHead>Avg Health</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {managerPerf.map(m => (
                      <TableRow key={m.name}>
                        <TableCell className="font-medium flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted-foreground" /> {m.name}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{m.count}</TableCell>
                        <TableCell className="text-right tabular-nums">{m.avgResp}d</TableCell>
                        <TableCell className="text-right tabular-nums">{m.conversion}%</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 max-w-xs">
                            <Progress value={m.avgScore} />
                            <span className="text-sm font-semibold w-8" style={{ color: getHealthCategory(m.avgScore).color }}>{m.avgScore}</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {managerPerf.length === 0 && (
                      <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No data yet.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* PARTNERS */}
          <TabsContent value="partners" className="space-y-4">
            <Card className="rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" /> Partner Performance Matrix
                </CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Partner</TableHead>
                      <TableHead className="text-right">Opportunities (Total / Active)</TableHead>
                      <TableHead>Avg Health Score</TableHead>
                      <TableHead className="text-right">Pipeline Value</TableHead>
                      <TableHead className="text-right">Success Rate</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {partnerMatrix.map(p => {
                      const cat = getHealthCategory(p.avgScore);
                      const isOpen = expandedPartner === p.partner;
                      return (
                        <Collapsible key={p.partner} asChild open={isOpen} onOpenChange={(o) => setExpandedPartner(o ? p.partner : null)}>
                          <>
                            <CollapsibleTrigger asChild>
                              <TableRow className="cursor-pointer">
                                <TableCell className="font-medium">
                                  <div className="flex items-center gap-2">
                                    {isOpen ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                                    <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                                      {p.partner.charAt(0).toUpperCase()}
                                    </div>
                                    {p.partner}
                                  </div>
                                </TableCell>
                                <TableCell className="text-right tabular-nums">{p.total} / <span className="text-emerald-600">{p.active}</span></TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-2 max-w-xs">
                                    <Progress value={p.avgScore} />
                                    <span className="text-sm font-semibold w-8" style={{ color: cat.color }}>{p.avgScore}</span>
                                  </div>
                                </TableCell>
                                <TableCell className="text-right tabular-nums font-semibold">${formatCurrency(p.value)}</TableCell>
                                <TableCell className="text-right tabular-nums">
                                  <Badge style={{ background: `${cat.color}1a`, color: cat.color, borderColor: `${cat.color}55` }} className="rounded-full">
                                    {p.successRate}%
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            </CollapsibleTrigger>
                            <CollapsibleContent asChild>
                              <TableRow className="bg-muted/20 hover:bg-muted/20">
                                <TableCell colSpan={5} className="p-0">
                                  <div className="p-3 space-y-1">
                                    {p.deals.map(d => (
                                      <button key={d.id} onClick={() => setSelectedOpp(d)} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-background transition-colors text-left">
                                        <HealthRing score={d.health.score} size={36} />
                                        <div className="flex-1 min-w-0">
                                          <p className="text-sm font-medium truncate">{d.deal_name}</p>
                                          <p className="text-xs text-muted-foreground truncate">{d.stage} · {d.creator_name}</p>
                                        </div>
                                        <span className="text-xs font-semibold tabular-nums">${formatCurrency(d.amount || 0)}</span>
                                        <Badge variant="outline" className="text-[10px]" style={{ borderColor: `${d.health.color}55`, color: d.health.color }}>
                                          {d.health.category}
                                        </Badge>
                                        <Button size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={(e) => { e.stopPropagation(); setPartnerFilter(p.partner); }}>
                                          <Filter className="h-3 w-3" /> Filter
                                        </Button>
                                      </button>
                                    ))}
                                  </div>
                                </TableCell>
                              </TableRow>
                            </CollapsibleContent>
                          </>
                        </Collapsible>
                      );
                    })}
                    {partnerMatrix.length === 0 && (
                      <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No partners match current filters.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card className="rounded-xl shadow-sm">
                <CardHeader><CardTitle className="text-base">Partner Pipeline Value</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer>
                      <BarChart data={partnerHealth} layout="vertical">
                        <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={v => `$${formatCurrency(v)}`} />
                        <YAxis dataKey="partner" type="category" tick={{ fontSize: 11 }} width={100} />
                        <RTooltip formatter={(v: number) => `$${formatCurrency(v)}`} />
                        <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-xl shadow-sm">
                <CardHeader><CardTitle className="text-base">Partner Health Snapshot</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {partnerHealth.map(p => (
                      <div key={p.partner} className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/40">
                        <HealthRing score={p.avgScore} size={44} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{p.partner}</p>
                          <p className="text-xs text-muted-foreground">{p.count} deals · ${formatCurrency(p.value)}</p>
                        </div>
                        <Badge style={{ background: `${getHealthCategory(p.avgScore).color}20`, color: getHealthCategory(p.avgScore).color }}>
                          {getHealthCategory(p.avgScore).category}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ALERTS */}
          <TabsContent value="alerts">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-orange-500" />
                  Risk & Alert Center
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {alerts.map(o => (
                    <div key={o.id} className="flex flex-col md:flex-row md:items-center gap-3 p-3 rounded-lg border" style={{ borderLeftColor: o.health.color, borderLeftWidth: 4 }}>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm">{o.deal_name}</p>
                          <Badge variant="outline" className="text-[10px]">{o.stage}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{o.partner} · {o.creator_name} · ${formatCurrency(o.amount || 0)}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground">{o.health.daysSinceActivity}d idle</span>
                        <Badge style={{ background: `${o.health.color}20`, color: o.health.color, borderColor: `${o.health.color}60` }}>
                          {o.health.category} · {o.health.score}
                        </Badge>
                      </div>
                      <p className="text-xs md:max-w-xs text-muted-foreground md:text-right">{o.health.suggestedAction}</p>
                    </div>
                  ))}
                  {alerts.length === 0 && (
                    <p className="text-center text-muted-foreground py-8">No active risks. All opportunities are healthy.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <OpportunityHealthDrawer opp={selectedOpp} onClose={() => setSelectedOpp(null)} />
    </AppLayout>
  );
}

function OpportunityHealthDrawer({ opp, onClose }: { opp: EnrichedOpp | null; onClose: () => void }) {
  if (!opp) return null;
  const fmt = (n: number) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  const { health } = opp;

  // Synthetic scoring breakdown for the radar
  const responseTime = Math.max(0, 100 - health.daysSinceActivity * 6);
  const stageMovement = ['Closed Won', 'Amount received', 'Project completed'].includes(opp.stage) ? 100
    : opp.stage?.startsWith('Closed') ? 20
    : ['Proposal/Price Quote', 'Negotiation/Review', 'Negotiation', 'Proposal'].includes(opp.stage) ? 80
    : ['Proof Of Concept (POC)', 'Pilot', 'POC / Pilot'].includes(opp.stage) ? 70 : 55;
  const technicalValidation = Math.min(100, 30 + (opp.total_script_count || 0) * 2);
  const dealSize = Math.min(100, Math.round(((opp.amount || 0) / 200000) * 100));
  const aging = Math.max(0, 100 - health.age);
  const radarData = [
    { factor: 'Response', value: Math.round(responseTime) },
    { factor: 'Stage', value: stageMovement },
    { factor: 'Technical', value: technicalValidation },
    { factor: 'Deal Size', value: dealSize },
    { factor: 'Aging', value: aging },
  ];

  const timeline = [
    { date: opp.updated_at, label: 'Last update', icon: Activity },
    { date: opp.opening_date, label: 'Opportunity opened', icon: CalendarDays },
    { date: opp.created_at, label: 'Created in DS Bridge', icon: Sparkles },
    ...(opp.closing_date ? [{ date: opp.closing_date, label: 'Target closing', icon: Target }] : []),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <Sheet open={!!opp} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <SheetTitle className="text-xl">{opp.deal_name}</SheetTitle>
              <SheetDescription className="flex items-center gap-2 mt-1">
                <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">
                  {(opp.partner || '?').charAt(0).toUpperCase()}
                </div>
                {opp.partner} · {opp.stage}
              </SheetDescription>
            </div>
            <HealthRing score={health.score} size={72} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge className="rounded-full" style={{ background: `${health.color}1a`, color: health.color, borderColor: `${health.color}55` }}>
              {health.category} · {health.score}/100
            </Badge>
            <Badge variant="outline" className="rounded-full">${fmt(opp.amount || 0)}</Badge>
            <Badge variant="outline" className="rounded-full">{health.daysSinceActivity}d since activity</Badge>
            <Badge variant="outline" className="rounded-full">{health.age}d old</Badge>
          </div>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          <Card className="rounded-xl shadow-sm">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Health Breakdown</CardTitle></CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="hsl(var(--border))" />
                    <PolarAngleAxis dataKey="factor" tick={{ fontSize: 11 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar dataKey="value" stroke={health.color} fill={health.color} fillOpacity={0.35} />
                    <RTooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-xl shadow-sm border-l-4" style={{ borderLeftColor: health.color }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-500" /> AI Next Best Action
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm font-medium">{health.suggestedAction}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Based on score {health.score}, {health.daysSinceActivity}d inactivity, current stage "{opp.stage}".
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-xl shadow-sm">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Activity Timeline</CardTitle></CardHeader>
            <CardContent>
              <ol className="relative border-l border-border ml-2 space-y-4">
                {timeline.map((t, i) => (
                  <li key={i} className="ml-4">
                    <div className="absolute -left-1.5 mt-1 h-3 w-3 rounded-full bg-primary" />
                    <p className="text-sm font-medium flex items-center gap-2">
                      <t.icon className="h-3.5 w-3.5 text-muted-foreground" /> {t.label}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(t.date), 'PPP')} · {formatDistanceToNow(new Date(t.date), { addSuffix: true })}
                    </p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          {opp.comments && (
            <Card className="rounded-xl shadow-sm">
              <CardHeader className="pb-2"><CardTitle className="text-sm">Latest Notes</CardTitle></CardHeader>
              <CardContent><p className="text-sm text-muted-foreground whitespace-pre-wrap">{opp.comments}</p></CardContent>
            </Card>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
