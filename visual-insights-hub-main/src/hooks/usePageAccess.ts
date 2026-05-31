import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuthContext } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export type PageName = 'dashboard' | 'opportunities' | 'invoices' | 'delivery' | 'estimates';

export interface PageAccess {
  id: string;
  user_id: string;
  page_name: PageName;
  has_access: boolean;
  created_at: string;
  updated_at: string;
}

export function usePageAccess() {
  const { user, isAdmin } = useAuthContext();

  return useQuery({
    queryKey: ['page-access', user?.id],
    queryFn: async () => {
      if (!user) return null;

      const { data, error } = await supabase
        .from('page_access')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;
      return data as PageAccess[];
    },
    enabled: !!user,
  });
}

export function useHasPageAccess(pageName: PageName): boolean {
  const { data: pageAccess, isLoading } = usePageAccess();
  const { isAdmin } = useAuthContext();

  // Admin has access to everything
  if (isAdmin) return true;
  
  // Still loading
  if (isLoading || !pageAccess) return false;

  const access = pageAccess.find(p => p.page_name === pageName);
  return access?.has_access ?? false;
}

export function useUserPageAccess(userId: string) {
  return useQuery({
    queryKey: ['user-page-access', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('page_access')
        .select('*')
        .eq('user_id', userId);

      if (error) throw error;
      return data as PageAccess[];
    },
    enabled: !!userId,
  });
}

export function useUpdatePageAccess() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, pageName, hasAccess }: { userId: string; pageName: PageName; hasAccess: boolean }) => {
      // First try to update
      const { data: existing } = await supabase
        .from('page_access')
        .select('id')
        .eq('user_id', userId)
        .eq('page_name', pageName)
        .single();

      if (existing) {
        const { error } = await supabase
          .from('page_access')
          .update({ has_access: hasAccess })
          .eq('user_id', userId)
          .eq('page_name', pageName);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('page_access')
          .insert({ user_id: userId, page_name: pageName, has_access: hasAccess });
        if (error) throw error;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['user-page-access', variables.userId] });
      queryClient.invalidateQueries({ queryKey: ['page-access'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update page access',
        variant: 'destructive',
      });
    },
  });
}

export type AppRoleType = 'admin' | 'sales' | 'project_manager' | 'user';

export function useInitializePageAccess() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: AppRoleType }) => {
      const { error } = await supabase.rpc('initialize_page_access_for_user', {
        _user_id: userId,
        _role: role,
      });
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['user-page-access', variables.userId] });
      queryClient.invalidateQueries({ queryKey: ['page-access'] });
    },
  });
}
