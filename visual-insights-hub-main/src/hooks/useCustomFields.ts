import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type CustomFieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'multi_select'
  | 'searchable_select'
  | 'currency';

export interface CustomFieldOption {
  value: string;
  label: string;
}

export interface CustomCurrencyOption {
  code: string;
  symbol: string;
  label: string;
}

export interface CustomField {
  id: string;
  field_key: string;
  field_label: string;
  field_type: CustomFieldType;
  options: CustomFieldOption[];
  currency_options: CustomCurrencyOption[];
  display_in_table: boolean;
  is_enabled: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export const DEFAULT_CURRENCY_OPTIONS: CustomCurrencyOption[] = [
  { code: 'USD', symbol: '$', label: 'USD - US Dollar' },
  { code: 'EUR', symbol: '€', label: 'EUR - Euro' },
  { code: 'GBP', symbol: '£', label: 'GBP - British Pound' },
  { code: 'INR', symbol: '₹', label: 'INR - Indian Rupee' },
  { code: 'CAD', symbol: 'C$', label: 'CAD - Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', label: 'AUD - Australian Dollar' },
  { code: 'JPY', symbol: '¥', label: 'JPY - Japanese Yen' },
  { code: 'CNY', symbol: '¥', label: 'CNY - Chinese Yuan' },
];

export const FIELD_TYPE_LABELS: Record<CustomFieldType, string> = {
  text: 'Text',
  number: 'Number',
  date: 'Date',
  multi_select: 'List - Multiple Choice',
  searchable_select: 'Dropdown - Search & Select',
  currency: 'Currency',
};

export function useCustomFields(includeDisabled = false) {
  return useQuery({
    queryKey: ['custom-fields', includeDisabled],
    queryFn: async () => {
      let q = supabase.from('custom_fields' as any).select('*').order('sort_order', { ascending: true });
      if (!includeDisabled) q = q.eq('is_enabled', true);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as unknown as CustomField[];
    },
  });
}

export function useCreateCustomField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Omit<CustomField, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase.from('custom_fields' as any).insert(input as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['custom-fields'] }),
  });
}

export function useUpdateCustomField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<CustomField> }) => {
      const { data, error } = await supabase.from('custom_fields' as any).update(updates as any).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['custom-fields'] }),
  });
}

export function useDeleteCustomField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('custom_fields' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['custom-fields'] }),
  });
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

export function formatCustomFieldValue(field: CustomField, raw: any): string {
  if (raw === null || raw === undefined || raw === '') return '-';
  switch (field.field_type) {
    case 'multi_select':
      if (Array.isArray(raw)) return raw.join(', ');
      return String(raw);
    case 'currency': {
      if (typeof raw === 'object' && raw && 'amount' in raw) {
        const opt = field.currency_options.find((c) => c.code === raw.currency) ||
          DEFAULT_CURRENCY_OPTIONS.find((c) => c.code === raw.currency);
        const sym = opt?.symbol || raw.currency || '';
        const amt = Number(raw.amount);
        return Number.isFinite(amt) ? `${sym}${amt.toLocaleString()}` : String(raw.amount ?? '-');
      }
      return String(raw);
    }
    case 'date':
      return String(raw);
    case 'number':
      return String(raw);
    default:
      return String(raw);
  }
}
