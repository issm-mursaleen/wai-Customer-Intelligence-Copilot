import * as XLSX from "xlsx";
import { subDays, subMonths, subYears, format } from "date-fns";
import path from "path";

const PRODUCTS = [
  "Basic Current Account",
  "Premium Current Account",
  "Savings Account",
  "High-Yield Savings Account",
  "Standard Credit Card",
  "Platinum Credit Card",
  "Personal Loan",
  "Auto Loan",
  "Mortgage",
  "Home Insurance",
  "Travel Insurance",
  "Life Insurance",
  "Investment Account",
  "Retirement Plan",
  "Business Account",
];

const CHANNELS = ["Email", "SMS", "Phone", "App", "Branch"];
const FIRST_NAMES = ["James","Emma","Liam","Olivia","Noah","Ava","William","Sophia","Oliver","Isabella","Elijah","Mia","Lucas","Charlotte","Mason","Amelia","Ethan","Harper","Aiden","Evelyn","Sarah","Marcus","Jordan","Elena","David","Priya","Chen","Fatima","Carlos","Yuki"];
const LAST_NAMES = ["Smith","Johnson","Williams","Brown","Jones","Garcia","Miller","Davis","Wilson","Moore","Taylor","Anderson","Thomas","Jackson","White","Harris","Martin","Thompson","Young","Lee","Sterling","Vane","Rivera","Chen","Kim","Patel","Nguyen","Lopez","Martinez","Singh"];

function rng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

function pick<T>(arr: T[], r: () => number): T { return arr[Math.floor(r() * arr.length)]; }
function randInt(min: number, max: number, r: () => number) { return Math.floor(r() * (max - min + 1)) + min; }
function randFloat(min: number, max: number, r: () => number) { return +(r() * (max - min) + min).toFixed(2); }

interface Row {
  customer_id: string; customer_name: string; date_of_birth: string;
  products_held: string; relationship_start_date: string; balance: number;
  annual_spend: number; customer_value: number; last_activity_date: string;
  preferred_channel: string; transaction_frequency: number; complaint_count: number;
}

function makeCustomer(i: number, profile: string): Row {
  const r = rng(i * 997 + 42);
  const fn = pick(FIRST_NAMES, r);
  const ln = pick(LAST_NAMES, r);
  const id = `CUST-${String(i + 1000).padStart(5, "0")}`;
  const dob = format(subYears(new Date(), randInt(22, 70, r)), "yyyy-MM-dd");
  const channel = pick(CHANNELS, r);

  let balance = 0, spend = 0, value = 0, tenure = 0, lastActivity = 0, txFreq = 0, complaints = 0;
  let products: string[] = [];

  switch (profile) {
    case "high-value-active":
      balance = randFloat(50000, 250000, r); spend = randFloat(20000, 80000, r);
      products = [pick(["Premium Current Account","Investment Account","Mortgage"], r), "Standard Credit Card", "Home Insurance"];
      tenure = randInt(48, 120, r); lastActivity = randInt(0, 15, r); txFreq = randFloat(20, 50, r); complaints = randInt(0, 1, r);
      break;
    case "high-value-passive":
      balance = randFloat(40000, 180000, r); spend = randFloat(5000, 15000, r);
      products = ["Premium Current Account", "Savings Account"];
      tenure = randInt(36, 96, r); lastActivity = randInt(90, 300, r); txFreq = randFloat(1, 6, r); complaints = randInt(0, 2, r);
      break;
    case "new-customer":
      balance = randFloat(500, 8000, r); spend = randFloat(1000, 5000, r);
      products = ["Basic Current Account"];
      tenure = randInt(1, 5, r); lastActivity = randInt(0, 30, r); txFreq = randFloat(5, 20, r); complaints = 0;
      break;
    case "loyal":
      balance = randFloat(10000, 60000, r); spend = randFloat(8000, 25000, r);
      products = ["Basic Current Account", "Savings Account", "Standard Credit Card", pick(["Life Insurance","Travel Insurance"], r)];
      tenure = randInt(60, 180, r); lastActivity = randInt(0, 45, r); txFreq = randFloat(10, 30, r); complaints = randInt(0, 1, r);
      break;
    case "at-risk":
      balance = randFloat(1000, 20000, r); spend = randFloat(500, 3000, r);
      products = ["Basic Current Account"];
      tenure = randInt(12, 48, r); lastActivity = randInt(200, 500, r); txFreq = randFloat(0, 2, r); complaints = randInt(2, 5, r);
      break;
    case "low-engagement":
      balance = randFloat(2000, 30000, r); spend = randFloat(1000, 8000, r);
      products = ["Savings Account"];
      tenure = randInt(24, 72, r); lastActivity = randInt(120, 250, r); txFreq = randFloat(0.5, 3, r); complaints = randInt(0, 1, r);
      break;
    case "upsell-candidate":
      balance = randFloat(20000, 100000, r); spend = randFloat(12000, 40000, r);
      products = ["Savings Account", "Standard Credit Card"];
      tenure = randInt(30, 84, r); lastActivity = randInt(0, 30, r); txFreq = randFloat(15, 35, r); complaints = 0;
      break;
    case "cross-sell-candidate":
      balance = randFloat(15000, 70000, r); spend = randFloat(8000, 20000, r);
      products = ["Mortgage", "Premium Current Account"];
      tenure = randInt(24, 60, r); lastActivity = randInt(0, 60, r); txFreq = randFloat(8, 20, r); complaints = randInt(0, 1, r);
      break;
    default: // standard
      balance = randFloat(3000, 40000, r); spend = randFloat(2000, 12000, r);
      products = [pick(["Basic Current Account","Savings Account"], r)];
      tenure = randInt(6, 60, r); lastActivity = randInt(0, 120, r); txFreq = randFloat(3, 15, r); complaints = randInt(0, 2, r);
  }

  value = balance * 0.05 + spend * 0.2;
  const relStart = format(subMonths(new Date(), tenure), "yyyy-MM-dd");
  const lastAct = format(subDays(new Date(), lastActivity), "yyyy-MM-dd");

  return {
    customer_id: id,
    customer_name: `${fn} ${ln}`,
    date_of_birth: dob,
    products_held: products.join(", "),
    relationship_start_date: relStart,
    balance: Math.round(balance),
    annual_spend: Math.round(spend),
    customer_value: Math.round(value),
    last_activity_date: lastAct,
    preferred_channel: channel,
    transaction_frequency: Math.round(txFreq),
    complaint_count: complaints,
  };
}

