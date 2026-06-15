export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { buildOutreachMessage, buildSimulatedReply } from "@/lib/engine/messages";
import { getDeterministicAvatar } from "@/lib/utils";
import { DEMO_CONVS } from "@/app/(app)/outreach/constants";
import {
  getCustomerById,
  getConversations,
  addConversation,
  deleteConversation,
  getConversationByCustomer,
  type CustomerRecord,
} from "@/lib/store";

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { customerId, product, rationale, bulk } = await req.json() as {
    customerId?: string; product?: string; rationale?: string; bulk?: { customerId: string; product: string; rationale: string }[];
  };

  const targets = bulk ?? (customerId ? [{ customerId, product: product ?? "", rationale: rationale ?? "" }] : []);
  if (targets.length === 0) return NextResponse.json({ error: "No customers specified" }, { status: 400 });

  const results = await Promise.all(targets.map(async (t) => {
    let customer = getCustomerById(t.customerId) as CustomerRecord | null;

    if (!customer) {
      if (t.customerId.startsWith("demo-c")) {
        const demoConv = DEMO_CONVS.find((c) => c.customer?.id === t.customerId);
        if (!demoConv) return null;
        const d = demoConv.customer;
        customer = {
          id: d.id,
          uploadId: "demo",
          customerId: `CUST-${d.id.toUpperCase()}`,
          customerName: d.name,
          dateOfBirth: null,
          productsHeld: JSON.stringify(["Checking Account", "Savings Account"]),
          relationshipStart: null,
          tenureMonths: 24,
          balance: 15000,
          annualSpend: 8000,
          customerValue: d.estimatedOpportunity * 1.5,
          lastActivityDate: null,
          preferredChannel: d.channel,
          transactionFreq: 10,
          complaintCount: 0,
          createdAt: new Date(),
          intelligence: {
            id: `intel-${d.id}`,
            customerId: d.id,
            valueScore: 80,
            engagementScore: 85,
            activityScore: 90,
            purchaseProbability: d.purchaseProbability,
            churnRisk: d.churnRisk,
            segment: d.segment,
            valueTier: d.valueTier,
            upsellProduct: d.upsellProduct,
            crossSellProduct: d.crossSellProduct,
            nextBestAction: d.nextBestAction,
            estimatedOpportunity: d.estimatedOpportunity,
            upsellRationale: null,
            crossSellRationale: null,
            churnRationale: "Demo customer",
            calculatedAt: new Date(),
          },
        };
      } else {
        return null;
      }
    }

    const existing = getConversationByCustomer(t.customerId);
    if (existing) deleteConversation(existing.id);

    const nowTime = new Date();
    const message = buildOutreachMessage(
      customer.customerName,
      session.user?.name ?? "Your Advisor",
      t.product,
      t.rationale,
      customer.preferredChannel
    );

    const messagesToCreate: Array<{ sender: string; content: string; sentAt: Date }> = [
      { sender: "agent", content: message, sentAt: nowTime },
    ];

    const willReply = Math.random() < 0.5;
    let initialStatus = "sent";

    if (willReply) {
      const isFastReply = Math.random() < 0.5;
      const delaySeconds = isFastReply
        ? Math.floor(Math.random() * 4) + 2
        : Math.floor(Math.random() * 16) + 15;

      const replyContent = buildSimulatedReply(customer.customerName, t.product);
      messagesToCreate.push({
        sender: "customer",
        content: replyContent,
        sentAt: new Date(nowTime.getTime() + delaySeconds * 1000),
      });
      initialStatus = "replied";
    }

    const conv = addConversation({
      customerId: t.customerId,
      offer: t.product,
      status: initialStatus,
      messages: messagesToCreate,
    });

    return { conversationId: conv.id, duplicate: false };
  }));

  return NextResponse.json({ ok: true, results: results.filter(Boolean) });
}

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const statusParam = searchParams.get("status") ?? "";
  const q = searchParams.get("q")?.toLowerCase() ?? "";

  const conversations = getConversations();
  const now = new Date();

  const processed = conversations.map((c) => {
    const customer = getCustomerById(c.customerId);

    let customerData: {
      id: string; name: string; channel: string; segment: string; valueTier: string;
      purchaseProbability: number; churnRisk: number; upsellProduct: string | null;
      crossSellProduct: string | null; nextBestAction: string; estimatedOpportunity: number;
      profilePic: string;
    } | null = null;

    if (customer) {
      customerData = {
        id: customer.id,
        name: customer.customerName,
        channel: customer.preferredChannel,
        segment: customer.intelligence?.segment ?? "",
        valueTier: customer.intelligence?.valueTier ?? "",
        purchaseProbability: customer.intelligence?.purchaseProbability ?? 0,
        churnRisk: customer.intelligence?.churnRisk ?? 0,
        upsellProduct: customer.intelligence?.upsellProduct ?? null,
        crossSellProduct: customer.intelligence?.crossSellProduct ?? null,
        nextBestAction: customer.intelligence?.nextBestAction ?? "",
        estimatedOpportunity: customer.intelligence?.estimatedOpportunity ?? 0,
        profilePic: getDeterministicAvatar(customer.customerName),
      };
    } else {
      const demoConv = DEMO_CONVS.find((dc) => dc.customer?.id === c.customerId);
      if (demoConv) {
        const d = demoConv.customer;
        customerData = {
          id: d.id,
          name: d.name,
          channel: d.channel,
          segment: d.segment,
          valueTier: d.valueTier,
          purchaseProbability: d.purchaseProbability,
          churnRisk: d.churnRisk,
          upsellProduct: d.upsellProduct,
          crossSellProduct: d.crossSellProduct,
          nextBestAction: d.nextBestAction,
          estimatedOpportunity: d.estimatedOpportunity,
          profilePic: getDeterministicAvatar(d.name),
        };
      }
    }

    if (!customerData) return null;

    const visibleMessages = c.messages.filter((m) => new Date(m.sentAt) <= now);
    const hasCustomerReply = visibleMessages.some((m) => m.sender === "customer");
    const displayStatus = hasCustomerReply ? "replied" : "sent";

    return {
      id: c.id,
      status: displayStatus,
      offer: c.offer,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      customer: customerData,
      messages: visibleMessages,
      lastMessage: visibleMessages[visibleMessages.length - 1] ?? null,
    };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  let filtered = processed.filter((c) =>
    !q || c.customer.name.toLowerCase().includes(q) || c.offer.toLowerCase().includes(q)
  );

  if (statusParam) {
    filtered = filtered.filter((c) => c.status === statusParam);
  }

  return NextResponse.json(
    { conversations: filtered },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      },
    }
  );
}
