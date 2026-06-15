import { NextResponse } from "next/server";
import * as XLSX from "xlsx";

const SAMPLE_ROWS = [
  {
    customer_id: "CUST-001",
    customer_name: "Sarah Mitchell",
    date_of_birth: "1985-03-22",
    products_held: "Checking Account, Savings Account, Credit Card",
    relationship_start_date: "2018-06-01",
    tenure: 84,
    balance: 42500,
    annual_spend: 18200,
    customer_value: 62000,
    last_activity_date: "2026-05-20",
    preferred_channel: "Email",
    transaction_frequency: 28,
    complaint_count: 0,
  },
  {
    customer_id: "CUST-002",
    customer_name: "James Thornton",
    date_of_birth: "1979-11-08",
    products_held: "Premium Current Account, Investment Account, Mortgage",
    relationship_start_date: "2015-02-14",
    tenure: 136,
    balance: 185000,
    annual_spend: 54000,
    customer_value: 220000,
    last_activity_date: "2026-06-10",
    preferred_channel: "Phone",
    transaction_frequency: 45,
    complaint_count: 0,
  },
  {
    customer_id: "CUST-003",
    customer_name: "Amara Osei",
    date_of_birth: "1992-07-14",
    products_held: "Basic Current Account",
    relationship_start_date: "2023-09-01",
    tenure: 21,
    balance: 3200,
    annual_spend: 4100,
    customer_value: 8500,
    last_activity_date: "2026-04-15",
    preferred_channel: "WhatsApp",
    transaction_frequency: 8,
    complaint_count: 1,
  },
  {
    customer_id: "CUST-004",
    customer_name: "Priya Nair",
    date_of_birth: "1988-01-30",
    products_held: "Savings Account, Standard Credit Card, Travel Insurance",
    relationship_start_date: "2019-11-20",
    tenure: 79,
    balance: 28900,
    annual_spend: 22400,
    customer_value: 74000,
    last_activity_date: "2026-06-01",
    preferred_channel: "Email",
    transaction_frequency: 19,
    complaint_count: 0,
  },
  {
    customer_id: "CUST-005",
    customer_name: "David Kowalski",
    date_of_birth: "1970-09-17",
    products_held: "Premium Current Account, Retirement Plan, Life Insurance, Investment Account",
    relationship_start_date: "2008-04-05",
    tenure: 218,
    balance: 310000,
    annual_spend: 89000,
    customer_value: 480000,
    last_activity_date: "2026-06-12",
    preferred_channel: "In-Branch",
    transaction_frequency: 62,
    complaint_count: 0,
  },
];

export async function GET() {
  const ws = XLSX.utils.json_to_sheet(SAMPLE_ROWS, {
    header: [
      "customer_id",
      "customer_name",
      "date_of_birth",
      "products_held",
      "relationship_start_date",
      "tenure",
      "balance",
      "annual_spend",
      "customer_value",
      "last_activity_date",
      "preferred_channel",
      "transaction_frequency",
      "complaint_count",
    ],
  });

  // Set column widths for readability
  ws["!cols"] = [
    { wch: 12 }, { wch: 20 }, { wch: 14 }, { wch: 50 }, { wch: 22 },
    { wch: 10 }, { wch: 12 }, { wch: 14 }, { wch: 16 }, { wch: 20 },
    { wch: 18 }, { wch: 22 }, { wch: 16 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Customers");

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="sample_customers.xlsx"',
    },
  });
}
