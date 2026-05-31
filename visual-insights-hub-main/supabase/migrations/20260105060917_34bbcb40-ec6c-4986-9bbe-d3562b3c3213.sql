-- Create table for script types linked to source DB technologies
CREATE TABLE public.db_script_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_db_tech text NOT NULL,
  script_type text NOT NULL,
  is_enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(source_db_tech, script_type)
);

-- Enable RLS
ALTER TABLE public.db_script_types ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone authenticated can read enabled script types
CREATE POLICY "Authenticated users can view script types"
ON public.db_script_types
FOR SELECT
TO authenticated
USING (true);

-- Policy: Only admins can insert script types
CREATE POLICY "Admins can insert script types"
ON public.db_script_types
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'));

-- Policy: Only admins can update script types
CREATE POLICY "Admins can update script types"
ON public.db_script_types
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'));

-- Policy: Only admins can delete script types
CREATE POLICY "Admins can delete script types"
ON public.db_script_types
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'));

-- Insert default script types based on existing hardcoded values
INSERT INTO public.db_script_types (source_db_tech, script_type, sort_order) VALUES
-- Teradata
('Teradata', 'BTEQ', 1),
('Teradata', 'DDLs', 2),
('Teradata', 'DMLs', 3),
('Teradata', 'Stored Procedures', 4),
('Teradata', 'Macro', 5),
('Teradata', 'TPMP', 6),
-- Netezza
('Netezza', 'DDLs', 1),
('Netezza', 'DMLs', 2),
('Netezza', 'Stored Procedures', 3),
-- Oracle
('Oracle', 'DDLs', 1),
('Oracle', 'DMLs', 2),
('Oracle', 'Stored Procedures', 3),
-- MySQL
('MySQL', 'DDLs', 1),
('MySQL', 'DMLs', 2),
-- SQL Server
('SQL Server', 'DDLs', 1),
('SQL Server', 'Stored Procedures', 2),
-- DB2
('DB2', 'DDLs', 1),
('DB2', 'DMLs', 2),
-- Greenplum
('Greenplum', 'DDLs', 1),
('Greenplum', 'DMLs', 2),
('Greenplum', 'Stored Procedures', 3),
-- Hive
('Hive', 'DDLs', 1),
('Hive', 'DMLs', 2),
('Hive', 'Stored Procedures', 3),
-- Snowflake
('Snowflake', 'DDLs', 1),
('Snowflake', 'DMLs', 2),
('Snowflake', 'Stored Procedures', 3),
-- SAP HANA
('SAP HANA', 'DDLs', 1),
('SAP HANA', 'DMLs', 2),
('SAP HANA', 'Calculated Views', 3),
-- Sybase IQ
('Sybase IQ', 'DDLs', 1),
('Sybase IQ', 'DMLs', 2),
('Sybase IQ', 'Stored Procedures', 3),
-- Azure Synapse Analytics
('Azure Synapse Analytics', 'DDLs', 1),
('Azure Synapse Analytics', 'DMLs', 2),
('Azure Synapse Analytics', 'Stored Procedures', 3);