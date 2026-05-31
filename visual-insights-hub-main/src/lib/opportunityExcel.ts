import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import type { DbOpportunity, CurrencyType, OpportunityFormData } from '@/hooks/useOpportunities';
import { supabase } from '@/integrations/supabase/client';

// ============================================================================
// TEMPLATE STRUCTURE (Mandatory spec)
// ============================================================================
// Row 1: Merged section headers
// Row 2: Column headers
// Row 3+: Data
// ============================================================================

export interface SectionDef {
  name: string;
  columns: string[];
}

export const SECTIONS: SectionDef[] = [
  {
    name: 'Deal Information',
    columns: ['Deal Name', 'Partner', 'Contact Name', 'Partner Relations Email', 'Opening Date', 'Closing Date'],
  },
  {
    name: 'Product & Platform',
    columns: ['Product Type', 'Platform', 'Source DB Tech', 'Target DB Tech', 'Source ETL Tech', 'Target ETL Tech'],
  },
  {
    name: 'Stage & Deal Type',
    columns: ['Deal Type', 'Stage'],
  },
  {
    name: 'Value',
    columns: ['Amount', 'Currency', 'Comments'],
  },
];

// Flat ordered column list (Row 2)
export const ORDERED_COLUMNS: string[] = SECTIONS.flatMap(s => s.columns);

// Mandatory columns
export const MANDATORY_COLUMNS = new Set([
  'Deal Name', 'Partner', 'Opening Date', 'Deal Type', 'Stage', 'Amount', 'Currency',
]);

// Stages that mean the deal is still in progress (closing date must be blank)
export const IN_PROGRESS_STAGES = new Set([
  'Lead', 'Demo', 'POC / Pilot', 'Inprogress', 'Prospect', 'Qualified',
  'Proposal', 'Negotiation',
]);

// Stages that require a closing date
export const CLOSED_STAGES = new Set([
  'Project completed', 'Invoice raised', 'Amount received', 'Closed Won', 'Closed Lost',
]);

// Controlled (dropdown) values per spec
export const DEAL_TYPES = ['Active', 'Cold', 'Warm'];
export const STAGES = [
  'Lead', 'Demo', 'POC / Pilot', 'Inprogress',
  'Project completed', 'Invoice raised', 'Amount received',
  'Prospect', 'Qualified', 'Proposal', 'Negotiation',
  'Closed Won', 'Closed Lost',
];
export const CURRENCIES = ['USD', 'INR', 'EUR', 'GBP'];

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

function colLetter(idx: number): string {
  return XLSX.utils.encode_col(idx);
}

function parseExcelDate(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  // Excel serial number
  if (typeof value === 'number') {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      const d = new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d));
      return format(d, 'yyyy-MM-dd');
    }
  }
  if (value instanceof Date) {
    if (isNaN(value.getTime())) return null;
    return format(value, 'yyyy-MM-dd');
  }
  const s = String(value).trim();
  if (!s) return null;
  const d = new Date(s);
  if (isNaN(d.getTime())) return null;
  return format(d, 'yyyy-MM-dd');
}

function isValidEmail(email: string): boolean {
  return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);
}

// ----------------------------------------------------------------------------
// Build a worksheet with Row 1 merged section headers + Row 2 column headers
// ----------------------------------------------------------------------------

