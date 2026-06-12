"use client";

import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { Conversation } from "../types";
import { initials, avatarPalette } from "../helpers";

interface ConversationListProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  loading: boolean;
  q: string;
  onQChange: (val: string) => void;
  activeTab: "sent" | "draft";
  onTabChange: (tab: "sent" | "draft") => void;
  repliedCount: number;
}

export default function ConversationList({
  conversations,
  activeId,
  onSelect,
  loading,
  q,
  onQChange,
  activeTab,
  onTabChange,
  repliedCount,
}: ConversationListProps) {
  return (
    <div className="w-[310px] shrink-0 border-r border-outline-variant/60 flex flex-col bg-surface-container-low/10 h-full">
      {/* Header */}
      <div className="px-md pt-md pb-sm border-b border-outline-variant bg-white">
        <div className="flex items-center justify-between mb-md">
          <h2 className="text-title-md font-bold text-on-surface">Outreach Chat</h2>
          {repliedCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
              {repliedCount}
            </span>
          )}
        </div>

        {/* Sent / Draft tabs */}
        <div className="flex rounded-lg bg-surface-container-low p-0.5 mb-md">
          {(["sent", "draft"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => onTabChange(tab)}
              className={cn(
                "flex-1 py-1.5 text-label-sm font-bold rounded-md capitalize transition-all",
                activeTab === tab
                  ? "bg-white text-on-surface shadow-sm border-none"
                  : "text-on-surface-variant hover:text-on-surface"
              )}
            >
              {tab === "sent" ? "Sent" : "Draft"}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[15px]">
            search
          </span>
          <input
            value={q}
            onChange={(e) => onQChange(e.target.value)}
            placeholder="Search conversations…"
            className="w-full pl-8 pr-3 py-2 border border-outline-variant rounded-lg text-[12px] text-on-surface bg-white placeholder-on-surface-variant/50 focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary"
          />
        </div>
      </div>

      {/* Scrollable List container */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1 bg-surface-container-low/20">
        {loading && (
          <div className="flex items-center justify-center gap-2 p-lg text-on-surface-variant text-body-md">
            <span className="material-symbols-outlined text-[18px] animate-spin">
              sync
            </span>
            Loading…
          </div>
        )}

        {!loading && conversations.length === 0 && activeTab === "draft" && (
          <div className="flex flex-col items-center justify-center h-[200px] gap-md p-lg text-center">
            <span className="material-symbols-outlined text-[40px] text-on-surface-variant/40">
              drafts
            </span>
            <p className="text-body-md text-on-surface-variant">No drafts yet.</p>
          </div>
        )}

        {!loading && conversations.length === 0 && activeTab === "sent" && (
          <div className="flex flex-col items-center justify-center h-[200px] gap-md p-lg text-center">
            <span className="material-symbols-outlined text-[40px] text-on-surface-variant/40">
              chat_bubble_outline
            </span>
            <p className="text-body-md text-on-surface-variant">No conversations found.</p>
          </div>
        )}

        {conversations.map((c) => {
          const isSelected = activeId === c.id;
          const palette = avatarPalette(c.customer?.name || "");
          const isHighChurn = (c.customer?.churnRisk ?? 0) >= 65;
          const isPlatinum = c.customer?.valueTier === "Platinum";
          const isInactive = c.status === "sent"; // no reply = not active

          return (
            <button
              key={c.id}
              onClick={() => onSelect(c.id)}
              className={cn(
                "w-full text-left p-3 rounded-xl transition-all duration-250 border flex flex-col gap-2 relative",
                isSelected
                  ? "bg-primary/5 border-primary/30 shadow-sm"
                  : isInactive
                  ? "bg-slate-50/80 border-transparent hover:bg-slate-100/80 hover:border-slate-200/40"
                  : "bg-white border-transparent hover:bg-surface-container-low/80 hover:border-outline-variant/30"
              )}
            >
              <div className="flex items-start gap-2.5 w-full">
                {/* Avatar */}
                <div className="relative shrink-0 mt-0.5">
                  {c.customer?.profilePic ? (
                    <img
                      src={c.customer.profilePic}
                      alt={c.customer?.name || "Customer"}
                      className="w-9 h-9 rounded-full object-cover shadow-sm border border-outline-variant/30"
                    />
                  ) : (
                    <div
                      className={cn(
                        "w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-bold shadow-sm",
                        palette.bg,
                        palette.text
                      )}
                    >
                      {initials(c.customer?.name || "").toUpperCase()}
                    </div>
                  )}
                  {/* Active / Inactive dot on avatar */}
                  <span
                    className={cn(
                      "absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white",
                      isInactive ? "bg-slate-400" : "bg-emerald-500"
                    )}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <p className="text-[13px] font-bold text-on-surface truncate pr-1">
                      {c.customer?.name || "Unknown"}
                    </p>
                    <p className="text-[10px] text-on-surface-variant/60 shrink-0">
                      {(() => {
                        const time = c.lastMessage?.sentAt || c.updatedAt || c.createdAt;
                        if (!time || isNaN(new Date(time).getTime())) return "";
                        const d = new Date(time);
                        const now = new Date();
                        if (d.toDateString() === now.toDateString()) {
                          return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
                        }
                        const yesterday = new Date();
                        yesterday.setDate(now.getDate() - 1);
                        if (d.toDateString() === yesterday.toDateString()) {
                          return "Yesterday";
                        }
                        return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
                      })()}
                    </p>
                  </div>

                  <p className={cn(
                    "text-[11px] font-semibold truncate leading-tight mb-1.5",
                    isInactive ? "text-slate-400" : "text-primary"
                  )}>
                    {c.lastMessage?.sender === "customer"
                      ? `${(c.customer?.name || "Customer").split(" ")[0]}: `
                      : c.status === "draft"
                      ? "Draft: "
                      : "wAI Copilot: "}
                    {(c.lastMessage?.content ?? "").replace(/["\n]/g, " ").slice(0, 35)}…
                  </p>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {isInactive && (
                      <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200 uppercase tracking-wider flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 inline-block" />
                        No Response
                      </span>
                    )}
                    {!isInactive && isHighChurn && (
                      <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-error/10 text-error border border-error/20 uppercase tracking-wider">
                        High Churn Risk
                      </span>
                    )}
                    {!isInactive && isPlatinum && (
                      <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed border border-tertiary/20 uppercase tracking-wider">
                        Enterprise Tier
                      </span>
                    )}
                    {!isInactive && !isHighChurn && !isPlatinum && (
                      <span className="text-[8px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider bg-green-100 text-green-800 border-green-200/60">
                        Replied
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
