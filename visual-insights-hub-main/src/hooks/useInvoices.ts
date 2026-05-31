import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Invoice, LineItem } from '@/types/invoice';
import { useToast } from '@/hooks/use-toast';
import type { Json } from '@/integrations/supabase/types';

export function useInvoices() {
  return useQuery({
    queryKey: ['invoices'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('invoices')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return (data || []).map(item => ({
        ...item,
        line_items: (item.line_items || []) as unknown as LineItem[],
      })) as Invoice[];
    },
  });
}

export function useInvoice(id: string) {
  return useQuery({
    queryKey: ['invoices', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('invoices')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) throw error;
      return {
        ...data,
        line_items: (data.line_items || []) as unknown as LineItem[],
      } as Invoice;
    },
    enabled: !!id,
  });
}

export function useCreateInvoice() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (invoice: Omit<Invoice, 'id' | 'invoice_no' | 'created_at' | 'updated_at' | 'created_by'>) => {
      const { data: userData } = await supabase.auth.getUser();
      
      const { data: countData } = await supabase
        .from('invoices')
        .select('invoice_no')
        .order('created_at', { ascending: false })
        .limit(1);
      
      const lastNum = countData?.[0]?.invoice_no 
        ? parseInt(countData[0].invoice_no.replace('INV-', '')) 
        : 1000;
      const newInvoiceNo = `INV-${String(lastNum + 1).padStart(6, '0')}`;

      const { data, error } = await supabase
        .from('invoices')
        .insert([{
          opportunity_id: invoice.opportunity_id || null,
          opportunity_name: invoice.opportunity_name,
          terms: invoice.terms,
          invoice_date: invoice.invoice_date,
          due_date: invoice.due_date,
          ship_to_address: invoice.ship_to_address || null,
          bill_to_address: invoice.bill_to_address || null,
          line_items: JSON.parse(JSON.stringify(invoice.line_items)) as Json,
          subtotal: invoice.subtotal,
          total: invoice.total,
          bank_name: invoice.bank_name || null,
          bank_account_name: invoice.bank_account_name || null,
          bank_account_number: invoice.bank_account_number || null,
          bank_routing_number: invoice.bank_routing_number || null,
          bank_swift_code: invoice.bank_swift_code || null,
          bank_address: (invoice as any).bank_address || null,
          status: invoice.status,
          notes: invoice.notes || null,
          invoice_no: newInvoiceNo,
          created_by: userData?.user?.id || null,
        }])
        .select()
        .single();
      
      if (error) throw error;

      // Update invoiced_count for each line item's script type
      if (invoice.opportunity_id && invoice.line_items?.length > 0) {
        // Get the delivery project for this opportunity
        const { data: deliveryProject } = await supabase
          .from('delivery_projects')
          .select('id')
          .eq('opportunity_id', invoice.opportunity_id)
          .single();

        if (deliveryProject) {
          // Update invoiced_count for each script type
          for (const lineItem of invoice.line_items) {
            const { data: script } = await supabase
              .from('delivery_scripts')
              .select('id, invoiced_count')
              .eq('delivery_project_id', deliveryProject.id)
              .eq('script_type', lineItem.description)
              .single();

            if (script) {
              await supabase
                .from('delivery_scripts')
                .update({ invoiced_count: script.invoiced_count + lineItem.quantity })
                .eq('id', script.id);
            }
          }
        }
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['delivery-projects'] });
      toast({ title: 'Invoice created successfully' });
    },
    onError: (error) => {
      toast({ title: 'Failed to create invoice', description: error.message, variant: 'destructive' });
    },
  });
}

export function useUpdateInvoice() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...invoice }: Partial<Invoice> & { id: string }) => {
      const updateData: Record<string, unknown> = { ...invoice };
      if (invoice.line_items) {
        updateData.line_items = JSON.parse(JSON.stringify(invoice.line_items));
      }
      
      const { data, error } = await supabase
        .from('invoices')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast({ title: 'Invoice updated successfully' });
    },
    onError: (error) => {
      toast({ title: 'Failed to update invoice', description: error.message, variant: 'destructive' });
    },
  });
}

export function useDeleteInvoice() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast({ title: 'Invoice deleted successfully' });
    },
    onError: (error) => {
      toast({ title: 'Failed to delete invoice', description: error.message, variant: 'destructive' });
    },
  });
}
