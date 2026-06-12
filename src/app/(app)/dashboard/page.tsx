"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatCurrency, cn } from "@/lib/utils";

interface DashboardData {
  hasData: boolean;
  uploadDate?: string;
  totalCustomers?: number;
  avgPurchaseProb?: number;
  avgChurnRisk?: number;
  highChurnCount?: number;
  totalOpportunity?: number;
  segments?: { name: string; count: number; pct: number }[];
  tiers?: { name: string; count: number; pct: number }[];
  topUpsell?: { product: string; count: number }[];
  topCross?: { product: string; count: number }[];
  outreachSent?: number;
  outreachReplied?: number;
  purchaseBands?: { label: string; count: number }[];
  churnBands?: { label: string; count: number }[];
  channels?: { name: string; count: number }[];
}

const TIER_CARD_STYLES: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  Platinum: { 
    bg: "bg-tertiary-fixed/40", 
    border: "border-tertiary/20", 
    text: "text-on-tertiary-fixed-variant",
    glow: "shadow-sm"
  },
  Gold: { 
    bg: "bg-secondary-fixed/50", 
    border: "border-secondary/20", 
    text: "text-on-secondary-fixed",
    glow: "shadow-sm" 
  },
  Silver: { 
    bg: "bg-surface-container", 
    border: "border-outline-variant", 
    text: "text-on-surface-variant",
    glow: "shadow-none"
  },
  Bronze: { 
    bg: "bg-surface-container-low", 
    border: "border-outline-variant/60", 
    text: "text-on-primary-fixed",
    glow: "shadow-none"
  },
};

const SEGMENT_ICONS: Record<string, string> = {
  "High Value Active": "star",
  "High Value Passive": "star_half",
  "Loyal": "favorite",
  "At Risk": "warning",
  "New Customer": "fiber_new",
  "Growth Potential": "trending_up",
  "Low Engagement": "signal_wifi_off",
  "Standard": "person",
};

function StatCard({ 
  icon, 
  label, 
  value, 
  sub, 
  accentColor = "text-primary", 
  bgGlow = "from-primary/5 to-transparent" 
}: { 
  icon: string; 
  label: string; 
  value: string; 
  sub?: string; 
  accentColor?: string; 
  bgGlow?: string;
}) {
  return (
    <div className="glass-card glass-card-hover rounded-xl p-lg relative overflow-hidden flex flex-col justify-between h-full group">
      {/* Background radial glow */}
      <div className={cn("absolute -top-10 -right-10 w-24 h-24 bg-gradient-to-br rounded-full blur-2xl opacity-10 transition-opacity group-hover:opacity-20", bgGlow)} />
      
      <div>
        <div className="flex items-center justify-between mb-md">
          <span className="text-label-sm font-bold uppercase tracking-wider text-on-surface-variant/90">{label}</span>
          <div className="w-8 h-8 rounded-lg bg-white border border-outline-variant/50 flex items-center justify-center shadow-sm">
            <span className={cn("material-symbols-outlined text-[18px]", accentColor)}>{icon}</span>
          </div>
        </div>
        
        <p className="text-[2.25rem] font-title font-bold text-on-surface leading-none tracking-tight">{value}</p>
      </div>

      {sub && <p className="text-label-sm text-on-surface-variant mt-3 flex items-center gap-1">
        <span className="material-symbols-outlined text-[13px] text-on-surface-variant/70">info</span>
        {sub}
      </p>}
    </div>
  );
}

