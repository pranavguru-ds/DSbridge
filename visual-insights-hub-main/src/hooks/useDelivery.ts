import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { CurrencyType } from './useOpportunities';

export interface DeliveryProject {
  id: string;
  opportunity_id: string;
  deal_name: string;
  partner: string;
  contact_name: string | null;
  currency_type: CurrencyType;
  amount: number | null;
  project_manager_id: string | null;
  project_manager_name?: string;
  status: string;
  closed_won_date: string;
  created_at: string;
  updated_at: string;
  scripts?: DeliveryScript[];
  total_planned: number;
  total_delivered: number;
  total_approved: number;
  total_pending: number;
  progress_percentage: number;
}

export interface DeliveryScript {
  id: string;
  delivery_project_id: string;
  script_type: string;
  planned_count: number;
  delivered_count: number;
  approved_count: number;
  invoiced_count: number;
  pending_count: number;
  status: string;
  approved_by: string | null;
  approved_date: string | null;
  remarks: string | null;
  created_at: string;
  updated_at: string;
}

export function useDeliveryProjects() {
  return useQuery({
    queryKey: ['delivery-projects'],
    queryFn: async () => {
      // Fetch delivery projects
      const { data: projects, error: projectsError } = await supabase
        .from('delivery_projects')
        .select('*')
        .order('created_at', { ascending: false });

      if (projectsError) throw projectsError;

      // Fetch all delivery scripts
      const { data: scripts, error: scriptsError } = await supabase
        .from('delivery_scripts')
        .select('*');

      if (scriptsError) throw scriptsError;

      // Fetch project manager names
      const pmIds = [...new Set(projects?.filter(p => p.project_manager_id).map(p => p.project_manager_id))];
      let pmNames: Record<string, string> = {};
      
      if (pmIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, full_name')
          .in('user_id', pmIds);
        
        profiles?.forEach(p => {
          pmNames[p.user_id] = p.full_name || 'Unknown';
        });
      }

      // Map scripts to projects and calculate totals
      return (projects || []).map(project => {
        const projectScripts = (scripts || []).filter(s => s.delivery_project_id === project.id) as DeliveryScript[];
        
        const total_planned = projectScripts.reduce((sum, s) => sum + (s.planned_count || 0), 0);
        const total_delivered = projectScripts.reduce((sum, s) => sum + (s.delivered_count || 0), 0);
        const total_approved = projectScripts.reduce((sum, s) => sum + (s.approved_count || 0), 0);
        const total_pending = total_planned - total_approved;
        const progress_percentage = total_planned > 0 ? Math.round((total_approved / total_planned) * 100) : 0;

        return {
          ...project,
          scripts: projectScripts,
          project_manager_name: project.project_manager_id ? pmNames[project.project_manager_id] : null,
          total_planned,
          total_delivered,
          total_approved,
          total_pending,
          progress_percentage,
        } as DeliveryProject;
      });
    },
  });
}

export function useDeliveryProject(id: string) {
  return useQuery({
    queryKey: ['delivery-project', id],
    queryFn: async () => {
      const { data: project, error: projectError } = await supabase
        .from('delivery_projects')
        .select('*')
        .eq('id', id)
        .single();

      if (projectError) throw projectError;

      const { data: scripts, error: scriptsError } = await supabase
        .from('delivery_scripts')
        .select('*')
        .eq('delivery_project_id', id);

      if (scriptsError) throw scriptsError;

      const projectScripts = (scripts || []) as DeliveryScript[];
      const total_planned = projectScripts.reduce((sum, s) => sum + (s.planned_count || 0), 0);
      const total_delivered = projectScripts.reduce((sum, s) => sum + (s.delivered_count || 0), 0);
      const total_approved = projectScripts.reduce((sum, s) => sum + (s.approved_count || 0), 0);
      const total_pending = total_planned - total_approved;
      const progress_percentage = total_planned > 0 ? Math.round((total_approved / total_planned) * 100) : 0;

      return {
        ...project,
        scripts: projectScripts,
        total_planned,
        total_delivered,
        total_approved,
        total_pending,
        progress_percentage,
      } as DeliveryProject;
    },
    enabled: !!id,
  });
}

export function useUpdateDeliveryScript() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      id, 
      delivered_count, 
      approved_count, 
      remarks,
      approved_by,
      approved_date 
    }: { 
      id: string; 
      delivered_count?: number; 
      approved_count?: number;
      remarks?: string;
      approved_by?: string;
      approved_date?: string;
    }) => {
      const updateData: any = {};
      if (delivered_count !== undefined) updateData.delivered_count = delivered_count;
      if (approved_count !== undefined) {
        updateData.approved_count = approved_count;
        updateData.approved_by = approved_by;
        updateData.approved_date = approved_date || new Date().toISOString();
      }
      if (remarks !== undefined) updateData.remarks = remarks;

      const { error } = await supabase
        .from('delivery_scripts')
        .update(updateData)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-projects'] });
      queryClient.invalidateQueries({ queryKey: ['delivery-project'] });
      toast({
        title: 'Success',
        description: 'Script counts updated successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update script counts',
        variant: 'destructive',
      });
    },
  });
}

export function useAssignProjectManager() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ projectId, managerId }: { projectId: string; managerId: string | null }) => {
      const { error } = await supabase
        .from('delivery_projects')
        .update({ project_manager_id: managerId })
        .eq('id', projectId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-projects'] });
      queryClient.invalidateQueries({ queryKey: ['delivery-project'] });
      toast({
        title: 'Success',
        description: 'Project manager assigned successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to assign project manager',
        variant: 'destructive',
      });
    },
  });
}

export function useProjectManagers() {
  return useQuery({
    queryKey: ['project-managers'],
    queryFn: async () => {
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'project_manager');

      if (rolesError) throw rolesError;

      const userIds = roles?.map(r => r.user_id) || [];
      
      if (userIds.length === 0) return [];

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .in('user_id', userIds);

      if (profilesError) throw profilesError;

      return profiles || [];
    },
  });
}

export function useUpdateInvoicedCount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, invoiced_count }: { id: string; invoiced_count: number }) => {
      const { error } = await supabase
        .from('delivery_scripts')
        .update({ invoiced_count })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-projects'] });
      queryClient.invalidateQueries({ queryKey: ['delivery-project'] });
    },
  });
}
