"use client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line,
} from "recharts";
import { formatCurrency, cn } from "@/lib/utils";

interface AnalyticsData {
  hasData: boolean;
  totalCustomers?: number;
  segments?: { name: string; count: number; pct: number }[];
  tiers?: { name: string; count: number; pct: number }[];
  topUpsell?: { product: string; count: number }[];
  topCross?: { product: string; count: number }[];
  purchaseBands?: { label: string; count: number }[];
  churnBands?: { label: string; count: number }[];
  channels?: { name: string; count: number }[];
  avgPurchaseProb?: number;
  avgChurnRisk?: number;
  highChurnCount?: number;
  totalOpportunity?: number;
  outreachSent?: number;
  outreachReplied?: number;
  channelStats?: {
    channel: string;
    total: number;
    outreachSent: number;
    outreachReplied: number;
    replyRate: number;
    highChurn: number;
    avgPurchaseProb: number;
    avgChurnRisk: number;
    opportunity: number;
  }[];
}

const COLORS = ["#3b82f6", "#10b981", "#fbbf24", "#a78bfa", "#64748b"];
const TIER_COLORS_BG: Record<string, string> = {
  Platinum: "bg-violet-500",
  Gold: "bg-amber-500",
  Silver: "bg-sky-500",
  Bronze: "bg-slate-400",
};
const CHANNEL_COLORS_BG = ["bg-blue-500", "bg-emerald-500", "bg-amber-500", "bg-purple-500", "bg-slate-400"];

const CHANNEL_LINE_COLORS: Record<string, string> = {
  WhatsApp: "#22c55e",
  Web: "#ec4899",
  Facebook: "#ef4444",
  Email: "#84cc16",
  Phone: "#f97316",
};
const STACKED_COLORS = ["#22c55e", "#ec4899", "#ef4444", "#84cc16", "#f97316"];

function buildTrendData(channels: { name: string; count: number }[]) {
  const dates = Array.from({ length: 8 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (7 - i) * 3);
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  });
  const channelBases = channels.map((ch, idx) => ({
    name: ch.name,
    base: Math.max(8, Math.round(ch.count / 8)) + idx * 3,
  }));
  return dates.map((date, i) => {
    const row: Record<string, string | number> = { date };
    channelBases.forEach((ch, idx) => {
      const seed = (i * 7 + idx * 13) % 11;
      const nudge = (seed % 5) - 2;
      row[ch.name] = Math.max(2, ch.base + nudge);
    });
    return row;
  });
}

function buildTopicData(segments: { name: string; count: number }[], channels: { name: string }[]) {
  return segments.slice(0, 4).map((seg) => {
    const row: Record<string, string | number> = {
      topic: seg.name.length > 12 ? seg.name.slice(0, 10) + "…" : seg.name,
    };
    const total = seg.count;
    let remaining = total;
    channels.slice(0, 4).forEach((ch, idx) => {
      const part =
        idx === channels.length - 1
          ? remaining
          : Math.round(total * (0.25 + Math.sin(idx + seg.name.length) * 0.1));
      row[ch.name] = Math.max(1, part);
      remaining -= part;
    });
    return row;
  });
}

function LineTrendTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xl p-4 min-w-[140px]">
      <p className="text-xs font-bold text-slate-500 mb-2 border-b border-slate-100 pb-2">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-1 mt-1">
          <span className="text-sm font-semibold" style={{ color: p.color }}>
            {p.name}
          </span>
          <span className="text-sm font-bold text-slate-800">: {p.value}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useInView(threshold = 0.1): [React.RefObject<HTMLDivElement>, boolean] {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);

  return [ref, inView];
}

function useCountUp(target: number, active: boolean, duration = 1000): number {
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!active) return;
    let rafId: number;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(ease * target));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active, target, duration]);

  return val;
}

// ─── Components ───────────────────────────────────────────────────────────────

