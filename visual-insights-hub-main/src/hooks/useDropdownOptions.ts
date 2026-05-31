import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type DropdownFieldType = 
  | 'partner'
  | 'product_type'
  | 'platform'
  | 'source_db_tech'
  | 'target_db_tech'
  | 'source_etl_tech'
  | 'target_etl_tech'
  | 'stage'
  | 'deal_type';

export interface DropdownOption {
  id: string;
  field_type: DropdownFieldType;
  value: string;
  label: string;
  is_enabled: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export function useDropdownOptions(fieldType?: DropdownFieldType, includeDisabled = false) {
  return useQuery({
    queryKey: ['dropdown-options', fieldType, includeDisabled],
    queryFn: async () => {
      let query = supabase
        .from('dropdown_options')
        .select('*')
        .order('sort_order', { ascending: true });

      if (fieldType) {
        query = query.eq('field_type', fieldType);
      }

      if (!includeDisabled) {
        query = query.eq('is_enabled', true);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as DropdownOption[];
    },
  });
}

export function useAllDropdownOptions() {
  return useQuery({
    queryKey: ['dropdown-options', 'all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('dropdown_options')
        .select('*')
        .order('field_type')
        .order('sort_order', { ascending: true });

      if (error) throw error;
      return data as DropdownOption[];
    },
  });
}

export function useUpdateDropdownOption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<DropdownOption> }) => {
      const { data, error } = await supabase
        .from('dropdown_options')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dropdown-options'] });
    },
  });
}

export function useCreateDropdownOption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (option: Omit<DropdownOption, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('dropdown_options')
        .insert(option)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dropdown-options'] });
    },
  });
}

export const FIELD_TYPE_LABELS: Record<DropdownFieldType, string> = {
  partner: 'Partner Name',
  product_type: 'Product Type',
  platform: 'Platform',
  source_db_tech: 'Source DB Technology',
  target_db_tech: 'Target DB Technology',
  source_etl_tech: 'Source ETL Technology',
  target_etl_tech: 'Target ETL Technology',
  stage: 'Stage',
  deal_type: 'Deal Type',
};
