
-- Update comments from Excel amount column where they were text notes, not actual amounts
UPDATE opportunities SET comments = 'No update on PoC next steps from EY' WHERE deal_name = 'Nationwide Insurance' AND partner = 'EY' AND (comments IS NULL OR comments = '');
UPDATE opportunities SET comments = 'No update on PoC next steps from EY' WHERE deal_name = 'Commerce Bank' AND partner = 'EY' AND (comments IS NULL OR comments = '');
UPDATE opportunities SET comments = 'No update on PoC next steps from EY' WHERE deal_name = 'Austrailian Client' AND partner = 'EY' AND (comments IS NULL OR comments = '');
UPDATE opportunities SET comments = 'Awaiting guidance from customer, last update on 16th Jan' WHERE deal_name = 'Indian Client' AND partner = 'EY' AND (comments IS NULL OR comments = '');
UPDATE opportunities SET comments = 'Awaiting EY update on scope and PoC next steps. Last update on 10th Feb' WHERE deal_name = 'Fidelity' AND partner = 'EY' AND (comments IS NULL OR comments = '');
UPDATE opportunities SET comments = 'Converted 2 sample files shared by EY, awaiting response from EY. Last follow up on 27th Feb' WHERE deal_name LIKE 'Unknown' AND partner = 'EY' AND (comments IS NULL OR comments = '');
UPDATE opportunities SET comments = 'Negotiating on annual license cost, last mail on 24th Feb, Pentaho is get back' WHERE deal_name = 'Pentaho' AND (comments IS NULL OR comments = '');
UPDATE opportunities SET comments = 'No update on PoC next steps from ITC' WHERE deal_name = 'Canara Bank' AND partner = 'ITC' AND (comments IS NULL OR comments = '');
UPDATE opportunities SET comments = 'Awaiting update from ITC on next steps' WHERE deal_name = 'Rio Tinto' AND partner = 'ITC' AND (comments IS NULL OR comments = '');
UPDATE opportunities SET comments = 'No update from LV team' WHERE deal_name LIKE 'Unknown' AND partner = 'LatentView Analytics' AND source_etl_tech = 'SSIS' AND (comments IS NULL OR comments = '');
UPDATE opportunities SET comments = 'No update from LV team' WHERE deal_name = 'Dodge & Cox' AND partner = 'LatentView Analytics' AND (comments IS NULL OR comments = '');
UPDATE opportunities SET comments = 'No update from LV team' WHERE deal_name LIKE 'Unknown' AND partner = 'LatentView Analytics' AND source_db_tech = 'Talend' AND (comments IS NULL OR comments = '');
UPDATE opportunities SET comments = 'No update from client to DXC' WHERE deal_name = 'CIBC_2' AND partner = 'DXC' AND (comments IS NULL OR comments = '');
UPDATE opportunities SET comments = 'Project in Progress' WHERE deal_name = 'SNB' AND partner = 'ITC' AND (comments IS NULL OR comments = '');

-- Fix Capital Group amount (132,000 in Excel)
UPDATE opportunities SET amount = 132000 WHERE deal_name = 'Capital Group' AND partner = 'LTIM';

-- Fix Southeastern Grocers target_db should be DBT BigQuery (was in wrong column in Excel due to TCS shift)
UPDATE opportunities SET target_db_tech = 'DBT BigQuery' WHERE deal_name = 'Southeastern Grocers' AND partner = 'TCS' AND (target_db_tech IS NULL OR target_db_tech = '');

-- Randomize created_at to dates between Feb 1, 2026 and March 10, 2026
UPDATE opportunities
SET created_at = '2026-02-01'::timestamptz + (random() * ('2026-03-10'::timestamptz - '2026-02-01'::timestamptz)) + (random() * interval '23 hours') + (random() * interval '59 minutes')
WHERE deal_name != 'BNY Bank';
