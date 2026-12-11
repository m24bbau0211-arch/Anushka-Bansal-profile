import * as XLSX from 'xlsx';
import { EMPLOYEE_COLUMNS, EmployeeRecord } from '../types/hr';

export interface ParseResult {
  records: EmployeeRecord[];
  sheetName?: string;
  warnings: string[];
}

const REQUIRED_CORE_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Attrition',
] as const;

function normalizeHeaderKey(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

const CANONICAL_BY_NORMALIZED: Record<string, keyof EmployeeRecord> = EMPLOYEE_COLUMNS.reduce(
  (acc, col) => {
    acc[normalizeHeaderKey(col)] = col;
    return acc;
  },
  {} as Record<string, keyof EmployeeRecord>
);

// Helpful aliases in case an uploaded CSV/XLSX uses minor spacing variations
const HEADER_ALIASES: Record<string, keyof EmployeeRecord> = {
  emp_id: 'Employee_ID',
  employeeid: 'Employee_ID',
  dept: 'Department',
  joblevel: 'Job_Level',
  level: 'Job_Level',
  city: 'Location',
  tenure: 'Tenure_Years',
  annual_ctc: 'Annual_CTC_Lakh',
  ctc_lakh: 'Annual_CTC_Lakh',
  ctc: 'Annual_CTC_Lakh',
  workmode: 'Work_Mode',
  commute: 'Commute_Minutes',
  satisfaction: 'Job_Satisfaction',
  wlb: 'Work_Life_Balance',
  manager_score: 'Manager_Rating',
  performance: 'Performance_Rating',
  perf_rating: 'Performance_Rating',
  years_since_promo: 'Years_Since_Promotion',
  promotion_gap: 'Years_Since_Promotion',
  exitdate: 'Exit_Date',
  exittype: 'Exit_Type',
  exitreason: 'Exit_Reason',
};

function resolveColumnName(header: string): keyof EmployeeRecord | null {
  const norm = normalizeHeaderKey(header);
  return CANONICAL_BY_NORMALIZED[norm] ?? HEADER_ALIASES[norm] ?? null;
}

function toNullableNumber(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  const cleaned = String(val).trim().replace(/[₹,%]/g, '').replace(/,/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function toYesNo(val: unknown): 'Yes' | 'No' {
  const s = String(val ?? '')
    .trim()
    .toLowerCase();
  if (s === 'yes' || s === 'y' || s === '1' || s === 'true' || s === 'left') {
    return 'Yes';
  }
  return 'No';
}

function formatDateValue(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const yyyy = val.getFullYear();
    const mm = String(val.getMonth() + 1).padStart(2, '0');
    const dd = String(val.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  if (typeof val === 'number' && val > 20000 && val < 80000) {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }
  return String(val).trim();
}

function parseCsvText(text: string): Record<string, string>[] {
  const cleanText = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  const nonEmptyRows = rows.filter((r) => r.some((cell) => cell.trim() !== ''));
  if (nonEmptyRows.length < 2) {
    return [];
  }

  const headers = nonEmptyRows[0].map((h) => h.trim());
  const objects: Record<string, string>[] = [];

  for (let i = 1; i < nonEmptyRows.length; i++) {
    const row = nonEmptyRows[i];
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      if (header) {
        obj[header] = row[idx] ?? '';
      }
    });
    objects.push(obj);
  }

  return objects;
}

function mapRawRowsToEmployees(rawRows: Record<string, unknown>[]): {
  records: EmployeeRecord[];
  warnings: string[];
} {
  if (rawRows.length === 0) {
    throw new Error('The uploaded file contains headers or rows with no employee data.');
  }

  const rawHeaders = Object.keys(rawRows[0]);
  const headerMap = new Map<string, keyof EmployeeRecord>();
  const matchedCanonical = new Set<keyof EmployeeRecord>();

  for (const h of rawHeaders) {
    const canonical = resolveColumnName(h);
    if (canonical) {
      headerMap.set(h, canonical);
      matchedCanonical.add(canonical);
    }
  }

  const missingCore = REQUIRED_CORE_COLUMNS.filter((col) => !matchedCanonical.has(col));
  if (missingCore.length > 0) {
    throw new Error(
      `Missing required column(s): ${missingCore.join(', ')}. Ensure your data includes Employee_ID, Department, Job_Level, Location, and Attrition.`
    );
  }

  const missingOptional = EMPLOYEE_COLUMNS.filter(
    (col) => !matchedCanonical.has(col)
  );
  const warnings: string[] = [];
  if (missingOptional.length > 0) {
    warnings.push(
      `Optional column(s) not found and defaulted to blank: ${missingOptional.join(', ')}.`
    );
  }

  const records: EmployeeRecord[] = [];
  let skippedBlankRows = 0;

  rawRows.forEach((raw, idx) => {
    const mapped: Partial<Record<keyof EmployeeRecord, unknown>> = {};
    headerMap.forEach((canonical, rawKey) => {
      mapped[canonical] = raw[rawKey];
    });

    const empId = String(mapped.Employee_ID ?? '').trim();
    const dept = String(mapped.Department ?? '').trim();
    const level = String(mapped.Job_Level ?? '').trim();
    const loc = String(mapped.Location ?? '').trim();

    if (!empId && !dept && !level && !loc) {
      skippedBlankRows++;
      return;
    }

    const attrition = toYesNo(mapped.Attrition);

    records.push({
      Employee_ID: empId || `ROW-${idx + 1}`,
      Department: dept || 'Unspecified',
      Job_Level: level || 'Unspecified',
      Location: loc || 'Unspecified',
      Gender: String(mapped.Gender ?? '').trim() || 'Unspecified',
      Age: toNullableNumber(mapped.Age),
      Tenure_Years: toNullableNumber(mapped.Tenure_Years),
      Annual_CTC_Lakh: toNullableNumber(mapped.Annual_CTC_Lakh),
      Work_Mode: String(mapped.Work_Mode ?? '').trim() || 'Unspecified',
      Commute_Minutes: toNullableNumber(mapped.Commute_Minutes),
      Overtime: toYesNo(mapped.Overtime),
      Job_Satisfaction: toNullableNumber(mapped.Job_Satisfaction),
      Work_Life_Balance: toNullableNumber(mapped.Work_Life_Balance),
      Manager_Rating: toNullableNumber(mapped.Manager_Rating),
      Performance_Rating: toNullableNumber(mapped.Performance_Rating),
      Years_Since_Promotion: toNullableNumber(mapped.Years_Since_Promotion),
      Training_Hours: toNullableNumber(mapped.Training_Hours),
      Attrition: attrition,
      Exit_Date: attrition === 'Yes' ? formatDateValue(mapped.Exit_Date) : '',
      Exit_Type:
        attrition === 'Yes' ? String(mapped.Exit_Type ?? '').trim() : '',
      Exit_Reason:
        attrition === 'Yes' ? String(mapped.Exit_Reason ?? '').trim() : '',
    });
  });

  if (skippedBlankRows > 0) {
    warnings.push(`Skipped ${skippedBlankRows} empty row(s) during import.`);
  }

  if (records.length === 0) {
    throw new Error('No valid employee records were found after parsing the file.');
  }

  return { records, warnings };
}

export async function parseEmployeeFile(file: File): Promise<ParseResult> {
  const fileName = file.name.toLowerCase();

  if (fileName.endsWith('.csv')) {
    const text = await file.text();
    const rawRows = parseCsvText(text);
    const { records, warnings } = mapRawRowsToEmployees(rawRows);
    return { records, warnings };
  }

  if (
    fileName.endsWith('.xlsx') ||
    fileName.endsWith('.xls') ||
    fileName.endsWith('.xlsm') ||
    fileName.endsWith('.xlsb')
  ) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('The uploaded Excel workbook does not contain any worksheets.');
    }

    const exactSheet = workbook.SheetNames.find((name) => name === 'Employee_Data');
    const caseInsensitiveSheet = workbook.SheetNames.find(
      (name) => name.trim().toLowerCase() === 'employee_data'
    );
    const targetSheetName = exactSheet ?? caseInsensitiveSheet;

    if (!targetSheetName) {
      throw new Error(
        `Worksheet "Employee_Data" was not found in "${file.name}". Available sheets: ${workbook.SheetNames.join(', ')}.`
      );
    }

    const sheet = workbook.Sheets[targetSheetName];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',
    });
    const { records, warnings } = mapRawRowsToEmployees(rawRows);

    return {
      records,
      sheetName: targetSheetName,
      warnings,
    };
  }

  throw new Error(
    `Unsupported file format for "${file.name}". Please upload an Excel workbook (.xlsx, .xls) with an Employee_Data sheet or a .csv file.`
  );
}
