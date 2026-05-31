import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Calculator } from 'lucide-react';
import { PricingLineItem } from '@/types/proposal';

interface PricingBreakdownTableProps {
  lines: PricingLineItem[];
  totalLicenseCost: number;
  totalProfessionalServiceCost: number;
  grandTotal: number;
}

export function PricingBreakdownTable({
  lines,
  totalLicenseCost,
  totalProfessionalServiceCost,
  grandTotal,
}: PricingBreakdownTableProps) {
  // Group lines by source-target combination
  const groupedLines = lines.reduce((acc, line) => {
    const key = `${line.source} → ${line.target}`;
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(line);
    return acc;
  }, {} as Record<string, PricingLineItem[]>);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatNumber = (value: number, decimals = 2) => {
    return value.toFixed(decimals);
  };

  return (
    <Card className="animate-fade-in">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Calculator className="h-5 w-5 text-primary" />
          Detailed Pricing Breakdown
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Conversion Type</TableHead>
                <TableHead>Complexity</TableHead>
                <TableHead className="text-right">Objects</TableHead>
                <TableHead className="text-right" colSpan={3}>
                  <div className="text-center text-xs">Per Unit Effort (hrs)</div>
                </TableHead>
                <TableHead className="text-right" colSpan={4}>
                  <div className="text-center text-xs">Inventory Effort (hrs)</div>
                </TableHead>
                <TableHead className="text-right" colSpan={3}>
                  <div className="text-center text-xs">DataSwitch Pricing</div>
                </TableHead>
              </TableRow>
              <TableRow className="border-b-0">
                <TableHead></TableHead>
                <TableHead></TableHead>
                <TableHead></TableHead>
                <TableHead className="text-right text-xs text-muted-foreground">Last Mile</TableHead>
                <TableHead className="text-right text-xs text-muted-foreground">Syntax</TableHead>
                <TableHead className="text-right text-xs text-muted-foreground">Bug Fix</TableHead>
                <TableHead className="text-right text-xs text-muted-foreground">Last Mile</TableHead>
                <TableHead className="text-right text-xs text-muted-foreground">Syntax</TableHead>
                <TableHead className="text-right text-xs text-muted-foreground">Bug Fix</TableHead>
                <TableHead className="text-right text-xs text-muted-foreground font-semibold">Total</TableHead>
                <TableHead className="text-right text-xs text-muted-foreground">License</TableHead>
                <TableHead className="text-right text-xs text-muted-foreground">PS Cost</TableHead>
                <TableHead className="text-right text-xs text-muted-foreground font-semibold">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Object.entries(groupedLines).map(([key, groupLines]) => (
                groupLines.map((line, idx) => (
                  <TableRow key={`${key}-${line.complexity}`}>
                    {idx === 0 && (
                      <TableCell rowSpan={groupLines.length} className="font-medium align-top">
                        {key}
                      </TableCell>
                    )}
                    <TableCell>
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        line.complexity === 'Simple' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                        line.complexity === 'Medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                        line.complexity === 'Complex' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' :
                        'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                      }`}>
                        {line.complexity}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">{line.objectCount}</TableCell>
                    {/* Per Unit Effort */}
                    <TableCell className="text-right text-xs">{formatNumber(line.effortPerUnit.lastMileConversion)}</TableCell>
                    <TableCell className="text-right text-xs">{formatNumber(line.effortPerUnit.syntaxValidation)}</TableCell>
                    <TableCell className="text-right text-xs">{formatNumber(line.effortPerUnit.bugFixSupport)}</TableCell>
                    {/* Inventory Effort */}
                    <TableCell className="text-right text-xs">{formatNumber(line.inventoryEffort.lastMile)}</TableCell>
                    <TableCell className="text-right text-xs">{formatNumber(line.inventoryEffort.syntaxValidation)}</TableCell>
                    <TableCell className="text-right text-xs">{formatNumber(line.inventoryEffort.bugFix)}</TableCell>
                    <TableCell className="text-right font-medium">{formatNumber(line.inventoryEffort.total)}</TableCell>
                    {/* Pricing */}
                    <TableCell className="text-right text-xs">{formatCurrency(line.pricing.licenseCost)}</TableCell>
                    <TableCell className="text-right text-xs">{formatCurrency(line.pricing.professionalServiceCost)}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(line.pricing.totalCost)}</TableCell>
                  </TableRow>
                ))
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="bg-muted/50">
                <TableCell colSpan={10} className="font-semibold">Totals</TableCell>
                <TableCell className="text-right font-bold">{formatCurrency(totalLicenseCost)}</TableCell>
                <TableCell className="text-right font-bold">{formatCurrency(totalProfessionalServiceCost)}</TableCell>
                <TableCell className="text-right font-bold text-primary">{formatCurrency(grandTotal)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
