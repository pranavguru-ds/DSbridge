import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Settings, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  ComplexityEffort,
  ConversionType,
  DEFAULT_EFFORT_CONFIG,
} from '@/types/proposal';

interface EffortConfigEditorProps {
  conversionType: ConversionType;
  effortConfig: ComplexityEffort;
  onConfigChange: (config: ComplexityEffort) => void;
}

const COMPLEXITY_LEVELS = ['simple', 'medium', 'complex', 'veryComplex'] as const;
const COMPLEXITY_LABELS: Record<string, string> = {
  simple: 'Simple',
  medium: 'Medium',
  complex: 'Complex',
  veryComplex: 'Very Complex',
};

export function EffortConfigEditor({
  conversionType,
  effortConfig,
  onConfigChange,
}: EffortConfigEditorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleEffortChange = (
    complexity: keyof ComplexityEffort,
    field: 'lastMileConversion' | 'syntaxValidation' | 'bugFixSupport',
    value: string
  ) => {
    const numValue = parseFloat(value) || 0;
    onConfigChange({
      ...effortConfig,
      [complexity]: {
        ...effortConfig[complexity],
        [field]: numValue,
      },
    });
  };

  const handleReset = () => {
    onConfigChange(DEFAULT_EFFORT_CONFIG[conversionType]);
  };

  const getTotalEffort = (complexity: keyof ComplexityEffort) => {
    const config = effortConfig[complexity];
    return (config.lastMileConversion + config.syntaxValidation + config.bugFixSupport).toFixed(2);
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="flex items-center gap-2">
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-1 text-xs h-7">
            <Settings className="h-3 w-3" />
            Edit Effort
            {isOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </Button>
        </CollapsibleTrigger>
        {isOpen && (
          <Button variant="ghost" size="sm" onClick={handleReset} className="gap-1 text-xs h-7">
            <RotateCcw className="h-3 w-3" />
            Reset
          </Button>
        )}
      </div>
      <CollapsibleContent className="mt-2">
        <div className="rounded-lg border bg-muted/30 p-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">Complexity</TableHead>
                <TableHead className="text-right">Last Mile (hrs)</TableHead>
                <TableHead className="text-right">Syntax Val (hrs)</TableHead>
                <TableHead className="text-right">Bug Fix (hrs)</TableHead>
                <TableHead className="text-right font-semibold">Total (hrs)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {COMPLEXITY_LEVELS.map((complexity) => (
                <TableRow key={complexity}>
                  <TableCell className="font-medium text-xs">
                    {COMPLEXITY_LABELS[complexity]}
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={effortConfig[complexity].lastMileConversion}
                      onChange={(e) =>
                        handleEffortChange(complexity, 'lastMileConversion', e.target.value)
                      }
                      className="w-20 h-7 text-xs text-right"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={effortConfig[complexity].syntaxValidation}
                      onChange={(e) =>
                        handleEffortChange(complexity, 'syntaxValidation', e.target.value)
                      }
                      className="w-20 h-7 text-xs text-right"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={effortConfig[complexity].bugFixSupport}
                      onChange={(e) =>
                        handleEffortChange(complexity, 'bugFixSupport', e.target.value)
                      }
                      className="w-20 h-7 text-xs text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right font-semibold text-xs">
                    {getTotalEffort(complexity)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
