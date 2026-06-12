import * as XLSX from "xlsx";
import { detectColumns, REQUIRED_FIELDS } from "./columnMap";
import { parseISO, isValid, differenceInMonths } from "date-fns";

export interface RawCustomer {
  customer_id: string;
  customer_name: string;
  date_of_birth?: Date;
  products_held: string[];
  relationship_start_date?: Date;
  tenure_months: number;
  balance: number;
  annual_spend: number;
  customer_value: number;
  last_activity_date?: Date;
  preferred_channel: string;
  transaction_frequency: number;
  complaint_count: number;
}

export interface ParseWarning {
  row: number;
  field: string;
  message: string;
}

export interface ParseResult {
  customers: RawCustomer[];
  warnings: ParseWarning[];
  errors: string[];
  columnMapping: Record<string, string>;
  totalRows: number;
  headers: string[];
}

function parseDate(val: unknown): Date | undefined {
  if (!val) return undefined;
  if (val instanceof Date) return isValid(val) ? val : undefined;
  if (typeof val === "number") {
    // Excel serial date
    const d = XLSX.SSF.parse_date_code(val);
    if (d) return new Date(d.y, d.m - 1, d.d);
  }
  if (typeof val === "string") {
    const d = parseISO(val);
    if (isValid(d)) return d;
    const d2 = new Date(val);
    if (isValid(d2)) return d2;
  }
  return undefined;
}

function parseNumber(val: unknown, fallback = 0): number {
  if (val === undefined || val === null || val === "") return fallback;
  const n = Number(val);
  return isNaN(n) ? fallback : n;
}

function parseProducts(val: unknown): string[] {
  if (!val) return [];
  const s = String(val).trim();
  if (!s) return [];
  // Try comma or semicolon separated
  return s.split(/[,;|]/).map((p) => p.trim()).filter(Boolean);
}

export function parseExcel(buffer: Buffer): ParseResult {
  const errors: string[] = [];
  const warnings: ParseWarning[] = [];

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: "buffer", cellDates: false });
  } catch {
    return { customers: [], warnings: [], errors: ["Could not read file. Ensure it is a valid .xlsx workbook."], columnMapping: {}, totalRows: 0, headers: [] };
  }

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    return { customers: [], warnings: [], errors: ["Workbook is empty — no sheets found."], columnMapping: {}, totalRows: 0, headers: [] };
  }

  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

  if (rows.length === 0) {
    return { customers: [], warnings: [], errors: ["Sheet is empty — no data rows found."], columnMapping: {}, totalRows: 0, headers: [] };
  }

  const headers = Object.keys(rows[0]);
  const columnMapping = detectColumns(headers);
  const reverseMap: Record<string, string> = {}; // canonical → original header
  for (const [orig, canonical] of Object.entries(columnMapping)) {
    reverseMap[canonical] = orig;
  }

  // Check required fields
  for (const req of REQUIRED_FIELDS) {
    if (!reverseMap[req]) {
      errors.push(`Required column "${req}" not found. Detected headers: ${headers.join(", ")}`);
    }
  }
  if (errors.length) return { customers: [], warnings, errors, columnMapping, totalRows: rows.length, headers };

  const customers: RawCustomer[] = [];
  const seenIds = new Set<string>();

  rows.forEach((row, idx) => {
    const rowNum = idx + 2; // 1-indexed + header row
    const get = (field: string) => row[reverseMap[field] ?? ""] ?? "";

    const customer_id = String(get("customer_id")).trim();
    const customer_name = String(get("customer_name")).trim();

    if (!customer_id) { warnings.push({ row: rowNum, field: "customer_id", message: "Missing customer ID — row skipped" }); return; }
    if (!customer_name) { warnings.push({ row: rowNum, field: "customer_name", message: "Missing customer name — row skipped" }); return; }
    if (seenIds.has(customer_id)) { warnings.push({ row: rowNum, field: "customer_id", message: `Duplicate customer ID "${customer_id}" — row skipped` }); return; }
    seenIds.add(customer_id);

    const date_of_birth = parseDate(get("date_of_birth"));
    const relationship_start_date = parseDate(get("relationship_start_date"));
    const last_activity_date = parseDate(get("last_activity_date"));

    // Derive tenure from start date if not explicit
    let tenure_months = parseNumber(get("relationship_tenure"), 0);
    if (!tenure_months && relationship_start_date) {
      tenure_months = Math.max(0, differenceInMonths(new Date(), relationship_start_date));
    }

    const balance = parseNumber(get("balance"), 0);
    const annual_spend = parseNumber(get("annual_spend"), 0);
    const raw_value = parseNumber(get("customer_value"), 0);
    const customer_value = raw_value || balance * 0.05 + annual_spend * 0.2; // fallback estimate

    const transaction_frequency = parseNumber(get("transaction_frequency"), 0);
    const complaint_count = Math.max(0, Math.round(parseNumber(get("complaint_count"), 0)));

    const preferred_channel = String(get("preferred_channel") || "Email").trim() || "Email";
    const products_held = parseProducts(get("products_held"));

    if (!last_activity_date) {
      warnings.push({ row: rowNum, field: "last_activity_date", message: "Missing last activity date — activity score will use neutral fallback" });
    }

    customers.push({
      customer_id,
      customer_name,
      date_of_birth,
      products_held,
      relationship_start_date,
      tenure_months,
      balance,
      annual_spend,
      customer_value,
      last_activity_date,
      preferred_channel,
      transaction_frequency,
      complaint_count,
    });
  });

  return { customers, warnings, errors, columnMapping, totalRows: rows.length, headers };
}
