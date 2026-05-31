import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface EtlScriptType {
  id: string;
  etl_tech: string;
  script_type: string;
  is_enabled: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export function useEtlScriptTypes(etlTech?: string) {
  return useQuery({
    queryKey: ['etl-script-types', etlTech],
    queryFn: async () => {
      let query = supabase
        .from('etl_script_types')
        .select('*')
        .eq('is_enabled', true)
        .order('sort_order', { ascending: true });

      if (etlTech) {
        query = query.eq('etl_tech', etlTech);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as EtlScriptType[];
    },
  });
}

export function useAllEtlScriptTypes(includeDisabled = false) {
  return useQuery({
    queryKey: ['etl-script-types', 'all', includeDisabled],
    queryFn: async () => {
      let query = supabase
        .from('etl_script_types')
        .select('*')
        .order('etl_tech')
        .order('sort_order', { ascending: true });

      if (!includeDisabled) {
        query = query.eq('is_enabled', true);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as EtlScriptType[];
    },
  });
}

export function useCreateEtlScriptType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (scriptType: Omit<EtlScriptType, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('etl_script_types')
        .insert(scriptType)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['etl-script-types'] });
    },
  });
}

export function useUpdateEtlScriptType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<EtlScriptType> }) => {
      const { data, error } = await supabase
        .from('etl_script_types')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['etl-script-types'] });
    },
  });
}

export function useDeleteEtlScriptType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('etl_script_types')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['etl-script-types'] });
    },
  });
}

// Helper to get script types for a specific ETL tech
export function getEtlScriptTypesForTech(scriptTypes: EtlScriptType[], etlTech: string): string[] {
  return scriptTypes
    .filter(st => st.etl_tech === etlTech)
    .map(st => st.script_type);
}