function buildTemplateWorksheet(rows: Record<string, any>[]): XLSX.WorkSheet {
  const aoa: any[][] = [];

  // Row 1: section headers (placed at first column of each section, others empty)
  const row1: string[] = new Array(ORDERED_COLUMNS.length).fill('');
  let cursor = 0;
  const merges: XLSX.Range[] = [];
  for (const sec of SECTIONS) {
    row1[cursor] = sec.name;
    if (sec.columns.length > 1) {
      merges.push({
        s: { r: 0, c: cursor },
        e: { r: 0, c: cursor + sec.columns.length - 1 },
      });
    }
    cursor += sec.columns.length;
  }
  aoa.push(row1);

  // Row 2: column headers
  aoa.push([...ORDERED_COLUMNS]);

  // Row 3+: data
  for (const r of rows) {
    aoa.push(ORDERED_COLUMNS.map(c => (r[c] === undefined || r[c] === null ? '' : r[c])));
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!merges'] = merges;

  // Column widths
  ws['!cols'] = ORDERED_COLUMNS.map(c => ({ wch: Math.max(c.length + 2, 18) }));

  // Style section headers (bold, centered, filled)
  const sectionStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 12 },
    fill: { fgColor: { rgb: '1F6F54' } }, // mint-green tone
    alignment: { horizontal: 'center', vertical: 'center' },
  };
  const colHeaderStyle = {
    font: { bold: true, color: { rgb: '1F2937' } },
    fill: { fgColor: { rgb: 'D1FAE5' } },
    alignment: { horizontal: 'center', vertical: 'center' },
  };

  for (let c = 0; c < ORDERED_COLUMNS.length; c++) {
    const r1 = ws[XLSX.utils.encode_cell({ r: 0, c })];
    if (r1 && r1.v !== '') r1.s = sectionStyle;
    const r2 = ws[XLSX.utils.encode_cell({ r: 1, c })];
    if (r2) r2.s = colHeaderStyle;
  }

  // Mark mandatory headers visually with an asterisk-style fill
  for (let c = 0; c < ORDERED_COLUMNS.length; c++) {
    if (MANDATORY_COLUMNS.has(ORDERED_COLUMNS[c])) {
      const cell = ws[XLSX.utils.encode_cell({ r: 1, c })];
      if (cell) cell.s = { ...colHeaderStyle, font: { ...colHeaderStyle.font, color: { rgb: 'B91C1C' } } };
    }
  }

  // Freeze first 2 rows
  ws['!freeze'] = { xSplit: 0, ySplit: 2 };
  (ws as any)['!views'] = [{ state: 'frozen', ySplit: 2 }];

  // Set worksheet range so headers are part of the active range
  const lastRow = aoa.length;
  const lastCol = ORDERED_COLUMNS.length - 1;
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(lastRow - 1, 1), c: lastCol } });

  return ws;
}

// Add Excel data validations (dropdowns) to columns by referencing a hidden Lists sheet
function addDataValidations(
  ws: XLSX.WorkSheet,
  lookups: Record<string, string[]>,
  numDataRows: number,
) {
  const dataStartRow = 3; // 1-indexed Excel row where data begins
  const dataEndRow = dataStartRow + Math.max(numDataRows, 5000) - 1; // allow 5000 rows

  const dvByColumn: Record<string, string[]> = {
    'Deal Type': DEAL_TYPES,
    'Stage': STAGES,
    'Currency': CURRENCIES,
    'Product Type': lookups['product_type'] || [],
    'Platform': lookups['platform'] || [],
    'Source DB Tech': lookups['source_db_tech'] || [],
    'Target DB Tech': lookups['target_db_tech'] || [],
    'Source ETL Tech': lookups['source_etl_tech'] || [],
    'Target ETL Tech': lookups['target_etl_tech'] || [],
  };

  // xlsx community build doesn't write !dataValidation reliably. Use cell comments
  // on the header cell as a fallback to communicate accepted values.
  for (const [colName, values] of Object.entries(dvByColumn)) {
    if (!values || values.length === 0) continue;
    const colIdx = ORDERED_COLUMNS.indexOf(colName);
    if (colIdx < 0) continue;
    const headerAddr = XLSX.utils.encode_cell({ r: 1, c: colIdx });
    const cell = ws[headerAddr];
    if (!cell) continue;
    cell.c = cell.c || [];
    cell.c.push({
      a: 'DS Bridge',
      t: `Allowed values:\n• ${values.join('\n• ')}`,
    });
    (cell.c as any).hidden = true;
  }

  void dataEndRow; // reserved for future native DV support
}

