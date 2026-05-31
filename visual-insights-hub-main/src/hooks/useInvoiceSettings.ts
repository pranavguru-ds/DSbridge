import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface InvoiceSetting {
  id: string;
  setting_key: string;
  setting_value: string | null;
  created_at: string;
  updated_at: string;
}

export const INVOICE_SETTING_KEYS = {
  COMPANY_NAME: 'company_name',
  COMPANY_TAGLINE: 'company_tagline',
  COMPANY_LOGO_URL: 'company_logo_url',
  BANK_NAME: 'bank_name',
  BANK_ACCOUNT_NAME: 'bank_account_name',
  BANK_ACCOUNT_NUMBER: 'bank_account_number',
  BANK_ROUTING_NUMBER: 'bank_routing_number',
  BANK_SWIFT_CODE: 'bank_swift_code',
  BANK_ADDRESS: 'bank_address',
  FOOTER_COMPANY_NAME: 'footer_company_name',
  DEFAULT_NOTES: 'default_notes',
} as const;

export type InvoiceSettingKey = typeof INVOICE_SETTING_KEYS[keyof typeof INVOICE_SETTING_KEYS];

export function useInvoiceSettings() {
  return useQuery({
    queryKey: ['invoice-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('invoice_settings')
        .select('*');
      
      if (error) throw error;
      
      // Convert to a key-value map
      const settingsMap: Record<string, string> = {};
      (data || []).forEach(setting => {
        settingsMap[setting.setting_key] = setting.setting_value || '';
      });
      
      return settingsMap;
    },
  });
}

export function useUpdateInvoiceSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ key, value }: { key: string; value: string }) => {
      // First try to update existing setting
      const { data: existing } = await supabase
        .from('invoice_settings')
        .select('id')
        .eq('setting_key', key)
        .single();

      if (existing) {
        const { error } = await supabase
          .from('invoice_settings')
          .update({ setting_value: value })
          .eq('id', existing.id);
        
        if (error) throw error;
      } else {
        // Insert new setting
        const { error } = await supabase
          .from('invoice_settings')
          .insert({ setting_key: key, setting_value: value });
        
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoice-settings'] });
    },
  });
}

export function useBulkUpdateInvoiceSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: Record<string, string>) => {
      for (const [key, value] of Object.entries(settings)) {
        const { data: existing } = await supabase
          .from('invoice_settings')
          .select('id')
          .eq('setting_key', key)
          .single();

        if (existing) {
          await supabase
            .from('invoice_settings')
            .update({ setting_value: value })
            .eq('id', existing.id);
        } else {
          await supabase
            .from('invoice_settings')
            .insert({ setting_key: key, setting_value: value });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoice-settings'] });
    },
  });
}
