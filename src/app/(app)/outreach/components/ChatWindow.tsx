"use client";

import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Conversation, Message } from "../types";
import { initials } from "../helpers";
import { useRef, useEffect } from "react";
import Link from "next/link";

interface ChatWindowProps {
  active: Conversation | null;
  isDemo: boolean;
}

function Avatar({
  name,
  profilePic,
  size = "md",
}: {
  name: string;
  profilePic?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const sizeClass = {
    sm: "w-8 h-8 text-[11px]",
    md: "w-10 h-10 text-[13px]",
    lg: "w-14 h-14 text-[18px]",
    xl: "w-20 h-20 text-[26px]",
  }[size];

  if (profilePic) {
    return (
      <img
        src={profilePic}
        alt={name}
        className={cn(
          "rounded-full object-cover shrink-0 shadow-sm border border-outline-variant/30",
          sizeClass
        )}
      />
    );
  }

  // Hash-based deterministic colors for avatar backgrounds
  const AVATAR_BGS = [
    "bg-[#004ac6] text-white",
    "bg-[#5730d6] text-white",
    "bg-[#0891b2] text-white",
    "bg-[#059669] text-white",
    "bg-[#d97706] text-white",
    "bg-[#dc2626] text-white",
    "bg-[#7c3aed] text-white",
    "bg-[#be185d] text-white",
  ];

  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) & 0xffff;
  }
  const bgClass = AVATAR_BGS[h % AVATAR_BGS.length];

  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center font-bold shrink-0 select-none shadow-sm",
        bgClass,
        sizeClass
      )}
    >
      {initials(name).toUpperCase()}
    </div>
  );
}

