import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useAuthContext } from '@/contexts/AuthContext';
import { Json } from '@/integrations/supabase/types';

export type CurrencyType = 'USD' | 'EUR' | 'GBP' | 'INR' | 'AUD' | 'CAD' | 'JPY' | 'CNY';

export interface DbOpportunity {
  id: string;
  deal_name: string;
  partner: string;
  partner_relations_email: string | null;
  deal_type: string;
  product_type: string;
  source_db_tech: string | null;
  source_db_scripts: Json;
  source_etl_tech: string | null;
  source_etl_scripts: Json;
  target_db_tech: string | null;
  target_db_scripts: Json;
  target_etl_tech: string | null;
  target_etl_scripts: Json;
  total_script_count: number | null;
  platform: string;
  contact_name: string;
  amount: number | null;
  currency_type: CurrencyType;
  opening_date: string;
  closing_date: string | null;
  stage: string;
  comments: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  custom_fields_data?: Record<string, any> | null;
  creator_name?: string;
}

export interface OpportunityFormData {
  deal_name: string;
  partner: string;
  partner_relations_email?: string;
  deal_type: string;
  product_type: string;
  source_db_tech?: string;
  source_db_scripts?: Json;
  source_etl_tech?: string;
  source_etl_scripts?: Json;
  target_db_tech?: string;
  target_db_scripts?: Json;
  target_etl_tech?: string;
  target_etl_scripts?: Json;
  total_script_count?: number;
  platform: string;
  contact_name: string;
  amount?: number;
  currency_type?: CurrencyType;
  opening_date?: string;
  closing_date?: string;
  stage: string;
  comments?: string;
  custom_fields_data?: Record<string, any>;
}

export function useOpportunities() {
  return useQuery({
    queryKey: ['opportunities'],
    queryFn: async () => {
      const { data: opportunities, error } = await supabase
        .from('opportunities')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch creator names from profiles
      const creatorIds = [...new Set(opportunities?.map(o => o.created_by).filter(Boolean))] as string[];
      
      let creatorMap: Record<string, string> = {};
      if (creatorIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, full_name, email')
          .in('user_id', creatorIds);
        
        if (profiles) {
          creatorMap = profiles.reduce((acc, p) => {
            acc[p.user_id] = p.full_name || p.email;
            return acc;
          }, {} as Record<string, string>);
        }
      }

      return (opportunities || []).map(opp => ({
        ...opp,
        creator_name: opp.created_by ? creatorMap[opp.created_by] || 'Unknown' : 'Unknown',
      })) as DbOpportunity[];
    },
  });
}

export function useCreateOpportunity() {
  const queryClient = useQueryClient();
  const { user } = useAuthContext();

  return useMutation({
    mutationFn: async (data: OpportunityFormData) => {
      const { error } = await supabase
        .from('opportunities')
        .insert({
          ...data,
          created_by: user?.id,
          currency_type: data.currency_type || 'USD',
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      toast({
        title: 'Success',
        description: 'Opportunity created successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create opportunity',
        variant: 'destructive',
      });
    },
  });
}

export function useUpdateOpportunity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...data }: OpportunityFormData & { id: string }) => {
      const { error } = await supabase
        .from('opportunities')
        .update(data)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      toast({
        title: 'Success',
        description: 'Opportunity updated successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update opportunity',
        variant: 'destructive',
      });
    },
  });
}

export function useDeleteOpportunity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('opportunities')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      toast({
        title: 'Success',
        description: 'Opportunity deleted successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete opportunity',
        variant: 'destructive',
      });
    },
  });
}
