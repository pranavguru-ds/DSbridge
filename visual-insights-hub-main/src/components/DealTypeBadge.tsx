import { Badge } from '@/components/ui/badge';
import { DealType } from '@/types/opportunity';

interface DealTypeBadgeProps {
  type: DealType;
}

const dealTypeColors: Record<DealType, string> = {
  'Cold': 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-300',
  'Warm': 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  'Active': 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  'Prospect': 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
};

export function DealTypeBadge({ type }: DealTypeBadgeProps) {
  return (
    <Badge variant="outline" className={dealTypeColors[type]}>
      {type}
    </Badge>
  );
}
