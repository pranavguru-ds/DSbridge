-- Add bank_address column to invoices table for bank address
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS bank_address TEXT;