function MiniBar({ 
  label, 
  count, 
  max, 
  colorClasses = "from-primary to-primary-container" 
}: { 
  label: string; 
  count: number; 
  max: number; 
  colorClasses?: string;
}) {
  const pct = max > 0 ? (count / max) * 100 : 0;
  return (
    <div className="flex items-center gap-md">
      <p className="text-body-md text-on-surface w-36 shrink-0 truncate font-medium">{label}</p>
      <div className="flex-1 h-2 bg-surface-container-low border border-outline-variant/35 rounded-full overflow-hidden">
        <div 
          className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-500", colorClasses)} 
          style={{ width: `${pct}%` }} 
        />
      </div>
      <p className="text-label-md font-bold text-on-surface w-8 text-right">{count}</p>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d: DashboardData) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-xxl gap-md min-h-[400px]">
        <span className="material-symbols-outlined text-[48px] text-primary animate-spin">sync</span>
        <p className="text-body-md text-on-surface-variant font-medium">Analyzing portfolio dataset…</p>
      </div>
    );
  }

  if (!data?.hasData) {
    return (
      <div className="flex flex-col items-center justify-center py-xxl gap-lg text-center min-h-[500px]">
        <div className="w-24 h-24 rounded-2xl bg-primary-fixed border border-outline-variant flex items-center justify-center shadow-sm animate-pulse">
          <span className="material-symbols-outlined text-[48px] text-primary">cloud_upload</span>
        </div>
        <div className="space-y-sm">
          <h2 className="text-headline-lg font-bold text-on-surface tracking-tight">No dataset synchronized</h2>
          <p className="text-body-lg text-on-surface-variant max-w-md mx-auto">
            Upload your customer dataset to compute intelligence scores, build customer profiles, and unlock upsell recommendations.
          </p>
        </div>
        <Link 
          href="/upload" 
          className="px-xl py-3.5 bg-primary text-white rounded-xl font-bold hover:bg-primary-container transition-all shadow-md active:scale-[0.98] flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[20px]">upload_file</span>
          Upload Customer Dataset
        </Link>
      </div>
    );
  }

  const maxBand = Math.max(...(data.purchaseBands?.map((b) => b.count) ?? [1]));
  const maxChurnBand = Math.max(...(data.churnBands?.map((b) => b.count) ?? [1]));
  const maxUpsell = Math.max(...(data.topUpsell?.map((u) => u.count) ?? [1]));
  const maxCross = Math.max(...(data.topCross?.map((u) => u.count) ?? [1]));
  const maxChannel = Math.max(...(data.channels?.map((c) => c.count) ?? [1]));

  return (
    <div className="space-y-xl">
      
      {/* Title section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
        <div>
          <h2 className="text-headline-lg font-bold text-on-surface tracking-tight">Portfolio Overview</h2>
          <p className="text-body-md text-on-surface-variant mt-1 font-medium">
            {data.totalCustomers?.toLocaleString()} customers analyzed
            {data.uploadDate && ` · Last upload ${new Date(data.uploadDate).toLocaleDateString()}`}
          </p>
        </div>
        <Link 
          href="/customers" 
          className="px-lg py-2.5 border border-outline-variant bg-white hover:bg-surface-container-low rounded-xl text-body-md font-bold text-primary transition-all flex items-center justify-center gap-2 self-start sm:self-center shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]">groups</span>
          View Customer Directory
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
        <StatCard 
          icon="psychology" 
          label="Avg. Purchase Prob." 
          value={`${data.avgPurchaseProb}%`} 
          accentColor="text-primary" 
          bgGlow="from-primary/10 to-transparent" 
        />
        <StatCard 
          icon="show_chart" 
          label="Total Upsell Opportunity" 
          value={formatCurrency(data.totalOpportunity ?? 0, "compact")} 
          accentColor="text-secondary" 
          bgGlow="from-secondary/10 to-transparent" 
        />
        <StatCard 
          icon="warning" 
          label="High Churn Risk" 
          value={String(data.highChurnCount ?? 0)} 
          sub={`${String(data.highChurnCount ?? 0)} / ${data.totalCustomers} at risk`}
          accentColor="text-error" 
          bgGlow="from-error/10 to-transparent" 
        />
        <StatCard
          icon="forum"
          label="Outreach Reply Rate"
          value={data.outreachSent ? `${Math.round(((data.outreachReplied ?? 0) / data.outreachSent) * 100)}%` : "—"}
          sub={`${data.outreachReplied ?? 0} / ${data.outreachSent ?? 0} replies`}
          accentColor="text-tertiary"
          bgGlow="from-tertiary/10 to-transparent"
        />
      </div>

      {/* Grid distributions */}
      <div className="grid grid-cols-12 gap-lg">
        
        {/* Customer Segments */}
        <div className="col-span-12 lg:col-span-6 glass-card rounded-xl p-lg border border-outline-variant/60">
          <h3 className="text-title-md font-bold text-on-surface mb-lg">Customer Segments</h3>
          <div className="space-y-md">
            {(data.segments ?? []).map((s) => (
              <div key={s.name} className="flex items-center gap-md">
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant w-5 shrink-0">
                  {SEGMENT_ICONS[s.name] ?? "person"}
                </span>
                <p className="text-body-md text-on-surface w-36 shrink-0 font-medium truncate">{s.name}</p>
                <div className="flex-1 h-2 bg-surface-container border border-outline-variant/45 rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${s.pct}%` }} />
                </div>
                <p className="text-label-md font-bold text-on-surface w-20 text-right">
                  {s.count} <span className="text-on-surface-variant/75 font-normal text-xs">({s.pct}%)</span>
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Value Tiers */}
        <div className="col-span-12 lg:col-span-6 glass-card rounded-xl p-lg border border-outline-variant/60 flex flex-col justify-between">
          <h3 className="text-title-md font-bold text-on-surface mb-lg">Value Tiers</h3>
          <div className="grid grid-cols-2 gap-md flex-1">
            {(data.tiers ?? []).map((t) => {
              const style = TIER_CARD_STYLES[t.name] ?? TIER_CARD_STYLES.Bronze;
              return (
                <div key={t.name} className={cn("rounded-xl p-md flex flex-col justify-between border", style.bg, style.border, style.glow)}>
                  <div>
                    <span className={cn("text-label-sm font-bold uppercase tracking-wider", style.text)}>{t.name} Tier</span>
                    <p className="text-[2rem] font-title font-bold text-on-surface mt-xs leading-none">{t.count}</p>
                  </div>
                  <p className="text-label-sm text-on-surface-variant mt-md">Makes up <span className="font-bold text-on-surface">{t.pct}%</span> of portfolio</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Purchase Probability Distribution */}
        <div className="col-span-12 lg:col-span-6 glass-card rounded-xl p-lg border border-outline-variant/60">
          <h3 className="text-title-md font-bold text-on-surface mb-lg font-title">Purchase Probability Distribution</h3>
          <div className="space-y-md">
            {(data.purchaseBands ?? []).map((b) => (
              <MiniBar key={b.label} label={b.label} count={b.count} max={maxBand} colorClasses="from-primary to-primary-container" />
            ))}
          </div>
        </div>

        {/* Churn Risk Distribution */}
        <div className="col-span-12 lg:col-span-6 glass-card rounded-xl p-lg border border-outline-variant/60">
          <h3 className="text-title-md font-bold text-on-surface mb-lg font-title">Churn Risk Distribution</h3>
          <div className="space-y-md">
            {(data.churnBands ?? []).map((b) => (
              <MiniBar key={b.label} label={b.label} count={b.count} max={maxChurnBand} colorClasses="from-error to-error-container" />
            ))}
          </div>
        </div>

        {/* Top Upsell Opportunities */}
        <div className="col-span-12 lg:col-span-4 glass-card rounded-xl p-lg border border-outline-variant/60">
          <h3 className="text-title-md font-bold text-on-surface mb-lg font-title">Top Upsell Opportunities</h3>
          <div className="space-y-md">
            {(data.topUpsell ?? []).map((u) => (
              <MiniBar key={u.product} label={u.product} count={u.count} max={maxUpsell} colorClasses="from-secondary to-secondary-container" />
            ))}
          </div>
        </div>

        {/* Top Cross-sell Opportunities */}
        <div className="col-span-12 lg:col-span-4 glass-card rounded-xl p-lg border border-outline-variant/60">
          <h3 className="text-title-md font-bold text-on-surface mb-lg font-title">Top Cross-sell Opportunities</h3>
          <div className="space-y-md">
            {(data.topCross ?? []).map((u) => (
              <MiniBar key={u.product} label={u.product} count={u.count} max={maxCross} colorClasses="from-tertiary to-tertiary-container" />
            ))}
          </div>
        </div>

        {/* Preferred Channels */}
        <div className="col-span-12 lg:col-span-4 glass-card rounded-xl p-lg border border-outline-variant/60">
          <h3 className="text-title-md font-bold text-on-surface mb-lg font-title">Preferred Channels Mix</h3>
          <div className="space-y-md">
            {(data.channels ?? []).map((c) => (
              <MiniBar key={c.name} label={c.name} count={c.count} max={maxChannel} colorClasses="from-primary to-secondary-container" />
            ))}
          </div>
        </div>
      </div>

      {/* Navigation Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
        {[
          { href: "/customers?segment=At+Risk", icon: "warning", label: "Review At-Risk Customers", cls: "border-error/20 hover:border-error bg-error-container/20 text-error" },
          { href: "/action-center", icon: "rocket_launch", label: "Launch Action Center", cls: "border-primary/20 hover:border-primary bg-primary-fixed text-primary" },
          { href: "/analytics", icon: "bar_chart", label: "View Portfolio Analytics", cls: "border-secondary/20 hover:border-secondary bg-secondary-fixed text-secondary" },
        ].map((a) => (
          <Link 
            key={a.href} 
            href={a.href} 
            className={cn(
              "flex items-center gap-md p-lg rounded-xl border transition-all duration-300 shadow-sm glass-card group", 
              a.cls
            )}
          >
            <div className="w-10 h-10 rounded-xl bg-white border border-outline-variant/60 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[20px]">{a.icon}</span>
            </div>
            <span className="text-body-md font-bold text-on-surface">{a.label}</span>
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant ml-auto group-hover:translate-x-1 transition-transform">arrow_forward</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
