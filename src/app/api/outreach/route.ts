export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerSession } from "@/lib/auth";
import { buildOutreachMessage, buildSimulatedReply } from "@/lib/engine/messages";
import { getDeterministicAvatar } from "@/lib/utils";
import { DEMO_CONVS } from "@/app/(app)/outreach/constants";

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { customerId, product, rationale, bulk } = await req.json() as {
    customerId?: string; product?: string; rationale?: string; bulk?: { customerId: string; product: string; rationale: string }[];
  };

  const targets = bulk ?? (customerId ? [{ customerId, product: product ?? "", rationale: rationale ?? "" }] : []);
  if (targets.length === 0) return NextResponse.json({ error: "No customers specified" }, { status: 400 });

  const results = await Promise.all(targets.map(async (t) => {
    let customer = await prisma.customer.findUnique({ where: { id: t.customerId } });
    if (!customer) {
      if (t.customerId.startsWith("demo-c")) {
        const demoConv = DEMO_CONVS.find((c) => c.customer?.id === t.customerId);
        if (demoConv) {
          const d = demoConv.customer;
          let upload = await prisma.datasetUpload.findFirst();
          if (!upload) {
            upload = await prisma.datasetUpload.create({
              data: {
                filename: "demo_data.xlsx",
                totalRows: 10,
                validRows: 10,
                status: "processed"
              }
            });
          }
          customer = await prisma.customer.create({
            data: {
              id: d.id,
              uploadId: upload.id,
              customerId: `CUST-${d.id.toUpperCase()}`,
              customerName: d.name,
              preferredChannel: d.channel,
              balance: 15000,
              annualSpend: 8000,
              customerValue: d.estimatedOpportunity * 1.5,
              tenureMonths: 24,
              productsHeld: JSON.stringify(["Checking Account", "Savings Account"]),
              intelligence: {
                create: {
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
                  churnRationale: "Demo customer initiated via workspace",
                }
              }
            }
          });
        } else {
          return null;
        }
      } else {
        return null;
      }
    }

    // Delete existing conversation for this customer so the live simulation/delay starts completely fresh
    const existing = await prisma.outreachConversation.findFirst({
      where: { customerId: t.customerId, status: { in: ["sent", "replied"] } },
    });
    if (existing) {
      await prisma.outreachConversation.delete({
        where: { id: existing.id },
      });
    }

    const nowTime = new Date();
    
    const message = buildOutreachMessage(
      customer.customerName,
      session.user?.name ?? "Your Advisor",
      t.product,
      t.rationale,
      customer.preferredChannel
    );

    const messagesToCreate: any[] = [{ sender: "agent", content: message, sentAt: nowTime }];

    const willReply = Math.random() < 0.5; // 50% chance customer replies

    let initialStatus = "sent";

    if (willReply) {
      const isFastReply = Math.random() < 0.5;
      const delaySeconds = isFastReply 
        ? Math.floor(Math.random() * 4) + 2   // fast: 2–5 seconds
        : Math.floor(Math.random() * 16) + 15; // slow: 15–30 seconds

        
      const replyContent = buildSimulatedReply(customer.customerName, t.product);
      messagesToCreate.push({
        sender: "customer",
        content: replyContent,
        sentAt: new Date(nowTime.getTime() + delaySeconds * 1000),
      });
      initialStatus = "replied"; // DB state is replied, but GET masks it
    }

    const conv = await prisma.outreachConversation.create({
      data: {
        customerId: t.customerId,
        offer: t.product,
        status: initialStatus,
        messages: {
          create: messagesToCreate,
        },
      },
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

  const conversations = await prisma.outreachConversation.findMany({
    // Remove strict status matching from DB query since we compute it dynamically
    include: {
      customer: { include: { intelligence: true } },
      messages: { orderBy: { sentAt: "asc" } },
    },
    orderBy: { updatedAt: "desc" },
  });

  const now = new Date();
  
  // Filter and mask future messages
  const processedConversations = conversations.map(c => {
    const visibleMessages = c.messages.filter(m => new Date(m.sentAt) <= now);
    const hasCustomerReply = visibleMessages.some(m => m.sender === "customer");
    const displayStatus = hasCustomerReply ? "replied" : "sent";

    return {
      id: c.id,
      status: c.status,
      offer: c.offer,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      customer: {
        id: c.customer.id,
        name: c.customer.customerName,
        channel: c.customer.preferredChannel,
        segment: c.customer.intelligence?.segment ?? "",
        valueTier: c.customer.intelligence?.valueTier ?? "",
        purchaseProbability: c.customer.intelligence?.purchaseProbability ?? 0,
        churnRisk: c.customer.intelligence?.churnRisk ?? 0,
        upsellProduct: c.customer.intelligence?.upsellProduct ?? null,
        crossSellProduct: c.customer.intelligence?.crossSellProduct ?? null,
        nextBestAction: c.customer.intelligence?.nextBestAction ?? "",
        estimatedOpportunity: c.customer.intelligence?.estimatedOpportunity ?? 0,
        profilePic: getDeterministicAvatar(c.customer.customerName),
      },
      messages: visibleMessages,
      lastMessage: visibleMessages[visibleMessages.length - 1] ?? null,
    };
  });

  // Filter based on search params
  let filtered = processedConversations.filter(c => 
    !q || c.customer.name.toLowerCase().includes(q) || c.offer.toLowerCase().includes(q)
  );

  if (statusParam) {
    filtered = filtered.filter(c => c.status === statusParam);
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
