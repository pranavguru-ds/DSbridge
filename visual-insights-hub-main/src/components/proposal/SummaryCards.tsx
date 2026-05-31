import { Card, CardContent } from '@/components/ui/card';
import { Users, Clock, Calendar, DollarSign, TrendingUp, Briefcase, CreditCard, Wrench } from 'lucide-react';

interface SummaryCardsProps {
  totalObjectCount: number;
  totalManualEffortHours: number;
  personMonths: number;
  personDays: number;
  avgPerObjectEffort: number;
  fteRequired: number;
  projectMonths: number;
  grandTotal: number;
  totalLicenseCost: number;
  totalProfessionalServiceCost: number;
  totalPerObjectCost: number;
}

export function SummaryCards({
  totalObjectCount,
  totalManualEffortHours,
  personMonths,
  personDays,
  avgPerObjectEffort,
  fteRequired,
  projectMonths,
  grandTotal,
  totalLicenseCost,
  totalProfessionalServiceCost,
  totalPerObjectCost,
}: SummaryCardsProps) {
  const formatCurrency = (value: number) => {
    if (isNaN(value) || !isFinite(value)) return '$0.00';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatNumber = (value: number, decimals: number = 2) => {
    if (isNaN(value) || !isFinite(value)) return '0';
    return value.toFixed(decimals);
  };

  const effortCards = [
    {
      title: 'Total Objects',
      value: totalObjectCount.toLocaleString(),
      icon: Briefcase,
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      title: 'Total Effort Hours',
      value: formatNumber(totalManualEffortHours),
      icon: Clock,
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
    },
    {
      title: 'Person Months',
      value: formatNumber(personMonths),
      icon: Calendar,
      color: 'text-purple-500',
      bgColor: 'bg-purple-500/10',
    },
    {
      title: 'Person Days',
      value: formatNumber(personDays),
      icon: Clock,
      color: 'text-cyan-500',
      bgColor: 'bg-cyan-500/10',
    },
    {
      title: 'Avg Effort/Object',
      value: `${formatNumber(avgPerObjectEffort)} hrs`,
      icon: TrendingUp,
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
    },
    {
      title: `FTE Required (${projectMonths}mo)`,
      value: formatNumber(fteRequired),
      icon: Users,
      color: 'text-amber-500',
      bgColor: 'bg-amber-500/10',
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Effort Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {effortCards.map((card) => (
          <Card key={card.title} className="transition-all hover:shadow-md">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${card.bgColor}`}>
                  <card.icon className={`h-4 w-4 ${card.color}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground truncate">{card.title}</p>
                  <p className="text-lg font-bold truncate">{card.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* DataSwitch Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-violet-500/10 to-violet-500/5 border-violet-500/20">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">DataSwitch Product License</p>
                <p className="text-2xl font-bold text-violet-600 dark:text-violet-400">{formatCurrency(totalLicenseCost)}</p>
              </div>
              <div className="p-3 rounded-full bg-violet-500/10">
                <CreditCard className="h-6 w-6 text-violet-500" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border-emerald-500/20">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">DataSwitch Professional Service</p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(totalProfessionalServiceCost)}</p>
              </div>
              <div className="p-3 rounded-full bg-emerald-500/10">
                <Wrench className="h-6 w-6 text-emerald-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Grand Total (USD)</p>
                <p className="text-2xl font-bold text-primary">{formatCurrency(grandTotal)}</p>
                <p className="text-xs text-muted-foreground mt-1">Cost/Object: {formatCurrency(totalPerObjectCost)}</p>
              </div>
              <div className="p-3 rounded-full bg-primary/10">
                <DollarSign className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}