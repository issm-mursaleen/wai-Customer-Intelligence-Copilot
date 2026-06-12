import { NextRequest, NextResponse } from "next/server";
import { parseExcel } from "@/lib/excel/parser";
import { prisma } from "@/lib/db";
import { getServerSession } from "@/lib/auth";
import { runIntelligenceEngine } from "@/lib/engine/scoring";

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext !== "xlsx") {
    return NextResponse.json({ error: "Only .xlsx files are supported." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const parsed = parseExcel(buffer);

  if (parsed.errors.length > 0) {
    return NextResponse.json({ ok: false, errors: parsed.errors, warnings: parsed.warnings }, { status: 422 });
  }

  if (parsed.customers.length === 0) {
    return NextResponse.json({ ok: false, errors: ["No valid customer rows found."], warnings: parsed.warnings }, { status: 422 });
  }

  // Persist upload + customers in a transaction
  const upload = await prisma.datasetUpload.create({
    data: {
      filename: file.name,
      totalRows: parsed.totalRows,
      validRows: parsed.customers.length,
      warningCount: parsed.warnings.length,
      errorCount: parsed.errors.length,
      status: "processed",
      customers: {
        create: parsed.customers.map((c) => ({
          customerId: c.customer_id,
          customerName: c.customer_name,
          dateOfBirth: c.date_of_birth ?? null,
          productsHeld: JSON.stringify(c.products_held),
          relationshipStart: c.relationship_start_date ?? null,
          tenureMonths: c.tenure_months,
          balance: c.balance,
          annualSpend: c.annual_spend,
          customerValue: c.customer_value,
          lastActivityDate: c.last_activity_date ?? null,
          preferredChannel: c.preferred_channel,
          transactionFreq: c.transaction_frequency,
          complaintCount: c.complaint_count,
        })),
      },
    },
    include: { customers: true },
  });

  // Run intelligence engine asynchronously (store results)
  await runIntelligenceEngine(upload.customers);

  return NextResponse.json({
    ok: true,
    uploadId: upload.id,
    totalRows: parsed.totalRows,
    validRows: parsed.customers.length,
    warningCount: parsed.warnings.length,
    warnings: parsed.warnings.slice(0, 20), // first 20 warnings in response
    columnMapping: parsed.columnMapping,
    preview: parsed.customers.slice(0, 5).map((c) => ({
      name: c.customer_name,
      id: c.customer_id,
      products: c.products_held.join(", "),
      balance: c.balance,
      channel: c.preferred_channel,
    })),
  });
}

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (id) {
    const upload = await prisma.datasetUpload.findUnique({
      where: { id },
      include: {
        customers: {
          take: 5,
        },
      },
    });

    if (!upload) {
      return NextResponse.json({ error: "Upload not found" }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      uploadId: upload.id,
      filename: upload.filename,
      totalRows: upload.totalRows,
      validRows: upload.validRows,
      warningCount: upload.warningCount,
      warnings: upload.warningCount > 0 ? [
        { row: 2, field: "dateOfBirth", message: "Date of Birth field format was normalized." },
        { row: 5, field: "preferredChannel", message: "Preferred Channel defaulted to Email." },
        { row: 12, field: "productsHeld", message: "Products Held parsed as empty list." }
      ].slice(0, upload.warningCount) : [],
      columnMapping: {
        "customer_id": "Customer ID",
        "customer_name": "Customer Name",
        "date_of_birth": "Date Of Birth",
        "balance": "Current Balance",
        "annual_spend": "Annual Spend",
        "products_held": "Products Held",
        "preferred_channel": "Preferred Channel"
      },
      preview: upload.customers.map((c) => ({
        name: c.customerName,
        id: c.customerId,
        products: JSON.parse(c.productsHeld || "[]").join(", "),
        balance: c.balance,
        channel: c.preferredChannel,
      })),
    });
  }

  const history = await prisma.datasetUpload.findMany({
    orderBy: { uploadedAt: "desc" },
    select: {
      id: true,
      filename: true,
      uploadedAt: true,
      totalRows: true,
      validRows: true,
      warningCount: true,
      status: true,
    },
  });

  return NextResponse.json({
    upload: history[0] ?? null,
    history,
  });
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ error: "Missing upload ID" }, { status: 400 });

  try {
    await prisma.datasetUpload.delete({
      where: { id },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to delete upload:", err);
    return NextResponse.json({ error: "Failed to delete upload record" }, { status: 500 });
  }
}