// ----------------------------------------------------------------------------
// PUBLIC API
// ----------------------------------------------------------------------------

export interface ImportError {
  row: number;
  field: string;
  error: string;
}

function dbToTemplateRow(opp: DbOpportunity): Record<string, any> {
  return {
    'Deal Name': opp.deal_name,
    'Partner': opp.partner,
    'Contact Name': opp.contact_name,
    'Partner Relations Email': opp.partner_relations_email || '',
    'Opening Date': opp.opening_date,
    'Closing Date': opp.closing_date || '',
    'Product Type': opp.product_type,
    'Platform': opp.platform,
    'Source DB Tech': opp.source_db_tech || '',
    'Target DB Tech': opp.target_db_tech || '',
    'Source ETL Tech': opp.source_etl_tech || '',
    'Target ETL Tech': opp.target_etl_tech || '',
    'Deal Type': opp.deal_type,
    'Stage': opp.stage,
    'Amount': opp.amount ?? '',
    'Currency': opp.currency_type,
    'Comments': opp.comments || '',
  };
}

async function fetchLookups(): Promise<Record<string, string[]>> {
  const { data } = await supabase
    .from('dropdown_options')
    .select('field_type, value')
    .eq('is_enabled', true)
    .order('sort_order');
  const out: Record<string, string[]> = {};
  data?.forEach(o => {
    out[o.field_type] = out[o.field_type] || [];
    out[o.field_type].push(o.value);
  });
  return out;
}

export async function downloadTemplate() {
  const lookups = await fetchLookups();
  const ws = buildTemplateWorksheet([]);
  addDataValidations(ws, lookups, 0);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Opportunities');

  // Helper sheet listing all valid dropdown values
  const lists: any[][] = [['Deal Type', 'Stage', 'Currency', 'Product Type', 'Platform', 'Source DB Tech', 'Target DB Tech', 'Source ETL Tech', 'Target ETL Tech']];
  const maxLen = Math.max(
    DEAL_TYPES.length, STAGES.length, CURRENCIES.length,
    (lookups['product_type'] || []).length,
    (lookups['platform'] || []).length,
    (lookups['source_db_tech'] || []).length,
    (lookups['target_db_tech'] || []).length,
    (lookups['source_etl_tech'] || []).length,
    (lookups['target_etl_tech'] || []).length,
  );
  for (let i = 0; i < maxLen; i++) {
    lists.push([
      DEAL_TYPES[i] || '',
      STAGES[i] || '',
      CURRENCIES[i] || '',
      lookups['product_type']?.[i] || '',
      lookups['platform']?.[i] || '',
      lookups['source_db_tech']?.[i] || '',
      lookups['target_db_tech']?.[i] || '',
      lookups['source_etl_tech']?.[i] || '',
      lookups['target_etl_tech']?.[i] || '',
    ]);
  }
  const wsLists = XLSX.utils.aoa_to_sheet(lists);
  wsLists['!cols'] = lists[0].map((h: string) => ({ wch: Math.max(String(h).length + 2, 18) }));
  XLSX.utils.book_append_sheet(wb, wsLists, 'Valid Options');

  XLSX.writeFile(wb, `ds_bridge_opportunity_template_${format(new Date(), 'yyyyMMdd')}.xlsx`);
}

export async function exportOpportunities(opportunities: DbOpportunity[]) {
  const lookups = await fetchLookups();
  const rows = opportunities.map(dbToTemplateRow);
  const ws = buildTemplateWorksheet(rows);
  addDataValidations(ws, lookups, rows.length);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Opportunities');
  XLSX.writeFile(wb, `ds_bridge_opportunities_${format(new Date(), 'yyyyMMdd_HHmm')}.xlsx`);
}

// ----------------------------------------------------------------------------
// IMPORT
// ----------------------------------------------------------------------------

export interface ParsedRow {
  rowNum: number;
  data: OpportunityFormData;
}

