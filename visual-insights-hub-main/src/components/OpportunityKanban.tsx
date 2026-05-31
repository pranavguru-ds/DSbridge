import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Calendar, DollarSign, Search, User, Clock, AlertTriangle, Flame,
  TrendingUp, Sparkles, Activity,
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { computeHealth } from '@/lib/healthScore';
import type { DbOpportunity, CurrencyType } from '@/hooks/useOpportunities';
import type { Stage } from '@/types/opportunity';

const STAGES: Stage[] = [
  'Qualification',
  'Needs Analysis',
  'Value Proposition',
  'Platform Demo',
  'Proof Of Concept (POC)',
  'Proposal/Price Quote',
  'Negotiation/Review',
  'Closed Won',
  'Closed Lost',
];

const STAGE_LABELS: Record<string, string> = {
  'Proof Of Concept (POC)': 'POC',
  'Proposal/Price Quote': 'Proposal',
  'Negotiation/Review': 'Negotiation',
};

const CURRENCY_SYMBOLS: Record<CurrencyType, string> = {
  USD: '$', EUR: '€', GBP: '£', INR: '₹', AUD: 'A$', CAD: 'C$', JPY: '¥', CNY: '¥',
};

function fmtMoney(amount: number, currency: CurrencyType = 'USD') {
  const sym = CURRENCY_SYMBOLS[currency] || '$';
  if (amount >= 1_000_000) return `${sym}${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `${sym}${(amount / 1_000).toFixed(1)}K`;
  return `${sym}${amount.toLocaleString()}`;
}

function healthAccent(score: number) {
  if (score >= 90) return { ring: 'ring-emerald-500/60', dot: 'bg-emerald-500', text: 'text-emerald-500' };
  if (score >= 75) return { ring: 'ring-emerald-400/50', dot: 'bg-emerald-400', text: 'text-emerald-400' };
  if (score >= 60) return { ring: 'ring-amber-400/60', dot: 'bg-amber-400', text: 'text-amber-400' };
  if (score >= 40) return { ring: 'ring-orange-500/60', dot: 'bg-orange-500', text: 'text-orange-500' };
  return { ring: 'ring-red-500/60', dot: 'bg-red-500', text: 'text-red-500' };
}

function priorityFor(amount: number, score: number): { label: string; cls: string } {
  if (amount >= 100_000 && score >= 75) return { label: 'High', cls: 'bg-red-500/15 text-red-500 border-red-500/30' };
  if (amount >= 25_000) return { label: 'Medium', cls: 'bg-amber-500/15 text-amber-500 border-amber-500/30' };
  return { label: 'Low', cls: 'bg-muted text-muted-foreground border-border' };
}

function winProbability(stage: string, score: number): number {
  const base: Record<string, number> = {
    Qualification: 10, 'Needs Analysis': 20, 'Value Proposition': 30, 'Platform Demo': 40,
    'Proof Of Concept (POC)': 55, 'Proposal/Price Quote': 70, 'Negotiation/Review': 85,
    'Closed Won': 100, 'Closed Lost': 0,
  };
  const b = base[stage] ?? 25;
  if (stage === 'Closed Won' || stage === 'Closed Lost') return b;
  return Math.max(0, Math.min(100, Math.round(b * 0.6 + score * 0.4)));
}

interface Props {
  opportunities: DbOpportunity[];
  onCardClick: (opp: DbOpportunity) => void;
}

export function OpportunityKanban({ opportunities, onCardClick }: Props) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [partnerFilter, setPartnerFilter] = useState('all');
  const [creatorFilter, setCreatorFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [healthFilter, setHealthFilter] = useState('all');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);
  const [confirmMove, setConfirmMove] = useState<{ opp: DbOpportunity; to: string } | null>(null);

  const partners = useMemo(
    () => Array.from(new Set(opportunities.map(o => o.partner).filter(Boolean))),
    [opportunities],
  );
  const creators = useMemo(
    () => Array.from(new Set(opportunities.map(o => o.creator_name).filter(Boolean))) as string[],
    [opportunities],
  );

  const enriched = useMemo(
    () => opportunities.map(o => {
      const health = computeHealth(o);
      return { ...o, health };
    }),
    [opportunities],
  );

  const filtered = useMemo(() => enriched.filter(o => {
    const q = search.toLowerCase();
    if (q && !o.deal_name.toLowerCase().includes(q) && !o.partner?.toLowerCase().includes(q)) return false;
    if (partnerFilter !== 'all' && o.partner !== partnerFilter) return false;
    if (creatorFilter !== 'all' && o.creator_name !== creatorFilter) return false;
    const p = priorityFor(o.amount || 0, o.health.score).label;
    if (priorityFilter !== 'all' && p !== priorityFilter) return false;
    if (healthFilter !== 'all') {
      const cat = o.health.category;
      if (healthFilter !== cat) return false;
    }
    return true;
  }), [enriched, search, partnerFilter, creatorFilter, priorityFilter, healthFilter]);

  const byStage = useMemo(() => {
    const m = new Map<string, typeof filtered>();
    STAGES.forEach(s => m.set(s, []));
    filtered.forEach(o => {
      const key = STAGES.includes(o.stage as Stage) ? o.stage : 'Qualification';
      m.get(key)!.push(o);
    });
    return m;
  }, [filtered]);

  const totals = useMemo(() => {
    const total = filtered.length;
    const totalValue = filtered.reduce((s, o) => s + (o.amount || 0), 0);
    const atRisk = filtered.filter(o => o.health.score < 40).length;
    const stuck = filtered.filter(o => o.health.daysSinceActivity > 21 && !o.stage.startsWith('Closed')).length;
    const won = filtered.filter(o => o.stage === 'Closed Won').length;
    const closedTotal = filtered.filter(o => o.stage.startsWith('Closed')).length;
    const winRatio = closedTotal ? Math.round((won / closedTotal) * 100) : 0;
    const avgAge = total ? Math.round(filtered.reduce((s, o) => s + o.health.age, 0) / total) : 0;
    return { total, totalValue, atRisk, stuck, winRatio, avgAge };
  }, [filtered]);

  async function persistStage(id: string, to: string) {
    const { error } = await supabase.from('opportunities').update({ stage: to }).eq('id', id);
    if (error) throw error;
  }

  async function moveCard(opp: DbOpportunity, to: string) {
    if (opp.stage === to) return;
    // Business validations
    if (to === 'Closed Won' && (!opp.amount || opp.amount <= 0)) {
      toast({ title: 'Cannot move to Closed Won', description: 'Deal value is required before closing as won.', variant: 'destructive' });
      return;
    }
    const fromIdx = STAGES.indexOf(opp.stage as Stage);
    const toIdx = STAGES.indexOf(to as Stage);
    if (to === 'Proposal/Price Quote' && fromIdx >= 0 && fromIdx < STAGES.indexOf('Proof Of Concept (POC)') - 1) {
      toast({ title: 'Stage skipped', description: 'Consider completing POC before moving to Proposal.', variant: 'default' });
    }
    if (to === 'Closed Lost') {
      setConfirmMove({ opp, to });
      return;
    }
    try {
      await persistStage(opp.id, to);
      toast({ title: 'Stage updated', description: `${opp.deal_name} → ${STAGE_LABELS[to] || to}` });
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
    } catch (e: any) {
      toast({ title: 'Update failed', description: e.message, variant: 'destructive' });
    }
  }

  async function confirmAndMove() {
    if (!confirmMove) return;
    try {
      await persistStage(confirmMove.opp.id, confirmMove.to);
      toast({ title: 'Marked as Closed Lost', description: confirmMove.opp.deal_name });
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
    } catch (e: any) {
      toast({ title: 'Update failed', description: e.message, variant: 'destructive' });
    } finally {
      setConfirmMove(null);
    }
  }

  function aiHint(o: typeof filtered[number]): string | null {
    if (o.health.daysSinceActivity > 14) return `Follow-up overdue by ${o.health.daysSinceActivity - 14}+ days`;
    if (o.stage === 'Proposal/Price Quote') return 'Proposal pending customer review';
    if (o.stage === 'Platform Demo') return 'Schedule technical demo follow-up';
    if (o.stage === 'Negotiation/Review' && o.health.age > 30) return 'Deal stagnating in negotiation';
    if (o.health.score >= 90) return 'High probability opportunity';
    return null;
  }

  return (
    <div className="space-y-4 w-full min-w-0">
      {/* Pipeline analytics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Opportunities', value: totals.total, icon: Activity },
          { label: 'Pipeline Value', value: fmtMoney(totals.totalValue), icon: DollarSign },
          { label: 'Avg Aging', value: `${totals.avgAge}d`, icon: Clock },
          { label: 'Win Ratio', value: `${totals.winRatio}%`, icon: TrendingUp },
          { label: 'At-Risk', value: totals.atRisk, icon: AlertTriangle },
          { label: 'Stuck (>21d)', value: totals.stuck, icon: Flame },
        ].map((m) => (
          <Card key={m.label} className="border-border/60">
            <CardContent className="p-3 flex items-center gap-3">
              <div className="rounded-md bg-primary/10 p-2"><m.icon className="h-4 w-4 text-primary" /></div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{m.label}</div>
                <div className="text-base font-bold">{m.value}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="border-border/60">
        <CardContent className="p-3 flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search opportunities..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
          </div>
          <Select value={partnerFilter} onValueChange={setPartnerFilter}>
            <SelectTrigger className="w-40 h-9"><SelectValue placeholder="Partner" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All Partners</SelectItem>
              {partners.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={creatorFilter} onValueChange={setCreatorFilter}>
            <SelectTrigger className="w-44 h-9"><SelectValue placeholder="Account Manager" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All Managers</SelectItem>
              {creators.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-32 h-9"><SelectValue placeholder="Priority" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="High">High</SelectItem><SelectItem value="Medium">Medium</SelectItem><SelectItem value="Low">Low</SelectItem>
            </SelectContent>
          </Select>
          <Select value={healthFilter} onValueChange={setHealthFilter}>
            <SelectTrigger className="w-36 h-9"><SelectValue placeholder="Health" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All Health</SelectItem>
              <SelectItem value="Excellent">Excellent</SelectItem><SelectItem value="Healthy">Healthy</SelectItem>
              <SelectItem value="Moderate">Moderate</SelectItem><SelectItem value="Risky">Risky</SelectItem>
              <SelectItem value="Critical">Critical</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Kanban */}
      <ScrollArea className="w-full">
        <div className="flex gap-3 pb-3" style={{ minWidth: STAGES.length * 280 }}>
          {STAGES.map(stage => {
            const items = byStage.get(stage) || [];
            const stageValue = items.reduce((s, o) => s + (o.amount || 0), 0);
            const avgScore = items.length ? Math.round(items.reduce((s, o) => s + o.health.score, 0) / items.length) : 0;
            const acc = healthAccent(avgScore);
            const isOver = dragOverStage === stage;
            return (
              <div
                key={stage}
                className={cn(
                  'w-[270px] flex-shrink-0 rounded-xl border bg-card/40 flex flex-col transition-colors',
                  isOver && 'ring-2 ring-primary bg-primary/5',
                )}
                onDragOver={(e) => { e.preventDefault(); setDragOverStage(stage); }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverStage(null);
                  const id = e.dataTransfer.getData('text/plain');
                  const opp = filtered.find(o => o.id === id);
                  if (opp) moveCard(opp, stage);
                  setDraggingId(null);
                }}
              >
                <div className="sticky top-0 z-10 p-3 border-b bg-card/80 backdrop-blur rounded-t-xl">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={cn('h-2 w-2 rounded-full', acc.dot)} />
                      <span className="font-semibold text-sm truncate">{STAGE_LABELS[stage] || stage}</span>
                    </div>
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">{items.length}</Badge>
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground flex items-center justify-between">
                    <span>{fmtMoney(stageValue)}</span>
                    {items.length > 0 && <span className={acc.text}>avg {avgScore}</span>}
                  </div>
                </div>
                <div className="p-2 space-y-2 min-h-[120px] max-h-[calc(100vh-26rem)] overflow-y-auto">
                  {items.length === 0 && (
                    <div className="text-[11px] text-muted-foreground text-center py-6 border border-dashed rounded-md">
                      Drop here
                    </div>
                  )}
                  {items.map(o => {
                    const a = healthAccent(o.health.score);
                    const pri = priorityFor(o.amount || 0, o.health.score);
                    const prob = winProbability(o.stage, o.health.score);
                    const hint = aiHint(o);
                    return (
                      <Card
                        key={o.id}
                        draggable
                        onDragStart={(e) => { e.dataTransfer.setData('text/plain', o.id); setDraggingId(o.id); }}
                        onDragEnd={() => { setDraggingId(null); setDragOverStage(null); }}
                        onClick={() => onCardClick(o)}
                        className={cn(
                          'cursor-grab active:cursor-grabbing border-border/60 hover:shadow-md hover:-translate-y-0.5 transition-all',
                          draggingId === o.id && 'opacity-50 rotate-1',
                        )}
                      >
                        <CardContent className="p-3 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-medium text-sm truncate">{o.deal_name}</div>
                              <div className="text-[11px] text-muted-foreground truncate">{o.partner}</div>
                            </div>
                            <div className={cn('flex items-center justify-center h-9 w-9 rounded-full ring-2 text-[11px] font-bold', a.ring, a.text)}>
                              {o.health.score}
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[11px]">
                            <span className="inline-flex items-center gap-1 font-medium">
                              <DollarSign className="h-3 w-3" />
                              {fmtMoney(o.amount || 0, o.currency_type)}
                            </span>
                            <Badge variant="outline" className={cn('h-5 px-1.5 text-[10px]', pri.cls)}>{pri.label}</Badge>
                          </div>

                          <div className="grid grid-cols-2 gap-1 text-[10px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 truncate">
                              <Calendar className="h-3 w-3" />
                              {o.closing_date ? format(new Date(o.closing_date), 'MMM d') : '—'}
                            </span>
                            <span className="inline-flex items-center gap-1 truncate">
                              <User className="h-3 w-3" />
                              {o.creator_name || '—'}
                            </span>
                            <span className="inline-flex items-center gap-1 truncate">
                              <Clock className="h-3 w-3" />
                              {o.health.age}d age
                            </span>
                            <span className="inline-flex items-center gap-1 truncate">
                              <Activity className="h-3 w-3" />
                              {o.health.daysSinceActivity}d idle
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div className={cn('h-full', a.dot)} style={{ width: `${prob}%` }} />
                            </div>
                            <span className="text-[10px] text-muted-foreground tabular-nums">{prob}%</span>
                          </div>

                          {hint && (
                            <div className="flex items-start gap-1 text-[10px] text-amber-500/90 bg-amber-500/5 rounded px-1.5 py-1 border border-amber-500/20">
                              <Sparkles className="h-3 w-3 mt-0.5 flex-shrink-0" />
                              <span className="truncate">{hint}</span>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      <AlertDialog open={!!confirmMove} onOpenChange={(o) => !o && setConfirmMove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark as Closed Lost?</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to move <b>{confirmMove?.opp.deal_name}</b> to <b>Closed Lost</b>. This will be reflected
              in the pipeline immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmAndMove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
