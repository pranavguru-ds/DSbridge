-- Create proposals table to store full proposal data with versioning
CREATE TABLE public.proposals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  opportunity_id UUID NOT NULL,
  version_number INTEGER NOT NULL DEFAULT 1,
  partner TEXT NOT NULL,
  customer TEXT NOT NULL,
  scope TEXT,
  scope_date DATE NOT NULL DEFAULT CURRENT_DATE,
  project_months INTEGER NOT NULL DEFAULT 6,
  scope_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  pricing_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  total_object_count INTEGER NOT NULL DEFAULT 0,
  total_manual_effort_hours NUMERIC NOT NULL DEFAULT 0,
  person_months NUMERIC NOT NULL DEFAULT 0,
  person_days NUMERIC NOT NULL DEFAULT 0,
  avg_per_object_effort NUMERIC NOT NULL DEFAULT 0,
  fte_required NUMERIC NOT NULL DEFAULT 0,
  total_license_cost NUMERIC NOT NULL DEFAULT 0,
  total_professional_service_cost NUMERIC NOT NULL DEFAULT 0,
  grand_total NUMERIC NOT NULL DEFAULT 0,
  total_per_object_cost NUMERIC NOT NULL DEFAULT 0,
  technology_summaries JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_latest BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add unique constraint for opportunity_id and version_number
ALTER TABLE public.proposals ADD CONSTRAINT proposals_opportunity_version_unique UNIQUE (opportunity_id, version_number);

-- Enable Row Level Security
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;

-- Create policies for proposals
CREATE POLICY "Authenticated users can view proposals" 
ON public.proposals 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can create proposals" 
ON public.proposals 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update proposals" 
ON public.proposals 
FOR UPDATE 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can delete proposals" 
ON public.proposals 
FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_proposals_updated_at
BEFORE UPDATE ON public.proposals
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to mark previous versions as not latest
CREATE OR REPLACE FUNCTION public.mark_previous_proposals_not_latest()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.proposals
  SET is_latest = false
  WHERE opportunity_id = NEW.opportunity_id
    AND id != NEW.id
    AND is_latest = true;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger to auto-mark previous versions
CREATE TRIGGER mark_previous_proposals_not_latest_trigger
AFTER INSERT ON public.proposals
FOR EACH ROW
EXECUTE FUNCTION public.mark_previous_proposals_not_latest();