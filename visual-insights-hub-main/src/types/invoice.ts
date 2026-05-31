export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface Invoice {
  id: string;
  invoice_no: string;
  opportunity_id: string | null;
  opportunity_name: string;
  terms: string;
  invoice_date: string;
  due_date: string;
  ship_to_address: string | null;
  bill_to_address: string | null;
  line_items: LineItem[];
  subtotal: number;
  total: number;
  bank_name: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  bank_routing_number: string | null;
  bank_swift_code: string | null;
  bank_address: string | null;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export type InvoiceStatus = Invoice['status'];
