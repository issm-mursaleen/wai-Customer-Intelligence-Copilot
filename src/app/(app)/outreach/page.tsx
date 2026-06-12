"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import ConversationList from "./components/ConversationList";
import ChatWindow from "./components/ChatWindow";
import CustomerSidebar from "./components/CustomerSidebar";
import { DEMO_CONVS } from "./constants";
import { Conversation } from "./types";

function OutreachContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("conv");

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [activeTab, setActiveTab] = useState<"sent" | "draft">("sent");

  useEffect(() => {
    function loadConversations(isFirstLoad = false) {
      if (isFirstLoad) setLoading(true);
      fetch(`/api/outreach?t=${Date.now()}`)
        .then((r) => r.json())
        .then((d: { conversations: Conversation[] }) => {
          const real = d.conversations ?? [];
          // Combine database conversations with demo ones, filtering out demo ones if a real conversation exists for the same customer
          const combined = [
            ...real,
            ...DEMO_CONVS.filter((dc) => !real.some((rc) => rc.customer?.id === dc.customer?.id))
          ];
          // Sort by the max of updatedAt, createdAt, or latest message sentAt
          combined.sort((a, b) => {
            const getLatestTime = (conv: Conversation) => {
              let latest = 0;
              if (conv.updatedAt) latest = Math.max(latest, new Date(conv.updatedAt).getTime());
              if (conv.createdAt) latest = Math.max(latest, new Date(conv.createdAt).getTime());
              if (conv.messages && conv.messages.length > 0) {
                const lastMsg = conv.messages[conv.messages.length - 1];
                if (lastMsg && lastMsg.sentAt) {
                  latest = Math.max(latest, new Date(lastMsg.sentAt).getTime());
                }
              }
              return latest;
            };
            return getLatestTime(b) - getLatestTime(a);
          });
          setConversations(combined);
          if (isFirstLoad) setLoading(false);
        })
        .catch(() => {
          setConversations(DEMO_CONVS);
          if (isFirstLoad) setLoading(false);
        });
    }

    loadConversations(true);

    const interval = setInterval(() => {
      loadConversations(false);
    }, 4000); // Poll every 4 seconds

    return () => clearInterval(interval);
  }, []);

  const filtered = conversations.filter((c) => {
    const customerName = c.customer?.name || "";
    const offerName = c.offer || "";
    const queryMatch =
      !q ||
      customerName.toLowerCase().includes(q.toLowerCase()) ||
      offerName.toLowerCase().includes(q.toLowerCase());
    const tabMatch = activeTab === "sent" ? c.status !== "draft" : c.status === "draft";
    return queryMatch && tabMatch;
  });

  // Lock in the active conversation ID in the URL to prevent automatic jumping when other threads receive updates
  useEffect(() => {
    if (!selectedId && filtered.length > 0) {
      router.replace(`/outreach?conv=${filtered[0].id}`, { scroll: false });
    }
  }, [selectedId, filtered, router]);

  // Default to first conversation when none selected
  const active = conversations.find((c) => c.id === selectedId) ?? filtered[0] ?? null;

  function selectConv(id: string) {
    router.push(`/outreach?conv=${id}`, { scroll: false });
  }

  const repliedCount = conversations.filter((c) => c.status === "replied").length;
  const activeIsDemo = active?.id.startsWith("demo-") ?? false;

  return (
    <div className="flex h-[calc(100vh-6.5rem)] -mx-md md:-mx-lg -mb-md md:-mb-lg overflow-hidden rounded-xl border border-outline-variant/60 shadow-sm bg-white min-h-[500px]">
      {/* ── 1. Conversation List Panel ─────────────────────────────────── */}
      <ConversationList
        conversations={filtered}
        activeId={active?.id ?? null}
        onSelect={selectConv}
        loading={loading}
        q={q}
        onQChange={setQ}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        repliedCount={repliedCount}
      />

      {/* ── 2. Chat Window Panel ────────────────────────────────────────── */}
      <ChatWindow active={active} isDemo={activeIsDemo} />

      {/* ── 3. Customer Sidebar Panel ───────────────────────────────────── */}
      <CustomerSidebar active={active} />
    </div>
  );
}

export default function OutreachPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-xxl min-h-[400px]">
          <span className="material-symbols-outlined text-[48px] text-primary animate-spin">
            sync
          </span>
        </div>
      }
    >
      <OutreachContent />
    </Suspense>
  );
}
