import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2 } from 'lucide-react';
import { ScriptEntry, DbScriptType, EtlScriptType } from '@/types/opportunity';

interface ScriptTypeSelectorProps {
  label: string;
  scripts: ScriptEntry[];
  onChange: (scripts: ScriptEntry[]) => void;
  scriptTypes: readonly (DbScriptType | EtlScriptType)[];
  idPrefix: string;
}

export const ScriptTypeSelector = ({ 
  label, 
  scripts, 
  onChange, 
  scriptTypes,
  idPrefix 
}: ScriptTypeSelectorProps) => {
  
  const addScript = () => {
    const availableTypes = scriptTypes.filter(
      type => !scripts.some(s => s.type === type)
    );
    if (availableTypes.length > 0) {
      onChange([...scripts, { type: availableTypes[0], count: 0 }]);
    }
  };

  const updateScript = (index: number, field: 'type' | 'count', value: string | number) => {
    const updated = [...scripts];
    if (field === 'type') {
      updated[index] = { ...updated[index], type: value as DbScriptType | EtlScriptType };
    } else {
      updated[index] = { ...updated[index], count: Math.max(0, Number(value)) };
    }
    onChange(updated);
  };

  const removeScript = (index: number) => {
    onChange(scripts.filter((_, i) => i !== index));
  };

  const availableTypes = scriptTypes.filter(
    type => !scripts.some(s => s.type === type)
  );

  const totalCount = scripts.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">{label}</Label>
        {scripts.length > 0 && (
          <span className="text-xs text-muted-foreground">
            Subtotal: {totalCount}
          </span>
        )}
      </div>
      
      {scripts.map((script, index) => (
        <div key={`${idPrefix}-${index}`} className="flex items-center gap-2">
          <Select
            value={script.type}
            onValueChange={(value) => updateScript(index, 'type', value)}
          >
            <SelectTrigger className="flex-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={script.type}>{script.type}</SelectItem>
              {availableTypes.map(type => (
                <SelectItem key={type} value={type}>{type}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Input
            type="number"
            min="0"
            value={script.count}
            onChange={(e) => updateScript(index, 'count', e.target.value)}
            className="w-24"
            placeholder="Count"
          />
          
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => removeScript(index)}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      
      {availableTypes.length > 0 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addScript}
          className="w-full"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Script Type
        </Button>
      )}
    </div>
  );
};