export default function ChatWindow({ active, isDemo }: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [active]);

  if (!active) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-lg text-center bg-[#f8f9fc]">
        <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-sm">
          <span className="material-symbols-outlined text-[36px] text-primary">chat</span>
        </div>
        <div>
          <h3 className="text-title-md font-bold text-on-surface">Select a conversation</h3>
          <p className="text-body-md text-on-surface-variant mt-1 max-w-[220px] mx-auto">
            Pick a thread from the left panel to review the message history.
          </p>
        </div>
      </div>
    );
  }

  // Check if content looks like a draft quote
  const isDraftStyle = (m: Message) => {
    const trimmed = (m.content || "").trim();
    return trimmed.startsWith('"') && trimmed.endsWith('"');
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8f9fc] h-full">
      {/* Chat Header */}
      <div className="px-lg py-3 border-b border-outline-variant bg-white flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <Avatar name={active.customer?.name || "Unknown"} profilePic={active.customer?.profilePic} size="md" />
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[14px] font-bold text-on-surface">{active.customer?.name || "Unknown"}</p>
              <span className="text-[10px] text-on-surface-variant font-semibold bg-surface-container-low px-1.5 py-0.5 rounded">
                {active.customer?.channel || "Email"}
              </span>
              <button className="material-symbols-outlined text-[15px] text-on-surface-variant/70 hover:text-primary transition-colors ml-1">
                phone
              </button>
              <button className="material-symbols-outlined text-[15px] text-on-surface-variant/70 hover:text-primary transition-colors">
                videocam
              </button>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className={cn(
                "w-2 h-2 rounded-full shrink-0",
                active.status === "replied" ? "bg-emerald-500" : "bg-slate-400"
              )} />
              <p className="text-[11px] text-on-surface-variant font-semibold">
                {active.status === "replied" ? "Active Now" : "Not Active"}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-md">
          <span
            className={cn(
              "text-[9px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider",
              active.status === "sent"
                ? "bg-blue-100 text-blue-800 border-blue-200/60"
                : active.status === "replied"
                ? "bg-green-100 text-green-800 border-green-200/60"
                : "bg-surface-container text-on-surface-variant border-outline-variant"
            )}
          >
            {active.status}
          </span>
          {active.customer?.id && (
            <Link
              href={`/customers/${active.customer.id}`}
              className="text-primary hover:text-primary-container text-[12px] font-bold flex items-center gap-1 transition-colors"
            >
              Profile <span className="material-symbols-outlined text-[14px]">open_in_new</span>
            </Link>
          )}
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-lg py-md space-y-md custom-scrollbar">
        {/* Date divider */}
        <div className="flex items-center gap-3 my-md">
          <div className="flex-1 h-px bg-outline-variant/40" />
          <span className="text-[10px] text-on-surface-variant font-bold px-2">
            {(() => {
              const d = active.messages[0]?.sentAt ?? active.createdAt;
              return d && !isNaN(new Date(d).getTime())
                ? format(new Date(d), "EEEE, MMM d")
                : "";
            })()}
          </span>
          <div className="flex-1 h-px bg-outline-variant/40" />
        </div>

        {/* Message bubbles */}
        {active.messages.map((m, idx) => {
          const isAgent = m.sender === "agent";
          const isLast = idx === active.messages.length - 1;
          const isDraft = isAgent && (isDraftStyle(m) || active.status === "draft");

          if (isDraft) {
            return (
              <div key={m.id} className="flex gap-3 justify-start max-w-[85%]">
                {/* AI / Copilot icon avatar */}
                <div className="w-8 h-8 rounded-lg bg-tertiary-container flex shrink-0 items-center justify-center text-on-tertiary-container text-[10px] font-bold shadow-sm">
                  AI
                </div>
                <div className="space-y-1.5 flex-1">
                  {/* Purple AI Suggestion card */}
                  <div className="ai-insight-border p-4 rounded-2xl rounded-tl-none shadow-sm">
                    <p className="text-body-md text-on-surface leading-relaxed italic whitespace-pre-line">
                      {m.content}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => alert("Simulated outreach sent successfully!")}
                        className="text-label-sm font-bold px-3 py-1.5 bg-tertiary text-white hover:bg-tertiary/90 transition-colors rounded-lg flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[13px]">check_circle</span>
                        Approve & Send
                      </button>
                      <button
                        onClick={() => alert("Draft editing is disabled in demo mode.")}
                        className="text-label-sm font-bold px-3 py-1.5 border border-outline-variant text-on-surface hover:bg-surface-container transition-colors bg-white rounded-lg flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[13px]">edit</span>
                        Edit Draft
                      </button>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-tertiary ml-1 uppercase tracking-wide">
                    Copilot Suggestion · {m.sentAt && !isNaN(new Date(m.sentAt).getTime()) ? format(new Date(m.sentAt), "h:mm aa") : ""}
                  </span>
                </div>
              </div>
            );
          }

          return (
            <div key={m.id} className={cn("flex gap-2.5", isAgent ? "justify-end" : "justify-start")}>
              {!isAgent && <Avatar name={active.customer?.name || "Unknown"} profilePic={active.customer?.profilePic} size="sm" />}

              <div className="max-w-[70%] space-y-1">
                <div
                  className={cn(
                    "rounded-2xl px-4 py-3 text-[13px] leading-relaxed shadow-sm",
                    isAgent
                      ? "bg-primary text-white rounded-tr-sm font-medium"
                      : "bg-white border border-outline-variant text-on-surface rounded-tl-sm"
                  )}
                >
                  <p className="whitespace-pre-line">{m.content}</p>

                  {/* Approve/Send button bar for any other agent last message stubs */}
                  {isAgent && isLast && active.messages.length === 1 && active.status === "draft" && (
                    <div className="mt-3 pt-3 border-t border-white/20 flex items-center gap-2">
                      <button
                        onClick={() => alert("Simulated outreach sent successfully!")}
                        className="flex-1 py-1.5 bg-white text-primary rounded-lg text-[11px] font-bold hover:bg-white/90 transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <span className="material-symbols-outlined text-[13px]">check_circle</span>
                        Approve & Send
                      </button>
                      <button
                        onClick={() => alert("Draft editing is disabled in demo mode.")}
                        className="flex-1 py-1.5 bg-white/10 text-white rounded-lg text-[11px] font-bold hover:bg-white/20 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <span className="material-symbols-outlined text-[13px]">edit</span>
                        Edit Draft
                      </button>
                    </div>
                  )}
                </div>
                <p
                  className={cn(
                    "text-[10px] text-on-surface-variant/60 font-semibold mt-0.5",
                    isAgent ? "text-right" : "text-left"
                  )}
                >
                  {m.sentAt && !isNaN(new Date(m.sentAt).getTime()) ? format(new Date(m.sentAt), "h:mm aa") : ""}
                </p>
              </div>

              {isAgent && (
                <div className="w-8 h-8 rounded-full bg-primary-fixed border border-outline-variant flex items-center justify-center shrink-0 shadow-sm">
                  <span className="material-symbols-outlined text-primary text-[16px]">psychology</span>
                </div>
              )}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Compose area */}
      <div className="px-lg py-3 border-t border-outline-variant bg-white shrink-0 shadow-inner">
        <div className="flex items-center gap-2 bg-surface-container-low border border-outline-variant rounded-xl px-md py-2.5 focus-within:ring-1 focus-within:ring-primary/40 focus-within:border-primary">
          <button className="text-on-surface-variant hover:text-primary transition-colors">
            <span className="material-symbols-outlined text-[20px]">attach_file</span>
          </button>
          <button className="text-on-surface-variant hover:text-primary transition-colors">
            <span className="material-symbols-outlined text-[20px]">sentiment_satisfied</span>
          </button>
          <button className="text-on-surface-variant hover:text-primary transition-colors">
            <span className="material-symbols-outlined text-[20px]">image</span>
          </button>
          <input
            placeholder={`Compose message to ${(active.customer?.name || "Customer").split(" ")[0]}…`}
            readOnly
            className="flex-1 bg-transparent text-[13px] text-on-surface-variant placeholder-on-surface-variant/60 focus:outline-none cursor-default ml-1"
          />
          <button
            onClick={() => alert("This input is read-only in preview mode. Upload a dataset to begin outreach.")}
            className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center hover:bg-primary-container transition-colors shadow-sm shrink-0"
          >
            <span className="material-symbols-outlined text-white text-[18px]">send</span>
          </button>
        </div>
        {isDemo && (
          <p className="text-[10px] text-on-surface-variant/60 text-center mt-1.5 italic font-medium">
            Preview mode · Upload a dataset and send outreach from Action Center to see real conversations
          </p>
        )}
      </div>
    </div>
  );
}
