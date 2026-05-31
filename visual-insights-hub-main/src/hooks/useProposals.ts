import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useAuthContext } from '@/contexts/AuthContext';
import { ScopeItem, PricingConfig, TechnologySummary } from '@/types/proposal';
import { Json } from '@/integrations/supabase/types';

export interface DbProposal {
  id: string;
  opportunity_id: string;
  version_number: number;
  partner: string;
  customer: string;
  scope: string | null;
  scope_date: string;
  project_months: number;
  scope_items: Json;
  pricing_config: Json;
  total_object_count: number;
  total_manual_effort_hours: number;
  person_months: number;
  person_days: number;
  avg_per_object_effort: number;
  fte_required: number;
  total_license_cost: number;
  total_professional_service_cost: number;
  grand_total: number;
  total_per_object_cost: number;
  technology_summaries: Json;
  is_latest: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProposalFormData {
  opportunity_id: string;
  partner: string;
  customer: string;
  scope?: string;
  scope_date: string;
  project_months: number;
  scope_items: ScopeItem[];
  pricing_config: PricingConfig;
  total_object_count: number;
  total_manual_effort_hours: number;
  person_months: number;
  person_days: number;
  avg_per_object_effort: number;
  fte_required: number;
  total_license_cost: number;
  total_professional_service_cost: number;
  grand_total: number;
  total_per_object_cost: number;
  technology_summaries: TechnologySummary[];
}

export function useProposals(opportunityId?: string) {
  return useQuery({
    queryKey: ['proposals', opportunityId],
    queryFn: async () => {
      let query = supabase
        .from('proposals')
        .select('*')
        .order('version_number', { ascending: false });

      if (opportunityId) {
        query = query.eq('opportunity_id', opportunityId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as DbProposal[];
    },
    enabled: true,
  });
}

export function useLatestProposal(opportunityId?: string) {
  return useQuery({
    queryKey: ['proposals', 'latest', opportunityId],
    queryFn: async () => {
      if (!opportunityId) return null;

      const { data, error } = await supabase
        .from('proposals')
        .select('*')
        .eq('opportunity_id', opportunityId)
        .eq('is_latest', true)
        .maybeSingle();

      if (error) throw error;
      return data as DbProposal | null;
    },
    enabled: !!opportunityId,
  });
}

export function useCreateProposal() {
  const queryClient = useQueryClient();
  const { user } = useAuthContext();

  return useMutation({
    mutationFn: async (data: ProposalFormData) => {
      // Get the next version number
      const { data: existingProposals } = await supabase
        .from('proposals')
        .select('version_number')
        .eq('opportunity_id', data.opportunity_id)
        .order('version_number', { ascending: false })
        .limit(1);

      const nextVersion = existingProposals && existingProposals.length > 0
        ? existingProposals[0].version_number + 1
        : 1;

      const { data: newProposal, error } = await supabase
        .from('proposals')
        .insert({
          opportunity_id: data.opportunity_id,
          version_number: nextVersion,
          partner: data.partner,
          customer: data.customer,
          scope: data.scope,
          scope_date: data.scope_date,
          project_months: data.project_months,
          scope_items: data.scope_items as unknown as Json,
          pricing_config: data.pricing_config as unknown as Json,
          total_object_count: data.total_object_count,
          total_manual_effort_hours: data.total_manual_effort_hours,
          person_months: data.person_months,
          person_days: data.person_days,
          avg_per_object_effort: data.avg_per_object_effort,
          fte_required: data.fte_required,
          total_license_cost: data.total_license_cost,
          total_professional_service_cost: data.total_professional_service_cost,
          grand_total: data.grand_total,
          total_per_object_cost: data.total_per_object_cost,
          technology_summaries: data.technology_summaries as unknown as Json,
          is_latest: true,
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) throw error;
      return { proposal: newProposal, version: nextVersion };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast({
        title: 'Proposal Saved',
        description: `Version ${result.version} saved successfully`,
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save proposal',
        variant: 'destructive',
      });
    },
  });
}

export function useUpdateProposal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...data }: ProposalFormData & { id: string }) => {
      const { error } = await supabase
        .from('proposals')
        .update({
          partner: data.partner,
          customer: data.customer,
          scope: data.scope,
          scope_date: data.scope_date,
          project_months: data.project_months,
          scope_items: data.scope_items as unknown as Json,
          pricing_config: data.pricing_config as unknown as Json,
          total_object_count: data.total_object_count,
          total_manual_effort_hours: data.total_manual_effort_hours,
          person_months: data.person_months,
          person_days: data.person_days,
          avg_per_object_effort: data.avg_per_object_effort,
          fte_required: data.fte_required,
          total_license_cost: data.total_license_cost,
          total_professional_service_cost: data.total_professional_service_cost,
          grand_total: data.grand_total,
          total_per_object_cost: data.total_per_object_cost,
          technology_summaries: data.technology_summaries as unknown as Json,
        })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast({
        title: 'Success',
        description: 'Proposal updated successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update proposal',
        variant: 'destructive',
      });
    },
  });
}

export function useDeleteProposal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('proposals')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast({
        title: 'Success',
        description: 'Proposal deleted successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete proposal',
        variant: 'destructive',
      });
    },
  });
}
