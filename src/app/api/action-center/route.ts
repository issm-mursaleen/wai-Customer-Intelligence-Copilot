import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const minProb = parseFloat(searchParams.get("minProb") ?? "60");
  const maxChurn = parseFloat(searchParams.get("maxChurn") ?? "100");
  const segment = searchParams.get("segment") ?? "";
  const product = searchParams.get("product") ?? "";

  const customers = await prisma.customer.findMany({
    include: { intelligence: true, conversations: { where: { status: { in: ["sent", "replied"] } } } },
  });

  const filtered = customers.filter((c) => {
    if (!c.intelligence) return false;
    const i = c.intelligence;
    if (i.purchaseProbability < minProb) return false;
    if (i.churnRisk > maxChurn) return false;
    if (segment && i.segment !== segment) return false;
    const rec = i.upsellProduct ?? i.crossSellProduct ?? "";
    if (product && rec !== product) return false;
    return true;
  });

  const result = filtered.map((c) => ({
    id: c.id,
    customerId: c.customerId,
    customerName: c.customerName,
    preferredChannel: c.preferredChannel,
    productsHeld: JSON.parse(c.productsHeld || "[]") as string[],
    alreadyContacted: c.conversations.length > 0,
    intelligence: {
      segment: c.intelligence!.segment,
      valueTier: c.intelligence!.valueTier,
      purchaseProbability: c.intelligence!.purchaseProbability,
      churnRisk: c.intelligence!.churnRisk,
      upsellProduct: c.intelligence!.upsellProduct,
      crossSellProduct: c.intelligence!.crossSellProduct,
      upsellRationale: c.intelligence!.upsellRationale,
      crossSellRationale: c.intelligence!.crossSellRationale,
      estimatedOpportunity: c.intelligence!.estimatedOpportunity,
      nextBestAction: c.intelligence!.nextBestAction,
    },
  }));

  result.sort((a, b) => b.intelligence.purchaseProbability - a.intelligence.purchaseProbability);

  // Unique products for filter UI
  const allCustomers = await prisma.intelligenceResult.findMany({ select: { upsellProduct: true, crossSellProduct: true, segment: true } });
  const productSet = new Set<string>();
  const segmentSet = new Set<string>();
  allCustomers.forEach((i) => {
    if (i.upsellProduct) productSet.add(i.upsellProduct);
    if (i.crossSellProduct) productSet.add(i.crossSellProduct);
    if (i.segment) segmentSet.add(i.segment);
  });

  return NextResponse.json({
    customers: result,
    total: result.length,
    filterOptions: {
      products: Array.from(productSet).sort(),
      segments: Array.from(segmentSet).sort(),
    },
  });
}