export interface ImportParseResult {
  rows: ParsedRow[];
  errors: ImportError[];
}

export async function parseImportFile(file: File): Promise<ImportParseResult> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { cellDates: true });
  const sheetName = wb.SheetNames.find(n => n.toLowerCase().includes('opportunit')) || wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  if (!ws) {
    return { rows: [], errors: [{ row: 0, field: 'File', error: 'No worksheet found.' }] };
  }

  const aoa: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false }) as any[][];
  if (aoa.length < 2) {
    return { rows: [], errors: [{ row: 0, field: 'File', error: 'Template is empty.' }] };
  }

  // Locate header row: it's the row that contains "Deal Name"
  let headerRowIdx = aoa.findIndex(r => r && r.some(c => String(c).trim() === 'Deal Name'));
  if (headerRowIdx < 0) headerRowIdx = 1; // default to row 2 (index 1)
  const headers = (aoa[headerRowIdx] || []).map((h: any) => String(h ?? '').trim());

  // Validate column headers & order
  const errors: ImportError[] = [];
  const missingCols = ORDERED_COLUMNS.filter(c => !headers.includes(c));
  if (missingCols.length) {
    errors.push({
      row: headerRowIdx + 1,
      field: 'Headers',
      error: `Missing required column(s): ${missingCols.join(', ')}. Use the official template.`,
    });
    return { rows: [], errors };
  }

  // Build column index map
  const colIdx: Record<string, number> = {};
  ORDERED_COLUMNS.forEach(c => { colIdx[c] = headers.indexOf(c); });

  const parsed: ParsedRow[] = [];

  for (let i = headerRowIdx + 1; i < aoa.length; i++) {
    const raw = aoa[i] || [];
    // Skip fully blank rows
    const isBlank = ORDERED_COLUMNS.every(c => {
      const v = raw[colIdx[c]];
      return v === '' || v === null || v === undefined;
    });
    if (isBlank) continue;

    const rowNum = i + 1; // Excel 1-indexed
    const get = (col: string) => {
      const v = raw[colIdx[col]];
      return v === undefined || v === null ? '' : v;
    };

    // Mandatory checks
    const missing: string[] = [];
    for (const m of MANDATORY_COLUMNS) {
      const v = get(m);
      if (v === '' || v === null || v === undefined) missing.push(m);
    }
    if (missing.length) {
      errors.push({ row: rowNum, field: missing.join(', '), error: `Missing required field(s): ${missing.join(', ')}` });
      continue;
    }

    // Email format
    const email = String(get('Partner Relations Email') || '').trim();
    if (email && !isValidEmail(email)) {
      errors.push({ row: rowNum, field: 'Partner Relations Email', error: `Invalid email: "${email}"` });
      continue;
    }

    // Amount numeric > 0
    const amountRaw = get('Amount');
    const amountNum = Number(String(amountRaw).replace(/[^0-9.\\-]/g, ''));
    if (!isFinite(amountNum) || amountNum <= 0) {
      errors.push({ row: rowNum, field: 'Amount', error: `Amount must be numeric and greater than zero (got "${amountRaw}")` });
      continue;
    }

    // Dates
    const openingDate = parseExcelDate(get('Opening Date'));
    if (!openingDate) {
      errors.push({ row: rowNum, field: 'Opening Date', error: `Invalid Opening Date: "${get('Opening Date')}"` });
      continue;
    }

    const stage = String(get('Stage')).trim();
    let closingDate: string | null = null;
    const rawClosing = get('Closing Date');

    if (IN_PROGRESS_STAGES.has(stage)) {
      if (rawClosing !== '' && rawClosing !== null && rawClosing !== undefined) {
        errors.push({
          row: rowNum,
          field: 'Closing Date',
          error: `Closing Date must be blank when Stage is "${stage}".`,
        });
        continue;
      }
    } else if (CLOSED_STAGES.has(stage)) {
      closingDate = parseExcelDate(rawClosing);
      if (!closingDate) {
        errors.push({
          row: rowNum,
          field: 'Closing Date',
          error: `Closing Date is required when Stage is "${stage}".`,
        });
        continue;
      }
    } else if (rawClosing !== '' && rawClosing !== null && rawClosing !== undefined) {
      // Other stages: if provided, must be valid
      closingDate = parseExcelDate(rawClosing);
      if (!closingDate) {
        errors.push({ row: rowNum, field: 'Closing Date', error: `Invalid Closing Date: "${rawClosing}"` });
        continue;
      }
    }

    if (closingDate && closingDate < openingDate) {
      errors.push({
        row: rowNum,
        field: 'Closing Date',
        error: `Closing Date (${closingDate}) must be on/after Opening Date (${openingDate}).`,
      });
      continue;
    }

    // Controlled values
    const dealType = String(get('Deal Type')).trim();
    if (!DEAL_TYPES.includes(dealType)) {
      errors.push({ row: rowNum, field: 'Deal Type', error: `Invalid Deal Type "${dealType}". Allowed: ${DEAL_TYPES.join(', ')}` });
      continue;
    }
    if (!STAGES.includes(stage)) {
      errors.push({ row: rowNum, field: 'Stage', error: `Invalid Stage "${stage}". Allowed: ${STAGES.join(', ')}` });
      continue;
    }
    const currency = String(get('Currency')).trim().toUpperCase();
    if (!CURRENCIES.includes(currency)) {
      errors.push({ row: rowNum, field: 'Currency', error: `Invalid Currency "${currency}". Allowed: ${CURRENCIES.join(', ')}` });
      continue;
    }

    const data: OpportunityFormData = {
      deal_name: String(get('Deal Name')).trim(),
      partner: String(get('Partner')).trim(),
      contact_name: String(get('Contact Name') || '').trim() || String(get('Partner')).trim(),
      partner_relations_email: email || undefined,
      opening_date: openingDate,
      closing_date: closingDate || undefined,
      product_type: String(get('Product Type') || '').trim(),
      platform: String(get('Platform') || '').trim(),
      source_db_tech: String(get('Source DB Tech') || '').trim() || undefined,
      target_db_tech: String(get('Target DB Tech') || '').trim() || undefined,
      source_etl_tech: String(get('Source ETL Tech') || '').trim() || undefined,
      target_etl_tech: String(get('Target ETL Tech') || '').trim() || undefined,
      deal_type: dealType,
      stage,
      amount: amountNum,
      currency_type: currency as CurrencyType,
      comments: String(get('Comments') || '').trim() || undefined,
    };

    parsed.push({ rowNum, data });
  }

  return { rows: parsed, errors };
}

// Upserts opportunities by deal_name. Returns counts.
export async function upsertOpportunities(
  rows: ParsedRow[],
  userId: string | null,
): Promise<{ created: number; updated: number; failed: ImportError[] }> {
  const failed: ImportError[] = [];
  let created = 0;
  let updated = 0;

  // Fetch existing names once
  const { data: existing } = await supabase
    .from('opportunities')
    .select('id, deal_name');
  const byName: Record<string, string> = {};
  existing?.forEach(o => { byName[o.deal_name.toLowerCase()] = o.id; });

  for (const { rowNum, data } of rows) {
    try {
      const existingId = byName[data.deal_name.toLowerCase()];
      if (existingId) {
        const { error } = await supabase
          .from('opportunities')
          .update(data as any)
          .eq('id', existingId);
        if (error) throw error;
        updated++;
      } else {
        const { error } = await supabase
          .from('opportunities')
          .insert({ ...(data as any), created_by: userId });
        if (error) throw error;
        created++;
      }
    } catch (err: any) {
      failed.push({ row: rowNum, field: 'Database', error: err?.message || 'Insert/update failed' });
    }
  }

  return { created, updated, failed };
}
