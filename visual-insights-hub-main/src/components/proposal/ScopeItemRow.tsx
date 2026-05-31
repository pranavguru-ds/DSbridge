import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { ScopeItem, ConversionType, ComplexityEffort, CONVERSION_TYPE_OPTIONS, DEFAULT_EFFORT_CONFIG } from '@/types/proposal';
import { TableCell, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EffortConfigEditor } from './EffortConfigEditor';

interface ScopeItemRowProps {
  item: ScopeItem;
  onUpdate: (id: string, field: keyof ScopeItem, value: string | number | ComplexityEffort | ConversionType) => void;
  onRemove: (id: string) => void;
  readOnly?: boolean;
}

export function ScopeItemRow({ item, onUpdate, onRemove, readOnly = false }: ScopeItemRowProps) {
  const simpleCount = Math.round((item.count * item.simplePercent) / 100);
  const mediumCount = Math.round((item.count * item.mediumPercent) / 100);
  const complexCount = Math.round((item.count * item.complexPercent) / 100);
  const veryComplexCount = Math.round((item.count * item.veryComplexPercent) / 100);

  const handlePercentChange = (field: keyof ScopeItem, value: string) => {
    const numValue = parseFloat(value) || 0;
    onUpdate(item.id, field, Math.min(100, Math.max(0, numValue)));
  };

  const handleEffortChange = (newEffort: ComplexityEffort) => {
    onUpdate(item.id, 'effortOverride', newEffort);
  };

  const currentEffort = item.effortOverride || DEFAULT_EFFORT_CONFIG[item.conversionType];

  return (
    <>
      <TableRow>
        <TableCell>
          <div className="space-y-2">
            <Select
              value={item.conversionType}
              onValueChange={(value) => onUpdate(item.id, 'conversionType', value as ConversionType)}
              disabled={readOnly}
            >
              <SelectTrigger className="min-w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONVERSION_TYPE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!readOnly && (
              <EffortConfigEditor
                conversionType={item.conversionType}
                effortConfig={currentEffort}
                onConfigChange={handleEffortChange}
              />
            )}
          </div>
        </TableCell>
        <TableCell>
          <Input
            value={item.source}
            onChange={(e) => onUpdate(item.id, 'source', e.target.value)}
            placeholder="Source"
            className="min-w-[140px]"
            disabled={readOnly}
          />
        </TableCell>
        <TableCell>
          <Input
            value={item.target}
            onChange={(e) => onUpdate(item.id, 'target', e.target.value)}
            placeholder="Target"
            className="min-w-[140px]"
            disabled={readOnly}
          />
        </TableCell>
        <TableCell>
          <Input
            type="number"
            value={item.count}
            onChange={(e) => onUpdate(item.id, 'count', parseInt(e.target.value) || 0)}
            className="w-24 text-right"
            disabled={readOnly}
          />
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-1">
            <Input
              type="number"
              value={item.simplePercent}
              onChange={(e) => handlePercentChange('simplePercent', e.target.value)}
              className="w-16 text-right"
              disabled={readOnly}
            />
            <span className="text-muted-foreground text-xs">%</span>
          </div>
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-1">
            <Input
              type="number"
              value={item.mediumPercent}
              onChange={(e) => handlePercentChange('mediumPercent', e.target.value)}
              className="w-16 text-right"
              disabled={readOnly}
            />
            <span className="text-muted-foreground text-xs">%</span>
          </div>
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-1">
            <Input
              type="number"
              value={item.complexPercent}
              onChange={(e) => handlePercentChange('complexPercent', e.target.value)}
              className="w-16 text-right"
              disabled={readOnly}
            />
            <span className="text-muted-foreground text-xs">%</span>
          </div>
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-1">
            <Input
              type="number"
              value={item.veryComplexPercent}
              onChange={(e) => handlePercentChange('veryComplexPercent', e.target.value)}
              className="w-16 text-right"
              disabled={readOnly}
            />
            <span className="text-muted-foreground text-xs">%</span>
          </div>
        </TableCell>
        <TableCell className="text-right font-medium text-muted-foreground">{simpleCount}</TableCell>
        <TableCell className="text-right font-medium text-muted-foreground">{mediumCount}</TableCell>
        <TableCell className="text-right font-medium text-muted-foreground">{complexCount}</TableCell>
        <TableCell className="text-right font-medium text-muted-foreground">{veryComplexCount}</TableCell>
        <TableCell>
          {!readOnly && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onRemove(item.id)}
              className="h-8 w-8 text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </TableCell>
      </TableRow>
    </>
  );
}
