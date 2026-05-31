
-- Custom fields definition table
CREATE TABLE public.custom_fields (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  field_key TEXT NOT NULL UNIQUE,
  field_label TEXT NOT NULL,
  field_type TEXT NOT NULL CHECK (field_type IN ('text','number','date','multi_select','searchable_select','currency')),
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  currency_options JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_in_table BOOLEAN NOT NULL DEFAULT false,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.custom_fields ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view custom fields"
  ON public.custom_fields FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can insert custom fields"
  ON public.custom_fields FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update custom fields"
  ON public.custom_fields FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete custom fields"
  ON public.custom_fields FOR DELETE
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_custom_fields_updated_at
  BEFORE UPDATE ON public.custom_fields
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Custom field values stored per opportunity
ALTER TABLE public.opportunities
  ADD COLUMN IF NOT EXISTS custom_fields_data JSONB NOT NULL DEFAULT '{}'::jsonb;
