-- Create currency type enum
CREATE TYPE public.currency_type AS ENUM ('USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'JPY', 'CNY');

-- Create opportunities table
CREATE TABLE public.opportunities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_name TEXT NOT NULL,
  partner TEXT NOT NULL,
  partner_relations_email TEXT,
  deal_type TEXT NOT NULL DEFAULT 'Prospect',
  product_type TEXT NOT NULL,
  source_db_tech TEXT,
  source_db_scripts JSONB DEFAULT '[]'::jsonb,
  source_etl_tech TEXT,
  source_etl_scripts JSONB DEFAULT '[]'::jsonb,
  target_db_tech TEXT,
  target_db_scripts JSONB DEFAULT '[]'::jsonb,
  target_etl_tech TEXT,
  target_etl_scripts JSONB DEFAULT '[]'::jsonb,
  total_script_count INTEGER DEFAULT 0,
  platform TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  amount NUMERIC DEFAULT 0,
  currency_type currency_type NOT NULL DEFAULT 'USD',
  opening_date DATE NOT NULL DEFAULT CURRENT_DATE,
  closing_date DATE,
  stage TEXT NOT NULL DEFAULT 'Qualification',
  comments TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Authenticated users can view opportunities"
  ON public.opportunities
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can create opportunities"
  ON public.opportunities
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update opportunities"
  ON public.opportunities
  FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can delete opportunities"
  ON public.opportunities
  FOR DELETE
  USING (has_role(auth.uid(), 'admin'));

-- Create trigger for updated_at
CREATE TRIGGER update_opportunities_updated_at
  BEFORE UPDATE ON public.opportunities
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Add currency_type column to invoices table
ALTER TABLE public.invoices ADD COLUMN currency_type currency_type NOT NULL DEFAULT 'USD';