// Profile distribution for ~150 customers
const profiles: [string, number][] = [
  ["high-value-active", 15],
  ["high-value-passive", 15],
  ["new-customer", 12],
  ["loyal", 20],
  ["at-risk", 15],
  ["low-engagement", 15],
  ["upsell-candidate", 20],
  ["cross-sell-candidate", 20],
  ["standard", 18],
];

const rows: Row[] = [];
let idx = 0;
for (const [profile, count] of profiles) {
  for (let j = 0; j < count; j++) {
    rows.push(makeCustomer(idx++, profile));
  }
}

// Add 5 malformed rows for validation demo
rows.push({ customer_id: "", customer_name: "Missing ID Row", date_of_birth: "1985-03-12", products_held: "Savings Account", relationship_start_date: "2020-01-01", balance: 5000, annual_spend: 2000, customer_value: 650, last_activity_date: "2026-01-15", preferred_channel: "Email", transaction_frequency: 8, complaint_count: 0 });
rows.push({ customer_id: "CUST-01001", customer_name: "", date_of_birth: "1990-07-22", products_held: "", relationship_start_date: "2021-06-01", balance: 3200, annual_spend: 1500, customer_value: 460, last_activity_date: "2025-12-01", preferred_channel: "SMS", transaction_frequency: 5, complaint_count: 1 });
rows.push({ customer_id: "CUST-01000", customer_name: "Duplicate Row", date_of_birth: "1978-11-30", products_held: "Basic Current Account", relationship_start_date: "2018-03-01", balance: 8000, annual_spend: 4000, customer_value: 1200, last_activity_date: "2026-03-01", preferred_channel: "Phone", transaction_frequency: 10, complaint_count: 0 });
rows.push({ customer_id: "CUST-01000", customer_name: "Duplicate Row Again", date_of_birth: "1978-11-30", products_held: "Basic Current Account", relationship_start_date: "2018-03-01", balance: 8000, annual_spend: 4000, customer_value: 1200, last_activity_date: "2026-03-01", preferred_channel: "Phone", transaction_frequency: 10, complaint_count: 0 });
rows.push({ customer_id: "CUST-01002", customer_name: "Missing Activity Date", date_of_birth: "1995-05-14", products_held: "Standard Credit Card", relationship_start_date: "2023-01-01", balance: 4500, annual_spend: 6000, customer_value: 1425, last_activity_date: "", preferred_channel: "App", transaction_frequency: 12, complaint_count: 0 });

const ws = XLSX.utils.json_to_sheet(rows);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, "Customers");

const outPath = path.join(process.cwd(), "public", "sample_customers.xlsx");
XLSX.writeFile(wb, outPath);
console.log(`Sample data written to ${outPath} (${rows.length} rows)`);
