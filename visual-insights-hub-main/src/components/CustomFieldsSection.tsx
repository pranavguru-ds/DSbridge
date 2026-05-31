import { useCustomFields, CustomField, formatCustomFieldValue } from '@/hooks/useCustomFields';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SearchableSelect } from './SearchableSelect';

interface Props {
  values: Record<string, any>;
  onChange: (values: Record<string, any>) => void;
}

export function CustomFieldsSection({ values, onChange }: Props) {
  const { data: fields } = useCustomFields(false);

  if (!fields || fields.length === 0) return null;

  const setVal = (key: string, v: any) => onChange({ ...values, [key]: v });

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Additional Information</h3>
      <div className="grid gap-4 md:grid-cols-2">
        {fields.map((f) => (
          <div key={f.id} className="space-y-2">
            <Label>{f.field_label}</Label>
            <CustomFieldInput
              field={f}
              value={values[f.field_key]}
              onChange={(v) => setVal(f.field_key, v)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function CustomFieldInput({
  field,
  value,
  onChange,
}: {
  field: CustomField;
  value: any;
  onChange: (v: any) => void;
}) {
  switch (field.field_type) {
    case 'text':
      return (
        <Input
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Enter ${field.field_label.toLowerCase()}`}
        />
      );
    case 'number':
      return (
        <Input
          type="number"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
          placeholder="0"
        />
      );
    case 'date':
      return (
        <Input
          type="date"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case 'searchable_select': {
      const opts = field.options.map((o) => ({ value: o.label, label: o.label }));
      return (
        <SearchableSelect
          options={opts}
          value={value ?? ''}
          onValueChange={onChange}
          placeholder={`Select ${field.field_label.toLowerCase()}`}
          searchPlaceholder="Search..."
          allowClear
        />
      );
    }
    case 'multi_select': {
      const arr: string[] = Array.isArray(value) ? value : [];
      return (
        <div className="space-y-2 rounded-md border p-3 max-h-40 overflow-y-auto">
          {field.options.map((o) => {
            const checked = arr.includes(o.label);
            return (
              <label key={o.value} className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox
                  checked={checked}
                  onCheckedChange={(c) => {
                    if (c) onChange([...arr, o.label]);
                    else onChange(arr.filter((v) => v !== o.label));
                  }}
                />
                {o.label}
              </label>
            );
          })}
          {field.options.length === 0 && (
            <p className="text-xs text-muted-foreground">No options configured.</p>
          )}
        </div>
      );
    }
    case 'currency': {
      const v = (value && typeof value === 'object' ? value : {}) as {
        amount?: number;
        currency?: string;
      };
      const opts = field.currency_options;
      const currency = v.currency || opts[0]?.code || 'USD';
      return (
        <div className="grid grid-cols-3 gap-2">
          <Input
            className="col-span-2"
            type="number"
            value={v.amount ?? ''}
            onChange={(e) =>
              onChange({
                amount: e.target.value === '' ? '' : Number(e.target.value),
                currency,
              })
            }
            placeholder="Amount"
          />
          <Select
            value={currency}
            onValueChange={(c) => onChange({ amount: v.amount ?? '', currency: c })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {opts.map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  {c.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );
    }
    default:
      return null;
  }
}

export { formatCustomFieldValue };
