"use client";

import { cn, formatCurrency } from "@/lib/utils";
import { Conversation } from "../types";
import { initials, inferRole, demoActivity } from "../helpers";
import { useRouter } from "next/navigation";

interface CustomerSidebarProps {
  active: Conversation | null;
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

export default function CustomerSidebar({ active }: CustomerSidebarProps) {
  const router = useRouter();

  if (!active) return null;

  const customer = active?.customer;
  const isHighChurn = (customer?.churnRisk ?? 0) >= 70;
  const churnRiskColor = isHighChurn
    ? "text-error"
    : (customer?.churnRisk ?? 0) >= 40
    ? "text-yellow-600"
    : "text-green-600";
  const churnRiskLabelColor = isHighChurn
    ? "text-error"
    : (customer?.churnRisk ?? 0) >= 40
    ? "text-yellow-500"
    : "text-green-600";

  return (
    <aside className="w-[230px] shrink-0 border-l border-outline-variant bg-white overflow-y-auto hidden xl:flex xl:flex-col h-full custom-scrollbar">
      {/* Profile photo + name */}
      <div className="p-md text-center border-b border-outline-variant">
        <div className="flex justify-center mb-3">
          <div className="relative">
            <Avatar name={customer?.name || "Unknown"} profilePic={customer?.profilePic} size="xl" />
            <span className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-green-500 border-2 border-white shadow-sm" />
          </div>
        </div>
        <p className="text-[14px] font-bold text-on-surface leading-tight">{customer?.name || "Unknown"}</p>
        <p className="text-[11px] text-on-surface-variant font-semibold mt-0.5 leading-tight">
          {inferRole(customer?.segment || "")}
        </p>
      </div>

      {/* Segment */}
      <div className="p-md border-b border-outline-variant">
        <p className="text-[9px] text-on-surface-variant font-bold uppercase tracking-wider mb-2">
          Segment
        </p>
        <div className="flex items-center gap-1.5 bg-surface-container-low/50 px-2 py-1.5 rounded-lg border border-outline-variant/30">
          <span className="material-symbols-outlined text-primary text-[15px]">psychology</span>
          <p className="text-[11px] font-bold text-on-surface truncate">{customer?.segment || ""}</p>
        </div>
      </div>

      {/* Recommended Offer (Styled with Purple AI Border) */}
      {(customer?.upsellProduct || customer?.crossSellProduct) && (
        <div className="p-md border-b border-outline-variant bg-tertiary-container/5">
          <div className="ai-insight-border rounded-xl p-3 bg-white shadow-sm flex flex-col gap-1">
            <div className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[12px] text-tertiary">
                auto_awesome
              </span>
              <label className="text-[9px] text-tertiary font-bold uppercase tracking-wider">
                Recommended Offer
              </label>
            </div>
            <p className="text-[12px] font-bold text-on-surface leading-tight mt-0.5">
              {customer?.upsellProduct ?? customer?.crossSellProduct}
            </p>
            <p className="text-[10px] text-on-surface-variant font-medium leading-relaxed mt-1">
              Projected value:{" "}
              <span className="font-bold text-primary">
                {formatCurrency(customer?.estimatedOpportunity ?? 0)}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Churn Risk + Health Score side by side */}
      <div className="p-md border-b border-outline-variant">
        <div className="grid grid-cols-2 gap-sm">
          <div>
            <p className="text-[9px] text-on-surface-variant font-bold uppercase tracking-wider mb-1">
              Churn Risk
            </p>
            <p className={cn("text-[17px] font-bold leading-none", churnRiskColor)}>
              {Math.round(customer?.churnRisk ?? 0)}%
            </p>
            <p className={cn("text-[9px] font-bold mt-0.5", churnRiskLabelColor)}>
              {isHighChurn ? "High" : (customer?.churnRisk ?? 0) >= 40 ? "Medium" : "Low"}
            </p>
          </div>
          <div>
            <p className="text-[9px] text-on-surface-variant font-bold uppercase tracking-wider mb-1">
              Health Score
            </p>
            <p className="text-[17px] font-bold text-on-surface leading-none">
              {Math.round(customer?.purchaseProbability ?? 0)}
            </p>
            <p className="text-[9px] text-on-surface-variant font-bold mt-0.5">/ 100</p>
          </div>
        </div>

        {/* Progress Bars */}
        <div className="mt-3 space-y-1.5">
          {/* Churn Risk Bar */}
          <div className="h-1.5 bg-surface-container rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                isHighChurn ? "bg-error" : (customer?.churnRisk ?? 0) >= 40 ? "bg-yellow-500" : "bg-green-500"
              )}
              style={{ width: `${customer?.churnRisk ?? 0}%` }}
            />
          </div>
          {/* Health Score Bar */}
          <div className="h-1.5 bg-surface-container rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                (customer?.purchaseProbability ?? 0) >= 70
                  ? "bg-green-500"
                  : (customer?.purchaseProbability ?? 0) >= 40
                  ? "bg-yellow-500"
                  : "bg-error"
              )}
              style={{ width: `${customer?.purchaseProbability ?? 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* Next Best Action */}
      <div className="p-md border-b border-outline-variant">
        <p className="text-[9px] text-on-surface-variant font-bold uppercase tracking-wider mb-2">
          Next Best Action
        </p>
        {customer?.id && (
          <button
            onClick={() => router.push(`/customers/${customer.id}`)}
            className="w-full flex items-center justify-between gap-1.5 py-2 px-2.5 bg-primary text-white rounded-xl text-[10px] font-bold hover:bg-primary-container transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[13px]">email</span>
            <span className="flex-1 text-left leading-tight truncate">
              {customer?.nextBestAction || "Send follow-up email"}
            </span>
            <span className="material-symbols-outlined text-[13px] shrink-0">arrow_forward</span>
          </button>
        )}
      </div>

      {/* Recent Activity */}
      <div className="p-md">
        <p className="text-[9px] text-on-surface-variant font-bold uppercase tracking-wider mb-3">
          Recent Activity
        </p>
        <div className="space-y-3">
          {demoActivity(customer?.name || "", customer?.channel || "").map((ev, i) => (
            <div key={i} className="flex items-start gap-2">
              <div className="w-4 h-4 rounded-full border border-outline-variant bg-surface-container-low flex items-center justify-center shrink-0 mt-0.5">
                <span className={cn("material-symbols-outlined text-[10px]", ev.color)}>
                  {ev.icon}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-on-surface font-semibold leading-tight truncate">
                  {ev.label}
                </p>
                <p className="text-[10px] text-on-surface-variant/70 mt-0.5">{ev.age}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Full Profile link */}
      <div className="p-md mt-auto border-t border-outline-variant bg-white">
        {customer?.id && (
          <button
            onClick={() => router.push(`/customers/${customer.id}`)}
            className="w-full py-2 border border-outline-variant bg-white hover:bg-surface-container-low rounded-xl text-[11px] font-bold text-primary transition-all flex items-center justify-center gap-1.5 shadow-sm"
          >
            <span className="material-symbols-outlined text-[14px]">person</span>
            Full Profile
          </button>
        )}
      </div>
    </aside>
  );
}
