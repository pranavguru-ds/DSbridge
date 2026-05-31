import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Layers } from 'lucide-react';
import { ScopeItem, ConversionType, ComplexityEffort } from '@/types/proposal';
import { ScopeItemRow } from './ScopeItemRow';

interface ScopeSectionProps {
  scopeItems: ScopeItem[];
  onAddItem: () => void;
  onUpdateItem: (id: string, field: keyof ScopeItem, value: string | number | ComplexityEffort | ConversionType) => void;
  onRemoveItem: (id: string) => void;
  readOnly?: boolean;
}

export function ScopeSection({
  scopeItems,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  readOnly = false,
}: ScopeSectionProps) {
  const totalCount = scopeItems.reduce((sum, item) => sum + item.count, 0);

  return (
    <Card className="animate-fade-in">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />
            Scope for Conversions
          </CardTitle>
          {!readOnly && (
            <Button onClick={onAddItem} size="sm" className="gap-2">
              <Plus className="h-4 w-4" />
              Add Scope Item
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Target</TableHead>
                <TableHead className="text-right">Count</TableHead>
                <TableHead className="text-center" colSpan={4}>
                  <div className="text-center">Complexity Distribution (%)</div>
                  <div className="flex justify-between text-xs text-muted-foreground mt-1 px-2">
                    <span>Simple</span>
                    <span>Medium</span>
                    <span>Complex</span>
                    <span>V.Complex</span>
                  </div>
                </TableHead>
                <TableHead className="text-center" colSpan={4}>
                  <div className="text-center">Calculated Counts</div>
                  <div className="flex justify-between text-xs text-muted-foreground mt-1 px-2">
                    <span>S</span>
                    <span>M</span>
                    <span>C</span>
                    <span>VC</span>
                  </div>
                </TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {scopeItems.map((item) => (
                <ScopeItemRow
                  key={item.id}
                  item={item}
                  onUpdate={onUpdateItem}
                  onRemove={onRemoveItem}
                  readOnly={readOnly}
                />
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Total Summary */}
        <div className="mt-4 pt-4 border-t">
          <div className="flex justify-between items-center">
            <span className="font-semibold text-lg">Total Objects</span>
            <span className="text-2xl font-bold text-primary">{totalCount.toLocaleString()}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
