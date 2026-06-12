import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerSession } from "@/lib/auth";
import { getDeterministicAvatar } from "@/lib/utils";
import { DEMO_CONVS } from "@/app/(app)/outreach/constants";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Handle demo customers
  if (params.id.startsWith("demo-c")) {
    const demoConv = DEMO_CONVS.find((c) => c.customer?.id === params.id);
    if (!demoConv) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }
    const d = demoConv.customer;

    const hashString = (str: string) => {
      let h = 0;
      for (let i = 0; i < str.length; i++) {
        h = (h * 31 + str.charCodeAt(i)) & 0xffff;
      }
      return h;
    };
    const seed = hashString(d.name);

    // Calculate mock age/dateOfBirth
    const ageYears = 25 + (seed % 40); // 25 to 65
    const birthYear = 2026 - ageYears;
    const birthMonth = 1 + (seed % 12);
    const birthDay = 1 + (seed % 28);
    const dateOfBirth = `${birthYear}-${String(birthMonth).padStart(2, "0")}-${String(birthDay).padStart(2, "0")}T00:00:00.000Z`;

    const tenureMonths = 6 + (seed % 120); // 6 to 126 months
    const balance = 1250 + (seed * 17) % 85000; // $1,250 to $86,250
    const annualSpend = 500 + (seed * 7) % 25000;

    const products = ["Checking Account"];
    if (d.valueTier === "Platinum" || d.valueTier === "Gold") {
      products.push("Savings Account");
    }
    if (seed % 2 === 0) products.push("Credit Card");
    if (seed % 3 === 0) products.push("Investment Account");

    const upsellRationale = d.upsellProduct
      ? `Customer's high activity segment (${d.segment}) and financial profile align with requirements for ${d.upsellProduct}. Recommended to initiate outreach via preferred channel: ${d.channel}.`
      : null;
    const crossSellRationale = d.crossSellProduct
      ? `Based on existing holdings and segment behavior, ${d.crossSellProduct} presents a cross-sell opportunity to deepen customer relationship.`
      : null;
    const churnRationale = d.churnRisk >= 70
      ? `High risk detected. Inactivity signals combined with a churn index of ${d.churnRisk}% require immediate proactive engagement.`
      : `Stable relationship health with a low churn risk of ${d.churnRisk}%. Keep monitoring regular channel interactions.`;

    return NextResponse.json({
      id: d.id,
      uploadId: "demo-upload",
      customerId: `CUST-${d.id.toUpperCase()}`,
      customerName: d.name,
      dateOfBirth,
      preferredChannel: d.channel,
      balance,
      annualSpend,
      customerValue: d.estimatedOpportunity * 1.5,
      relationshipStart: new Date(Date.now() - tenureMonths * 30 * 24 * 3600 * 1000).toISOString(),
      tenureMonths,
      productsHeld: products,
      lastActivityDate: new Date(Date.now() - (seed % 15) * 24 * 3600 * 1000).toISOString(),
      transactionFreq: 5 + (seed % 40),
      complaintCount: seed % 7 === 0 ? 1 : 0,
      createdAt: new Date(Date.now() - tenureMonths * 30 * 24 * 3600 * 1000).toISOString(),
      profilePic: d.profilePic || getDeterministicAvatar(d.name),
      intelligence: {
        id: `intel-${d.id}`,
        customerId: d.id,
        valueScore: 40 + (seed % 55),
        engagementScore: 40 + ((seed * 3) % 55),
        activityScore: 40 + ((seed * 7) % 55),
        purchaseProbability: d.purchaseProbability,
        churnRisk: d.churnRisk,
        segment: d.segment,
        valueTier: d.valueTier,
        upsellProduct: d.upsellProduct,
        crossSellProduct: d.crossSellProduct,
        nextBestAction: d.nextBestAction,
        estimatedOpportunity: d.estimatedOpportunity,
        upsellRationale,
        crossSellRationale,
        churnRationale,
        calculatedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
      },
    });
  }

  const customer = await prisma.customer.findUnique({
    where: { id: params.id },
    include: { intelligence: true, conversations: { include: { messages: true }, orderBy: { createdAt: "desc" } } },
  });

  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  return NextResponse.json({
    ...customer,
    productsHeld: JSON.parse(customer.productsHeld || "[]"),
    profilePic: getDeterministicAvatar(customer.customerName),
  });
}
