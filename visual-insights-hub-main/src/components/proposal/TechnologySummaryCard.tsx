import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Layers } from 'lucide-react';
import { TechnologySummary } from '@/types/proposal';

interface TechnologySummaryCardProps {
  summaries: TechnologySummary[];
}

export function TechnologySummaryCard({ summaries }: TechnologySummaryCardProps) {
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

  if (summaries.length === 0) return null;

  return (
    <Card className="animate-fade-in">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Layers className="h-5 w-5 text-primary" />
          Technology-wise Cost Summary
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Conversion</TableHead>
                <TableHead className="text-right">Objects</TableHead>
                <TableHead className="text-right">Effort (hrs)</TableHead>
                <TableHead className="text-right">License Cost</TableHead>
                <TableHead className="text-right">PS Cost</TableHead>
                <TableHead className="text-right">Total (USD)</TableHead>
                <TableHead className="text-right">Rate/Job</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summaries.map((summary, idx) => (
                <TableRow key={idx}>
                  <TableCell className="font-medium">
                    {summary.source} → {summary.target}
                  </TableCell>
                  <TableCell className="text-right">{summary.totalObjects.toLocaleString()}</TableCell>
                  <TableCell className="text-right">{formatNumber(summary.totalEffortHours)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(summary.totalLicenseCost)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(summary.totalProfessionalServiceCost)}</TableCell>
                  <TableCell className="text-right font-semibold">{formatCurrency(summary.totalCost)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(summary.ratePerJob)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}