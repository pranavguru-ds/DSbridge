-- Create enum for dropdown field types
CREATE TYPE public.dropdown_field_type AS ENUM (
  'partner',
  'product_type',
  'platform',
  'source_db_tech',
  'target_db_tech',
  'source_etl_tech',
  'target_etl_tech',
  'stage',
  'deal_type'
);

-- Create dropdown options table
CREATE TABLE public.dropdown_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  field_type dropdown_field_type NOT NULL,
  value TEXT NOT NULL,
  label TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(field_type, value)
);

-- Enable RLS
ALTER TABLE public.dropdown_options ENABLE ROW LEVEL SECURITY;

-- Allow everyone to read enabled options (for the forms)
CREATE POLICY "Anyone can read enabled dropdown options"
ON public.dropdown_options
FOR SELECT
USING (true);

-- For now, allow authenticated users to manage options (in production, restrict to admins)
CREATE POLICY "Authenticated users can insert dropdown options"
ON public.dropdown_options
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update dropdown options"
ON public.dropdown_options
FOR UPDATE
TO authenticated
USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_dropdown_options_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_dropdown_options_updated_at
BEFORE UPDATE ON public.dropdown_options
FOR EACH ROW
EXECUTE FUNCTION public.update_dropdown_options_updated_at();

-- Insert default values for each field type
-- Partners
INSERT INTO public.dropdown_options (field_type, value, label, sort_order) VALUES
('partner', 'partner_a', 'Partner A', 1),
('partner', 'partner_b', 'Partner B', 2),
('partner', 'partner_c', 'Partner C', 3);

-- Product Types
INSERT INTO public.dropdown_options (field_type, value, label, sort_order) VALUES
('product_type', 'ds_migrate', 'DS Migrate', 1),
('product_type', 'ds_datamaps', 'DS DataMaps', 2),
('product_type', 'ds_datacitizen', 'DS DataCitizen', 3);

-- Platforms
INSERT INTO public.dropdown_options (field_type, value, label, sort_order) VALUES
('platform', 'aws', 'AWS', 1),
('platform', 'gcp', 'GCP', 2),
('platform', 'onprem', 'OnPrem', 3);

-- Source/Target DB Technologies
INSERT INTO public.dropdown_options (field_type, value, label, sort_order) VALUES
('source_db_tech', 'oracle', 'Oracle', 1),
('source_db_tech', 'sql_server', 'SQL Server', 2),
('source_db_tech', 'mysql', 'MySQL', 3),
('source_db_tech', 'postgresql', 'PostgreSQL', 4),
('source_db_tech', 'teradata', 'Teradata', 5),
('source_db_tech', 'db2', 'DB2', 6);

INSERT INTO public.dropdown_options (field_type, value, label, sort_order) VALUES
('target_db_tech', 'bigquery', 'BigQuery', 1),
('target_db_tech', 'snowflake', 'Snowflake', 2),
('target_db_tech', 'redshift', 'Redshift', 3),
('target_db_tech', 'databricks', 'Databricks', 4),
('target_db_tech', 'synapse', 'Azure Synapse', 5);

-- Source/Target ETL Technologies
INSERT INTO public.dropdown_options (field_type, value, label, sort_order) VALUES
('source_etl_tech', 'informatica', 'Informatica', 1),
('source_etl_tech', 'datastage', 'DataStage', 2),
('source_etl_tech', 'talend', 'Talend', 3),
('source_etl_tech', 'ssis', 'SSIS', 4),
('source_etl_tech', 'abinitio', 'Ab Initio', 5);

INSERT INTO public.dropdown_options (field_type, value, label, sort_order) VALUES
('target_etl_tech', 'dataflow', 'Google Dataflow', 1),
('target_etl_tech', 'glue', 'AWS Glue', 2),
('target_etl_tech', 'adf', 'Azure Data Factory', 3),
('target_etl_tech', 'airflow', 'Apache Airflow', 4),
('target_etl_tech', 'dbt', 'dbt', 5);

-- Stages
INSERT INTO public.dropdown_options (field_type, value, label, sort_order) VALUES
('stage', 'qualification', 'Qualification', 1),
('stage', 'needs_analysis', 'Needs Analysis', 2),
('stage', 'value_proposition', 'Value Proposition', 3),
('stage', 'identify_decision_makers', 'Identify Decision Makers', 4),
('stage', 'platform_demo', 'Platform Demo', 5),
('stage', 'poc', 'Proof Of Concept (POC)', 6),
('stage', 'pilot', 'Pilot', 7),
('stage', 'proposal', 'Proposal/Price Quote', 8),
('stage', 'negotiation', 'Negotiation/Review', 9),
('stage', 'hold', 'Hold', 10),
('stage', 'closed_won', 'Closed Won', 11),
('stage', 'closed_lost', 'Closed Lost', 12),
('stage', 'closed_lost_competition', 'Closed-Lost to Competition', 13);

-- Deal Types
INSERT INTO public.dropdown_options (field_type, value, label, sort_order) VALUES
('deal_type', 'cold', 'Cold', 1),
('deal_type', 'warm', 'Warm', 2),
('deal_type', 'active', 'Active', 3),
('deal_type', 'prospect', 'Prospect', 4);