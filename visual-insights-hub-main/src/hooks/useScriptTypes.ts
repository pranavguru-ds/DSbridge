import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface DbScriptType {
  id: string;
  source_db_tech: string;
  script_type: string;
  is_enabled: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export function useScriptTypes(sourceDbTech?: string) {
  return useQuery({
    queryKey: ['script-types', sourceDbTech],
    queryFn: async () => {
      let query = supabase
        .from('db_script_types')
        .select('*')
        .eq('is_enabled', true)
        .order('sort_order', { ascending: true });

      if (sourceDbTech) {
        query = query.eq('source_db_tech', sourceDbTech);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as DbScriptType[];
    },
  });
}

export function useAllScriptTypes(includeDisabled = false) {
  return useQuery({
    queryKey: ['script-types', 'all', includeDisabled],
    queryFn: async () => {
      let query = supabase
        .from('db_script_types')
        .select('*')
        .order('source_db_tech')
        .order('sort_order', { ascending: true });

      if (!includeDisabled) {
        query = query.eq('is_enabled', true);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as DbScriptType[];
    },
  });
}

export function useCreateScriptType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (scriptType: Omit<DbScriptType, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('db_script_types')
        .insert(scriptType)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['script-types'] });
    },
  });
}

export function useUpdateScriptType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<DbScriptType> }) => {
      const { data, error } = await supabase
        .from('db_script_types')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['script-types'] });
    },
  });
}

export function useDeleteScriptType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('db_script_types')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['script-types'] });
    },
  });
}

// Helper to get script types for a specific source DB tech
export function getScriptTypesForTech(scriptTypes: DbScriptType[], sourceDbTech: string): string[] {
  return scriptTypes
    .filter(st => st.source_db_tech === sourceDbTech)
    .map(st => st.script_type);
}
