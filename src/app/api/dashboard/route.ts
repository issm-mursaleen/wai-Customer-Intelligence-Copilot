import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerSession } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const upload = await prisma.datasetUpload.findFirst({ orderBy: { uploadedAt: "desc" } });
  if (!upload) return NextResponse.json({ hasData: false });

  const customers = await prisma.customer.findMany({ include: { intelligence: true } });
  const withIntel = customers.filter((c) => c.intelligence);
  const total = withIntel.length;
  if (total === 0) return NextResponse.json({ hasData: false });

  const intel = withIntel.map((c) => c.intelligence!);

  // Aggregate scores
  const avgPurchaseProb = intel.reduce((s, i) => s + i.purchaseProbability, 0) / total;
  const avgChurnRisk = intel.reduce((s, i) => s + i.churnRisk, 0) / total;
  const highChurnCount = intel.filter((i) => i.churnRisk >= 70).length;
  const totalOpportunity = intel.reduce((s, i) => s + i.estimatedOpportunity, 0);

  // Segment distribution
  const segmentMap: Record<string, number> = {};
  intel.forEach((i) => { segmentMap[i.segment] = (segmentMap[i.segment] ?? 0) + 1; });
  const segments = Object.entries(segmentMap).map(([name, count]) => ({ name, count, pct: Math.round(count / total * 100) }));
  segments.sort((a, b) => b.count - a.count);

  // Tier distribution
  const tierMap: Record<string, number> = {};
  intel.forEach((i) => { tierMap[i.valueTier] = (tierMap[i.valueTier] ?? 0) + 1; });
  const tierOrder = ["Platinum", "Gold", "Silver", "Bronze"];
  const tiers = tierOrder.map((t) => ({ name: t, count: tierMap[t] ?? 0, pct: Math.round((tierMap[t] ?? 0) / total * 100) }));

  // Top upsell products
  const upsellMap: Record<string, number> = {};
  intel.forEach((i) => { if (i.upsellProduct) upsellMap[i.upsellProduct] = (upsellMap[i.upsellProduct] ?? 0) + 1; });
  const topUpsell = Object.entries(upsellMap).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([product, count]) => ({ product, count }));

  // Top cross-sell products
  const crossMap: Record<string, number> = {};
  intel.forEach((i) => { if (i.crossSellProduct) crossMap[i.crossSellProduct] = (crossMap[i.crossSellProduct] ?? 0) + 1; });
  const topCross = Object.entries(crossMap).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([product, count]) => ({ product, count }));

  // Outreach stats
  const conversations = await prisma.outreachConversation.findMany();
  const outreachSent = conversations.length;
  const outreachReplied = conversations.filter((c) => c.status === "replied").length;

  // Score band distribution for histogram
  const bands = [
    { label: "0–20", min: 0, max: 20 },
    { label: "21–40", min: 21, max: 40 },
    { label: "41–60", min: 41, max: 60 },
    { label: "61–80", min: 61, max: 80 },
    { label: "81–100", min: 81, max: 100 },
  ];
  const purchaseBands = bands.map((b) => ({
    label: b.label,
    count: intel.filter((i) => i.purchaseProbability >= b.min && i.purchaseProbability <= b.max).length,
  }));
  const churnBands = bands.map((b) => ({
    label: b.label,
    count: intel.filter((i) => i.churnRisk >= b.min && i.churnRisk <= b.max).length,
  }));

  // Channel distribution
  const channelMap: Record<string, number> = {};
  withIntel.forEach((c) => { channelMap[c.preferredChannel] = (channelMap[c.preferredChannel] ?? 0) + 1; });
  const channels = Object.entries(channelMap).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);

  // Per-channel performance breakdown (for the table)
  const conversationsWithCustomer = await prisma.outreachConversation.findMany({ select: { customerId: true, status: true } });
  const channelStats = Object.keys(channelMap).map((ch) => {
    const chCustomers = withIntel.filter((c) => c.preferredChannel === ch);
    const chIntel = chCustomers.map((c) => c.intelligence!);
    const chIds = new Set(chCustomers.map((c) => c.id));
    const chConvos = conversationsWithCustomer.filter((cv) => chIds.has(cv.customerId));
    const chSent = chConvos.length;
    const chReplied = chConvos.filter((cv) => cv.status === "replied").length;
    const chHighChurn = chIntel.filter((i) => i.churnRisk >= 70).length;
    const chAvgPurchase = chIntel.length > 0 ? Math.round(chIntel.reduce((s, i) => s + i.purchaseProbability, 0) / chIntel.length) : 0;
    const chAvgChurn = chIntel.length > 0 ? Math.round(chIntel.reduce((s, i) => s + i.churnRisk, 0) / chIntel.length) : 0;
    const chOpportunity = chIntel.reduce((s, i) => s + i.estimatedOpportunity, 0);
    return {
      channel: ch,
      total: chCustomers.length,
      outreachSent: chSent,
      outreachReplied: chReplied,
      replyRate: chSent > 0 ? Math.round((chReplied / chSent) * 100) : 0,
      highChurn: chHighChurn,
      avgPurchaseProb: chAvgPurchase,
      avgChurnRisk: chAvgChurn,
      opportunity: Math.round(chOpportunity),
    };
  }).sort((a, b) => b.total - a.total);

  return NextResponse.json({
    hasData: true,
    uploadDate: upload.uploadedAt,
    totalCustomers: total,
    avgPurchaseProb: Math.round(avgPurchaseProb),
    avgChurnRisk: Math.round(avgChurnRisk),
    highChurnCount,
    totalOpportunity,
    segments,
    tiers,
    topUpsell,
    topCross,
    outreachSent,
    outreachReplied,
    purchaseBands,
    churnBands,
    channels,
    channelStats,
  });
}
