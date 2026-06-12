import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerSession } from "@/lib/auth";
import { getDeterministicAvatar } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.toLowerCase() ?? "";
  const segment = searchParams.get("segment") ?? "";
  const tier = searchParams.get("tier") ?? "";
  const channel = searchParams.get("channel") ?? "";
  const minProb = parseFloat(searchParams.get("minProb") ?? "0");
  const maxChurn = parseFloat(searchParams.get("maxChurn") ?? "100");
  const sortBy = searchParams.get("sortBy") ?? "purchaseProbability";
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "24");

  const customers = await prisma.customer.findMany({
    include: { intelligence: true },
    orderBy: { customerName: "asc" },
  });

  let filtered = customers.filter((c) => {
    if (!c.intelligence) return false;
    const intel = c.intelligence;
    if (q && !c.customerName.toLowerCase().includes(q) && !c.customerId.toLowerCase().includes(q)) return false;
    if (segment && intel.segment !== segment) return false;
    if (tier && intel.valueTier !== tier) return false;
    if (channel && c.preferredChannel !== channel) return false;
    if (intel.purchaseProbability < minProb) return false;
    if (intel.churnRisk > maxChurn) return false;
    return true;
  });

  // Sort
  filtered.sort((a, b) => {
    const ai = a.intelligence!, bi = b.intelligence!;
    if (sortBy === "purchaseProbability") return bi.purchaseProbability - ai.purchaseProbability;
    if (sortBy === "churnRisk") return bi.churnRisk - ai.churnRisk;
    if (sortBy === "valueTier") {
      const order = { Platinum: 0, Gold: 1, Silver: 2, Bronze: 3 };
      return (order[ai.valueTier as keyof typeof order] ?? 4) - (order[bi.valueTier as keyof typeof order] ?? 4);
    }
    return a.customerName.localeCompare(b.customerName);
  });

  const total = filtered.length;
  const paginated = filtered.slice((page - 1) * limit, page * limit);

  const result = paginated.map((c) => ({
    id: c.id,
    customerId: c.customerId,
    customerName: c.customerName,
    preferredChannel: c.preferredChannel,
    productsHeld: JSON.parse(c.productsHeld || "[]") as string[],
    tenureMonths: c.tenureMonths,
    profilePic: getDeterministicAvatar(c.customerName),
    intelligence: c.intelligence
      ? {
          segment: c.intelligence.segment,
          valueTier: c.intelligence.valueTier,
          purchaseProbability: c.intelligence.purchaseProbability,
          churnRisk: c.intelligence.churnRisk,
          engagementScore: c.intelligence.engagementScore,
          upsellProduct: c.intelligence.upsellProduct,
          crossSellProduct: c.intelligence.crossSellProduct,
          nextBestAction: c.intelligence.nextBestAction,
          estimatedOpportunity: c.intelligence.estimatedOpportunity,
        }
      : null,
  }));

  // Distinct filter options for the UI
  const allIntel = customers.filter((c) => c.intelligence).map((c) => c.intelligence!);
  const segments = Array.from(new Set(allIntel.map((i) => i.segment))).sort();
  const tiers = ["Platinum", "Gold", "Silver", "Bronze"];
  const channels = Array.from(new Set(customers.map((c) => c.preferredChannel))).sort();

  return NextResponse.json({ customers: result, total, page, limit, segments, tiers, channels });
}