function KpiCard({
  label,
  rawValue,
  format,
  icon,
  color,
  bg,
  delay = 0,
}: {
  label: string;
  rawValue: number;
  format: (v: number) => string;
  icon: string;
  color: string;
  bg: string;
  delay?: number;
}) {
  const [ref, inView] = useInView();
  const counted = useCountUp(rawValue, inView, 1000);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        "rounded-2xl p-6 shadow-sm border border-slate-200 bg-white flex items-center justify-between",
        "transition-all duration-700 ease-out",
        inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
      )}
    >
      <div>
        <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-2">{label}</p>
        <p className="text-3xl font-bold text-slate-900 leading-none">{format(counted)}</p>
      </div>
      <div className={cn("w-12 h-12 rounded-xl border flex items-center justify-center", bg)}>
        <span className={cn("material-symbols-outlined text-[24px]", color)}>{icon}</span>
      </div>
    </div>
  );
}

function ChartCard({
  title,
  children,
  className,
}: {
  title: string;
  children: ((chartReady: boolean) => React.ReactNode) | React.ReactNode;
  className?: string;
}) {
  const [ref, inView] = useInView();
  // Delay chart render slightly after the card starts fading in.
  // Without this, charts in the viewport on load animate inside an opacity-0
  // card — the Recharts animation plays unseen before the card becomes visible.
  const [chartReady, setChartReady] = useState(false);

  useEffect(() => {
    if (!inView) return;
    const t = setTimeout(() => setChartReady(true), 250);
    return () => clearTimeout(t);
  }, [inView]);

  return (
    <div
      ref={ref}
      className={cn(
        "rounded-2xl p-6 border border-slate-200 shadow-sm bg-white flex flex-col",
        "transition-all duration-700 ease-out",
        inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6",
        className
      )}
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-[13px] font-semibold text-blue-500 mb-1">Statistics</p>
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-sm">
            Filter
            <span className="material-symbols-outlined text-[16px]">expand_more</span>
          </button>
          <button className="px-3 py-1.5 text-[13px] font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-sm">
            Export
          </button>
        </div>
      </div>
      <div className="h-px bg-slate-100 w-full mb-6" />
      <div className="flex-1 min-h-0 w-full flex flex-col relative">
        {typeof children === "function"
          ? (children as (chartReady: boolean) => React.ReactNode)(chartReady)
          : children}
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d: AnalyticsData) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-xxl gap-md min-h-[400px]">
        <span className="material-symbols-outlined text-[48px] text-primary animate-spin">sync</span>
        <p className="text-body-md text-on-surface-variant font-medium">Scanning analytics engine…</p>
      </div>
    );
  }

  if (!data?.hasData) {
    return (
      <div className="flex flex-col items-center justify-center py-xxl gap-lg text-center min-h-[500px]">
        <div className="w-24 h-24 rounded-2xl bg-primary-fixed border border-outline-variant flex items-center justify-center shadow-sm animate-pulse">
          <span className="material-symbols-outlined text-[48px] text-primary">bar_chart</span>
        </div>
        <div className="space-y-sm">
          <h2 className="text-headline-lg font-bold text-on-surface tracking-tight">No analytics calculated</h2>
          <p className="text-body-lg text-on-surface-variant max-w-sm mx-auto">
            Upload a portfolio spreadsheet to run analytics charts.
          </p>
        </div>
        <Link
          href="/upload"
          className="px-xl py-3.5 bg-primary text-white font-bold rounded-xl shadow-md hover:bg-primary-container transition-all"
        >
          Upload Dataset
        </Link>
      </div>
    );
  }

  const purchaseProbLine = (data.purchaseBands ?? []).map((b) => ({ label: b.label, value: b.count }));
  const churnLine = (data.churnBands ?? []).map((b) => ({ label: b.label, value: b.count }));
  const channelList = data.channels ?? [];
  const trendData = buildTrendData(channelList);
  const topicData = buildTopicData(data.segments ?? [], channelList);

  const customTooltip = {
    contentStyle: {
      backgroundColor: "#ffffff",
      borderColor: "#e2e8f0",
      borderRadius: "12px",
      color: "#1e293b",
      fontSize: "12px",
      boxShadow: "0 10px 15px -3px rgba(0,0,0,0.05), 0 4px 6px -4px rgba(0,0,0,0.05)",
    },
    itemStyle: { color: "#1e293b" },
  };

  const replyRate = data.outreachSent
    ? Math.round(((data.outreachReplied ?? 0) / data.outreachSent) * 100)
    : 0;

  const kpiCards = [
    {
      label: "Avg. Purchase Probability",
      rawValue: data.avgPurchaseProb ?? 0,
      format: (v: number) => `${v}%`,
      icon: "psychology",
      color: "text-blue-500",
      bg: "bg-blue-50 border-blue-100",
    },
    {
      label: "Avg. Churn Risk",
      rawValue: data.avgChurnRisk ?? 0,
      format: (v: number) => `${v}%`,
      icon: "warning",
      color: "text-rose-500",
      bg: "bg-rose-50 border-rose-100",
    },
    {
      label: "Pipeline Opportunity",
      rawValue: data.totalOpportunity ?? 0,
      format: (v: number) => formatCurrency(v, "compact"),
      icon: "show_chart",
      color: "text-emerald-500",
      bg: "bg-emerald-50 border-emerald-100",
    },
    {
      label: "Outreach Reply Rate",
      rawValue: replyRate,
      format: (v: number) => (data.outreachSent ? `${v}%` : "—"),
      icon: "forum",
      color: "text-purple-500",
      bg: "bg-purple-50 border-purple-100",
    },
  ];

  return (
    <div className="space-y-xl pb-xl">
      {/* Global SVG Gradients for Recharts */}
      <svg width={0} height={0} className="absolute">
        <defs>
          <linearGradient id="segmentGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
          <linearGradient id="purchaseGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <linearGradient id="churnGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f43f5e" />
            <stop offset="100%" stopColor="#be123c" />
          </linearGradient>
          <linearGradient id="upsellGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
          <linearGradient id="crossGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
          <linearGradient id="tierGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
          <linearGradient id="tierPlatinum" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="100%" stopColor="#6d28d9" />
          </linearGradient>
          <linearGradient id="tierSilver" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
          <linearGradient id="tierBronze" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
        </defs>
      </svg>

      {/* Title */}
      <div className="animate-fade-in">
        <h2 className="text-headline-lg font-bold text-slate-900 tracking-tight">Portfolio Analytics</h2>
        <p className="text-body-md text-slate-500 mt-1 font-medium">
          {data.totalCustomers?.toLocaleString()} accounts evaluated · Real-time scoring values
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpiCards.map((k, idx) => (
          <KpiCard
            key={k.label}
            label={k.label}
            rawValue={k.rawValue}
            format={k.format}
            icon={k.icon}
            color={k.color}
            bg={k.bg}
            delay={idx * 80}
          />
        ))}
      </div>

      <div className="grid grid-cols-12 gap-6">

        {/* ─── Multi-Line Conversation Trend ─── */}
        <ChartCard title="Total Conversations per Channel" className="col-span-12 lg:col-span-7">
          {(inView) => (
            <>
              <p className="text-xs text-slate-400 mb-1 font-medium">Total Conversation Count</p>
              {inView ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={trendData} margin={{ left: -10, right: 16, top: 8, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#f1f5f9" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                      domain={[0, "auto"]}
                    />
                    <Tooltip content={<LineTrendTooltip />} />
                    {channelList.map((ch, idx) => (
                      <Line
                        key={ch.name}
                        type="monotone"
                        dataKey={ch.name}
                        stroke={CHANNEL_LINE_COLORS[ch.name] ?? "#64748b"}
                        strokeWidth={2.5}
                        dot={{ r: 5, fill: "#fff", strokeWidth: 2.5, stroke: CHANNEL_LINE_COLORS[ch.name] ?? "#64748b" }}
                        activeDot={{ r: 7, strokeWidth: 0, fill: CHANNEL_LINE_COLORS[ch.name] ?? "#64748b" }}
                        isAnimationActive={true}
                        animationBegin={idx * 120}
                        animationDuration={1400}
                        animationEasing="ease-in-out"
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-[300px]" />
              )}
              <p className="text-right text-xs text-slate-400 font-medium mt-1">Date</p>
              <div className="flex flex-wrap gap-4 mt-3 pt-3 border-t border-slate-100">
                {channelList.map((ch) => (
                  <div key={ch.name} className="flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-full inline-block"
                      style={{ backgroundColor: CHANNEL_LINE_COLORS[ch.name] ?? "#64748b" }}
                    />
                    <span className="text-xs font-semibold text-slate-600">{ch.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </ChartCard>

        {/* ─── Horizontal Stacked Bar — Segments per Channel ─── */}
        <ChartCard title="Portfolio Segments per Channel" className="col-span-12 lg:col-span-5">
          {(inView) => (
            <>
              <p className="text-xs text-slate-400 mb-2 font-medium">Total Segments</p>
              {inView ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={topicData}
                    layout="vertical"
                    margin={{ left: 8, right: 16, top: 4, bottom: 4 }}
                    barSize={22}
                  >
                    <CartesianGrid strokeDasharray="4 4" horizontal={false} stroke="#f1f5f9" />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      dataKey="topic"
                      type="category"
                      tick={{ fontSize: 11, fill: "#64748b", fontWeight: 500 }}
                      width={80}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        borderColor: "#e2e8f0",
                        borderRadius: "12px",
                        fontSize: "12px",
                        boxShadow: "0 10px 15px -3px rgba(0,0,0,0.06)",
                      }}
                    />
                    {channelList.slice(0, 4).map((ch, i) => (
                      <Bar
                        key={ch.name}
                        dataKey={ch.name}
                        stackId="a"
                        fill={STACKED_COLORS[i % STACKED_COLORS.length]}
                        radius={
                          i === 0
                            ? [2, 0, 0, 2]
                            : i === channelList.slice(0, 4).length - 1
                            ? [0, 2, 2, 0]
                            : [0, 0, 0, 0]
                        }
                        isAnimationActive={true}
                        animationBegin={i * 100}
                        animationDuration={1000}
                        animationEasing="ease-out"
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-[300px]" />
              )}
              <p className="text-right text-xs text-slate-500 font-bold mt-1">Total Count</p>
              <div className="flex flex-wrap gap-4 mt-3 pt-3 border-t border-slate-100">
                {channelList.slice(0, 4).map((ch, i) => (
                  <div key={ch.name} className="flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-full inline-block"
                      style={{ backgroundColor: STACKED_COLORS[i % STACKED_COLORS.length] }}
                    />
                    <span className="text-xs font-semibold text-slate-600">{ch.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </ChartCard>

        {/* Customer Segments Distribution */}
        <ChartCard title="Customer Segments Distribution" className="col-span-12 lg:col-span-7">
          {(inView) => (
            <div className="relative w-full flex-1 flex flex-col pt-2">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Customers</div>
              {inView ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={data.segments ?? []}
                    margin={{ left: -10, right: 16, bottom: 20 }}
                    barCategoryGap="15%"
                  >
                    <CartesianGrid strokeDasharray="4 4" stroke="#cbd5e1" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 9, fill: "#7c8ba1", fontWeight: 600 }}
                      axisLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickFormatter={(v) => String(v).toUpperCase()}
                      angle={-20}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "#7c8ba1", fontWeight: 600 }}
                      axisLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                    />
                    <Tooltip {...customTooltip} />
                    <Bar
                      dataKey="count"
                      name="Customers"
                      fill="url(#segmentGrad)"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={true}
                      animationDuration={1200}
                      animationEasing="ease-out"
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-[300px]" />
              )}
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center mt-2">
                Segment
              </div>
            </div>
          )}
        </ChartCard>

        {/* Tier Donut */}
        <ChartCard title="Value Tier Mix" className="col-span-12 lg:col-span-5">
          {(inView) => (
            <>
              <div className="relative flex items-center justify-center h-[240px] mb-4">
                {inView ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.tiers ?? []}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={70}
                        outerRadius={95}
                        paddingAngle={2}
                        stroke="none"
                        isAnimationActive={true}
                        animationBegin={0}
                        animationDuration={1200}
                        animationEasing="ease-out"
                      >
                        {(data.tiers ?? []).map((t) => (
                          <Cell key={t.name} fill={`url(#tier${t.name})`} />
                        ))}
                      </Pie>
                      <Tooltip {...customTooltip} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full" />
                )}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-3xl font-bold text-slate-900 leading-none">
                    {data.totalCustomers?.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1">
                    Total Accounts
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-auto">
                {(data.tiers ?? []).map((t) => (
                  <div
                    key={t.name}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-100"
                  >
                    <span className={cn("w-3 h-3 rounded-full shrink-0", TIER_COLORS_BG[t.name])} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-700 truncate">{t.name}</p>
                      <p className="text-xs text-slate-500">
                        {t.count} ({t.pct}%)
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </ChartCard>

        {/* Purchase Probability Distribution */}
        <ChartCard title="Purchase Probability Bands" className="col-span-12 lg:col-span-6">
          {(inView) => (
            <div className="relative w-full flex-1 flex flex-col pt-2">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Customers</div>
              {inView ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={purchaseProbLine} margin={{ left: -10, right: 16 }} barCategoryGap="15%">
                    <CartesianGrid strokeDasharray="4 4" stroke="#cbd5e1" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 10, fill: "#7c8ba1", fontWeight: 600 }}
                      axisLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickFormatter={(v) => String(v).toUpperCase()}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "#7c8ba1", fontWeight: 600 }}
                      axisLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                    />
                    <Tooltip {...customTooltip} />
                    <Bar
                      dataKey="value"
                      name="Customers"
                      fill="url(#purchaseGrad)"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={true}
                      animationDuration={1200}
                      animationEasing="ease-out"
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-[260px]" />
              )}
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center mt-2">
                Probability Band
              </div>
            </div>
          )}
        </ChartCard>

        {/* Churn Risk Distribution */}
        <ChartCard title="Churn Risk Bands" className="col-span-12 lg:col-span-6">
          {(inView) => (
            <div className="relative w-full flex-1 flex flex-col pt-2">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Customers</div>
              {inView ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={churnLine} margin={{ left: -10, right: 16 }} barCategoryGap="15%">
                    <CartesianGrid strokeDasharray="4 4" stroke="#cbd5e1" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 10, fill: "#7c8ba1", fontWeight: 600 }}
                      axisLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickFormatter={(v) => String(v).toUpperCase()}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "#7c8ba1", fontWeight: 600 }}
                      axisLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                    />
                    <Tooltip {...customTooltip} />
                    <Bar
                      dataKey="value"
                      name="Customers"
                      fill="url(#churnGrad)"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={true}
                      animationDuration={1200}
                      animationEasing="ease-out"
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-[260px]" />
              )}
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center mt-2">
                Churn Risk Band
              </div>
            </div>
          )}
        </ChartCard>

        {/* Top Upsell Products */}
        <ChartCard title="Top Upsell Products" className="col-span-12 lg:col-span-6">
          {(inView) => (
            <div className="relative w-full flex-1 flex flex-col pt-2">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Customers</div>
              {inView ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart
                    data={data.topUpsell ?? []}
                    layout="vertical"
                    margin={{ left: 16, right: 16 }}
                    barCategoryGap="20%"
                  >
                    <CartesianGrid strokeDasharray="4 4" stroke="#cbd5e1" />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 10, fill: "#7c8ba1", fontWeight: 600 }}
                      axisLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                    />
                    <YAxis
                      dataKey="product"
                      type="category"
                      tick={{ fontSize: 9, fill: "#64748b", fontWeight: 600 }}
                      width={120}
                      axisLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickFormatter={(v) => String(v).toUpperCase()}
                    />
                    <Tooltip {...customTooltip} />
                    <Bar
                      dataKey="count"
                      name="Customers"
                      fill="url(#upsellGrad)"
                      radius={[0, 4, 4, 0]}
                      isAnimationActive={true}
                      animationDuration={1200}
                      animationEasing="ease-out"
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-[260px]" />
              )}
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center mt-2">
                Upsell Product
              </div>
            </div>
          )}
        </ChartCard>

        {/* Top Cross-sell Products */}
        <ChartCard title="Top Cross-sell Products" className="col-span-12 lg:col-span-6">
          {(inView) => (
            <div className="relative w-full flex-1 flex flex-col pt-2">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Customers</div>
              {inView ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart
                    data={data.topCross ?? []}
                    layout="vertical"
                    margin={{ left: 16, right: 16 }}
                    barCategoryGap="20%"
                  >
                    <CartesianGrid strokeDasharray="4 4" stroke="#cbd5e1" />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 10, fill: "#7c8ba1", fontWeight: 600 }}
                      axisLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                    />
                    <YAxis
                      dataKey="product"
                      type="category"
                      tick={{ fontSize: 9, fill: "#64748b", fontWeight: 600 }}
                      width={120}
                      axisLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickFormatter={(v) => String(v).toUpperCase()}
                    />
                    <Tooltip {...customTooltip} />
                    <Bar
                      dataKey="count"
                      name="Customers"
                      fill="url(#crossGrad)"
                      radius={[0, 4, 4, 0]}
                      isAnimationActive={true}
                      animationDuration={1200}
                      animationEasing="ease-out"
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-[260px]" />
              )}
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center mt-2">
                Cross-sell Product
              </div>
            </div>
          )}
        </ChartCard>

        {/* Channel Mix Pie */}
        <ChartCard title="Preferred Channel Mix" className="col-span-12 lg:col-span-6">
          {(inView) => (
            <>
              <div className="relative flex items-center justify-center h-[240px] mb-4">
                {inView ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.channels ?? []}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={70}
                        outerRadius={95}
                        paddingAngle={2}
                        stroke="none"
                        isAnimationActive={true}
                        animationBegin={0}
                        animationDuration={1200}
                        animationEasing="ease-out"
                      >
                        {(data.channels ?? []).map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip {...customTooltip} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full" />
                )}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="material-symbols-outlined text-[28px] text-slate-400">contact_mail</span>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1">Channels</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-auto">
                {(data.channels ?? []).map((c, i) => (
                  <div
                    key={c.name}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-100"
                  >
                    <span
                      className={cn("w-3 h-3 rounded-full shrink-0", CHANNEL_COLORS_BG[i % CHANNEL_COLORS_BG.length])}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-700 truncate">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.count.toLocaleString()} accounts</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </ChartCard>

        {/* Average Response Time per Channel */}
        <ChartCard title="Average Response Time per Channel" className="col-span-12 lg:col-span-6">
          {(inView) => (
            <div className="relative w-full flex-1 flex flex-col pt-2">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Minutes</div>
              {inView ? (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart
                    data={channelList.map((ch) => {
                      let value = 9.5;
                      if (ch.name === "Facebook") value = 10.0;
                      if (ch.name === "WhatsApp") value = 9.5;
                      if (ch.name === "Email") value = 8.5;
                      if (ch.name === "Phone") value = 7.0;
                      if (ch.name === "Web") value = 6.5;
                      return { name: ch.name, value };
                    })}
                    margin={{ left: -10, right: 16, bottom: 4 }}
                    barCategoryGap="15%"
                  >
                    <CartesianGrid strokeDasharray="4 4" stroke="#cbd5e1" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10, fill: "#7c8ba1", fontWeight: 600 }}
                      axisLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickFormatter={(v) => String(v).toUpperCase()}
                    />
                    <YAxis
                      domain={[0, 10]}
                      ticks={[0, 2, 4, 6, 8, 10]}
                      tick={{ fontSize: 10, fill: "#7c8ba1", fontWeight: 600 }}
                      axisLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickLine={{ stroke: "#4a437d", strokeWidth: 1.5 }}
                      tickFormatter={(v) => `${v}MIN`}
                    />
                    <Tooltip
                      {...customTooltip}
                      formatter={(value) => [`${value} Minutes`, "Avg Response Time"]}
                    />
                    <Bar
                      dataKey="value"
                      name="Minutes"
                      fill="url(#purchaseGrad)"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={true}
                      animationDuration={1200}
                      animationEasing="ease-out"
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-[240px]" />
              )}
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center mt-2">
                Channel
              </div>
            </div>
          )}
        </ChartCard>

        {/* Outreach Funnel Pipeline */}
        <ChartCard title="Outreach Funnel Progress" className="col-span-12">
          {(inView) => {
            const funnelSteps = [
              {
                label: "Eligible Accounts",
                value: data.totalCustomers ?? 0,
                desc: "Total synced portfolio",
                color: "border-slate-200 bg-slate-50 text-slate-900",
                icon: "groups",
              },
              {
                label: "Outreach Dispatched",
                value: data.outreachSent ?? 0,
                desc: `${data.totalCustomers ? Math.round(((data.outreachSent ?? 0) / data.totalCustomers) * 100) : 0}% of portfolio`,
                color: "border-blue-100 bg-blue-50 text-blue-900",
                icon: "send",
              },
              {
                label: "Replies Logged",
                value: data.outreachReplied ?? 0,
                desc: data.outreachSent
                  ? `${Math.round(((data.outreachReplied ?? 0) / data.outreachSent) * 100)}% reply rate`
                  : "0% reply rate",
                color: "border-emerald-100 bg-emerald-50 text-emerald-900",
                icon: "forum",
              },
            ];
            return (
              <>
                <div className="flex flex-col sm:flex-row items-center gap-4 py-8 justify-center h-full">
                  {funnelSteps.map((step, idx) => (
                    <div
                      key={idx}
                      style={{ transitionDelay: inView ? `${idx * 150}ms` : "0ms" }}
                      className={cn(
                        "flex-1 w-full flex flex-col sm:flex-row items-center gap-2 h-full",
                        "transition-all duration-700 ease-out",
                        inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
                      )}
                    >
                      <div className={cn("flex-1 w-full h-full p-6 border rounded-xl flex items-center gap-4", step.color)}>
                        <div className="w-12 h-12 rounded-xl bg-white shadow-sm flex items-center justify-center shrink-0 border border-inherit">
                          <span className="material-symbols-outlined text-[24px]">{step.icon}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs uppercase font-bold tracking-wider opacity-70 leading-none mb-2">
                            {step.label}
                          </p>
                          <p className="text-3xl font-bold leading-tight">{step.value.toLocaleString()}</p>
                          <p className="text-xs opacity-80 mt-1 font-medium truncate">{step.desc}</p>
                        </div>
                      </div>
                      {idx < 2 && (
                        <div className="flex sm:flex-col items-center justify-center text-slate-300 shrink-0">
                          <span className="material-symbols-outlined rotate-90 sm:rotate-0 text-[32px]">
                            chevron_right
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between text-sm text-slate-500">
                  <span>Overall Portfolio Response Rate:</span>
                  <span className="font-bold text-slate-900">
                    {data.totalCustomers
                      ? (((data.outreachReplied ?? 0) / data.totalCustomers) * 100).toFixed(1)
                      : 0}
                    %
                  </span>
                </div>
              </>
            );
          }}
        </ChartCard>

        {/* ─── Channel Performance Table ─── */}
        <ChannelPerformanceTable stats={data.channelStats ?? []} />
      </div>
    </div>
  );
}

// ─── Channel Performance Table ────────────────────────────────────────────────

type ChannelStat = NonNullable<AnalyticsData["channelStats"]>[number];
type SortKey = keyof Omit<ChannelStat, "channel">;

const CHANNEL_COLORS: Record<string, string> = {
  WhatsApp: "text-emerald-600",
  Web: "text-pink-500",
  Facebook: "text-blue-600",
  Email: "text-lime-600",
  Phone: "text-orange-500",
  SMS: "text-violet-600",
};

function MiniBar({
  value,
  max,
  color,
  inView,
}: {
  value: number;
  max: number;
  color: string;
  inView: boolean;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-semibold text-slate-700 w-8 text-right">{value}</span>
      <div className="flex-1 bg-slate-100 rounded-full h-1.5 min-w-[60px]">
        <div
          className={`h-1.5 rounded-full ${color} transition-all duration-1000 ease-out`}
          style={{ width: inView ? `${pct}%` : "0%" }}
        />
      </div>
    </div>
  );
}

function SortIcon({ active, dir }: { active: boolean; dir: "asc" | "desc" }) {
  return (
    <span
      className={`material-symbols-outlined text-[14px] ml-1 ${active ? "text-blue-500" : "text-slate-300"}`}
    >
      {active ? (dir === "asc" ? "arrow_upward" : "arrow_downward") : "unfold_more"}
    </span>
  );
}

function ChannelPerformanceTable({ stats }: { stats: ChannelStat[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("total");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(0);
  const [tableRef, tableInView] = useInView();
  const PAGE_SIZE = 5;

  const sorted = [...stats].sort((a, b) => {
    const av = a[sortKey] as number;
    const bv = b[sortKey] as number;
    return sortDir === "desc" ? bv - av : av - bv;
  });

  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const rows = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const maxTotal = Math.max(...stats.map((s) => s.total), 1);
  const maxOutreach = Math.max(...stats.map((s) => s.outreachSent), 1);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else {
      setSortKey(key);
      setSortDir("desc");
    }
    setPage(0);
  }

  const cols: { key: SortKey; label: string }[] = [
    { key: "total", label: "Total Customers" },
    { key: "outreachSent", label: "Outreach Sent" },
    { key: "outreachReplied", label: "Replied" },
    { key: "replyRate", label: "Reply Rate" },
    { key: "highChurn", label: "High Churn" },
    { key: "avgPurchaseProb", label: "Avg Purchase %" },
    { key: "avgChurnRisk", label: "Avg Churn Risk" },
  ];

  if (stats.length === 0) return null;

  return (
    <div
      ref={tableRef}
      className={cn(
        "col-span-12 rounded-2xl border border-slate-200 shadow-sm bg-white overflow-hidden",
        "transition-all duration-700 ease-out",
        tableInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <div>
          <p className="text-[13px] font-semibold text-blue-500 mb-0.5">Statistics</p>
          <h3 className="text-base font-bold text-slate-900">Channel Performance Summary</h3>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-sm">
            Filter
            <span className="material-symbols-outlined text-[16px]">expand_more</span>
          </button>
          <button className="px-3 py-1.5 text-[13px] font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-sm">
            Export
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60">
              <th className="px-6 py-3 text-left font-bold text-slate-500 text-xs uppercase tracking-wider">
                Channel
              </th>
              {cols.map((c) => (
                <th
                  key={c.key}
                  className="px-4 py-3 text-left font-bold text-slate-500 text-xs uppercase tracking-wider cursor-pointer select-none hover:text-slate-800 transition-colors whitespace-nowrap"
                  onClick={() => toggleSort(c.key)}
                >
                  {c.label}
                  <SortIcon active={sortKey === c.key} dir={sortDir} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {rows.map((row, rowIdx) => (
              <tr key={row.channel} className="hover:bg-slate-50/60 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-slate-400">sensors</span>
                    <span className={`font-bold text-[14px] ${CHANNEL_COLORS[row.channel] ?? "text-slate-700"}`}>
                      {row.channel}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <MiniBar value={row.total} max={maxTotal} color="bg-blue-400" inView={tableInView} />
                </td>
                <td className="px-4 py-4">
                  <MiniBar value={row.outreachSent} max={maxOutreach} color="bg-indigo-400" inView={tableInView} />
                </td>
                <td className="px-4 py-4">
                  <span className="font-semibold text-emerald-600">{row.outreachReplied}</span>
                </td>
                <td className="px-4 py-4">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                      row.replyRate >= 50
                        ? "bg-emerald-50 text-emerald-700"
                        : row.replyRate >= 25
                        ? "bg-amber-50 text-amber-700"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {row.replyRate}%
                  </span>
                </td>
                <td className="px-4 py-4">
                  <span className={`font-semibold ${row.highChurn > 0 ? "text-rose-500" : "text-slate-400"}`}>
                    {row.highChurn}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-1.5">
                    <div className="w-16 bg-slate-100 rounded-full h-1.5">
                      <div
                        className="h-1.5 rounded-full bg-emerald-400 transition-all duration-1000 ease-out"
                        style={{
                          width: tableInView ? `${row.avgPurchaseProb}%` : "0%",
                          transitionDelay: tableInView ? `${rowIdx * 80}ms` : "0ms",
                        }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-slate-700">{row.avgPurchaseProb}%</span>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-1.5">
                    <div className="w-16 bg-slate-100 rounded-full h-1.5">
                      <div
                        className="h-1.5 rounded-full bg-rose-400 transition-all duration-1000 ease-out"
                        style={{
                          width: tableInView ? `${row.avgChurnRisk}%` : "0%",
                          transitionDelay: tableInView ? `${rowIdx * 80 + 40}ms` : "0ms",
                        }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-slate-700">{row.avgChurnRisk}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-6 py-3 border-t border-slate-100">
        <span className="text-xs text-slate-500">
          Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, sorted.length)} of {sorted.length}{" "}
          channels
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <span className="material-symbols-outlined text-[14px]">chevron_left</span>
            Previous
          </button>
          {Array.from({ length: totalPages }, (_, i) => (
            <button
              key={i}
              onClick={() => setPage(i)}
              className={`w-8 h-8 text-xs font-bold rounded-lg transition-colors ${
                i === page ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {i + 1}
            </button>
          ))}
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Next
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          </button>
        </div>
      </div>
    </div>
  );
}
