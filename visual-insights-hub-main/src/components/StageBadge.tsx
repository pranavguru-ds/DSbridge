import { Badge } from '@/components/ui/badge';
import { Stage } from '@/types/opportunity';

interface StageBadgeProps {
  stage: Stage;
}

const stageColors: Record<Stage, string> = {
  'Qualification': 'bg-secondary text-secondary-foreground',
  'Needs Analysis': 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  'Value Proposition': 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-300',
  'Identify Decision Makers': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300',
  'Platform Demo': 'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300',
  'Proof Of Concept (POC)': 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  'Pilot': 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/30 dark:text-fuchsia-300',
  'Proposal/Price Quote': 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300',
  'Negotiation/Review': 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  'Hold': 'bg-warning/20 text-warning-foreground',
  'Closed Won': 'bg-success/20 text-success-foreground',
  'Closed Lost': 'bg-destructive/20 text-destructive-foreground',
  'Closed-Lost to Competition': 'bg-destructive/20 text-destructive-foreground',
};

export function StageBadge({ stage }: StageBadgeProps) {
  return (
    <Badge variant="secondary" className={stageColors[stage]}>
      {stage}
    </Badge>
  );
}
