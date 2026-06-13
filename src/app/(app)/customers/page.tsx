"use client";
import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { cn, formatPercent } from "@/lib/utils";
import Link from "next/link";

interface CustomerCard {
  id: string; customerId: string; customerName: string; preferredChannel: string;
  productsHeld: string[]; tenureMonths: number;
  profilePic?: string | null;
  intelligence: {
    segment: string; valueTier: string; purchaseProbability: number;
    churnRisk: number; engagementScore: number;
    upsellProduct: string | null; crossSellProduct: string | null;
    nextBestAction: string; estimatedOpportunity: number;
  } | null;
}

interface ApiResponse {
  customers: CustomerCard[]; total: number; page: number; limit: number;
  segments: string[]; tiers: string[]; channels: string[];
}

const TIER_CHIPS: Record<string, string> = {
  Platinum: "bg-tertiary-fixed text-on-tertiary-fixed border-tertiary/20",
  Gold: "bg-secondary-fixed text-on-secondary-fixed border-secondary/20",
  Silver: "bg-surface-container text-on-surface-variant border-outline-variant",
  Bronze: "bg-primary-fixed text-on-primary-fixed border-primary/20",
};

const SEGMENT_COLORS: Record<string, string> = {
  "High Value Active": "bg-green-100 text-green-800 border-green-200/40",
  "High Value Passive": "bg-blue-100 text-blue-800 border-blue-200/40",
  "Growth Potential": "bg-purple-100 text-purple-800 border-purple-200/40",
  Loyal: "bg-teal-100 text-teal-800 border-teal-200/40",
  "New Customer": "bg-orange-100 text-orange-800 border-orange-200/40",
  "At Risk": "bg-error-container text-on-error-container border-error/20",
  "Low Engagement": "bg-yellow-100 text-yellow-850 border-yellow-200/40",
  Standard: "bg-surface-container text-on-surface-variant border-outline-variant/30",
};

function churnDot(risk: number) {
  if (risk >= 70) return "bg-error";
  if (risk >= 40) return "bg-yellow-500";
  return "bg-green-500";
}

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="bg-primary/10 text-primary px-3 py-1 rounded-xl text-label-md flex items-center gap-1.5 border border-primary/25 shadow-sm">
      {label}
      <button onClick={onRemove} className="material-symbols-outlined text-[13px] hover:text-on-surface transition-colors">close</button>
    </span>
  );
}

function CustomerCardView({ customer: c }: { customer: CustomerCard }) {
  const intel = c.intelligence;
  const topRec = intel?.upsellProduct ?? intel?.crossSellProduct;
  const cardInitials = initials(c.customerName);
  
  return (
    <Link
      href={`/customers/${c.id}`}
      className={cn(
        "glass-card rounded-xl p-lg transition-all duration-300 hover:scale-[1.01] hover:border-primary/30 hover:shadow-md block bg-white",
        intel && intel.churnRisk >= 70 ? "border-error/25 shadow-[0_4px_15px_rgba(186,26,26,0.04)]" : ""
      )}
    >
      <div className="flex items-start justify-between mb-md gap-2">
        <div className="flex items-center gap-md min-w-0 flex-1">
          {c.profilePic ? (
            <img
              src={c.profilePic}
              alt={c.customerName}
              className="w-11 h-11 rounded-xl object-cover shadow-sm border border-outline-variant/30 shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-xl bg-primary-fixed-dim/30 text-on-primary-fixed-variant flex items-center justify-center font-bold text-title-md border border-outline-variant shadow-sm shrink-0">
              {cardInitials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="text-title-md font-bold text-on-surface leading-tight truncate" title={c.customerName}>{c.customerName}</h3>
            <p className="text-[10px] text-on-surface-variant font-mono mt-0.5">{c.customerId.slice(0, 8)}…</p>
          </div>
        </div>
        
        {intel && (
          <div className="flex flex-col items-end gap-1.5 shrink-0 min-w-0">
            <span className={cn("px-2 py-0.5 rounded-md text-[9px] font-bold tracking-wider uppercase border shadow-sm truncate max-w-[90px] text-center", TIER_CHIPS[intel.valueTier] ?? "")} title={intel.valueTier}>
              {intel.valueTier}
            </span>
            <span className={cn("px-2 py-0.5 rounded-md text-[9px] font-semibold border truncate max-w-[110px] text-center", SEGMENT_COLORS[intel.segment] ?? "border-outline-variant text-on-surface-variant")} title={intel.segment}>
              {intel.segment}
            </span>
          </div>
        )}
      </div>

      <div className="mb-md">
        <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold mb-2">Portfolio Products</p>
        <div className="flex flex-wrap gap-1.5">
          {c.productsHeld.length > 0
            ? c.productsHeld.slice(0, 2).map((p) => (
                <span key={p} className="px-2 py-0.5 bg-surface-container-low border border-outline-variant/40 rounded-md text-[11px] text-on-surface truncate max-w-[110px] font-medium">{p}</span>
              ))
            : <span className="text-label-md text-on-surface-variant/40 italic">No assets</span>}
          {c.productsHeld.length > 2 && (
            <span className="text-label-sm font-semibold text-on-surface-variant bg-surface-container-low border border-outline-variant/45 px-1.5 py-0.5 rounded-md">
              +{c.productsHeld.length - 2}
            </span>
          )}
        </div>
      </div>

      {topRec && intel && (
        <div className={cn("ai-insight-border rounded-xl p-md mb-md", intel.churnRisk >= 70 ? "border-error/25 bg-error-container/20" : "")}>
          <div className="flex items-center gap-1.5 mb-1.5">
            <span className={cn("material-symbols-outlined text-[15px]", intel.churnRisk >= 70 ? "text-error" : "text-primary")}>
              {intel.churnRisk >= 70 ? "warning" : "psychology"}
            </span>
            <p className={cn("text-[10px] font-bold uppercase tracking-wider", intel.churnRisk >= 70 ? "text-error" : "text-primary")}>
              {intel.churnRisk >= 70 ? "Retention Alert" : "Copilot Recommendation"}
            </p>
          </div>
          <p className="text-body-md font-bold text-on-surface truncate">{topRec}</p>
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-on-surface-variant">Purchase Prob.</span>
              <span className="text-primary font-bold">{formatPercent(intel.purchaseProbability)}</span>
            </div>
            <div className="h-1.5 w-full bg-surface-container-low border border-outline-variant/30 rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  intel.purchaseProbability >= 70
                    ? "bg-green-500"
                    : intel.purchaseProbability >= 40
                    ? "bg-yellow-500"
                    : "bg-error"
                )}
                style={{ width: `${intel.purchaseProbability}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {intel && (
        <div className="flex items-center justify-between pt-md border-t border-outline-variant/40 mt-md">
          <div className="flex items-center gap-2">
            <span className={cn("w-2 h-2 rounded-full", churnDot(intel.churnRisk))} />
            <span className="text-label-sm font-bold text-on-surface">
              {intel.churnRisk >= 70 ? "High" : intel.churnRisk >= 40 ? "Med" : "Low"} Churn Risk
            </span>
          </div>
          <span className="text-primary font-bold text-label-sm flex items-center gap-1 group-hover:text-primary-container transition-colors">
            Profile <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
          </span>
        </div>
      )}
    </Link>
  );
}

function CustomersContent() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [segment, setSegment] = useState("");
  const [tier, setTier] = useState("");
  const [channel, setChannel] = useState("");
  const [minProb, setMinProb] = useState(0);
  const [sortBy, setSortBy] = useState("purchaseProbability");
  const [page, setPage] = useState(1);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ q, segment, tier, channel, minProb: String(minProb), sortBy, page: String(page), limit: "24" });
    const res = await fetch(`/api/customers?${params}`);
    const json: ApiResponse = await res.json();
    setData(json);
    setLoading(false);
  }, [q, segment, tier, channel, minProb, sortBy, page]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const clearFilters = () => { setQ(""); setSegment(""); setTier(""); setChannel(""); setMinProb(0); setPage(1); };
  const hasFilters = !!(q || segment || tier || channel || minProb > 0);

  if (!loading && data?.total === 0 && !hasFilters) {
    return (
      <div className="flex flex-col items-center justify-center py-xxl text-center gap-lg min-h-[400px]">
        <div className="w-20 h-20 bg-primary-fixed border border-outline-variant rounded-2xl flex items-center justify-center shadow-sm">
          <span className="material-symbols-outlined text-[40px] text-primary animate-pulse">psychology</span>
        </div>
        <div>
          <h3 className="text-headline-md font-bold text-on-surface mb-2">Database records empty</h3>
          <p className="text-body-md text-on-surface-variant max-w-sm mx-auto">Import spreadsheets to generate profiles and intelligence ratings.</p>
        </div>
        <Link href="/upload" className="px-xl py-3 bg-primary text-white font-bold rounded-xl shadow-md hover:bg-primary-container transition-all">
          Sync Dataset
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-lg">
      
      {/* Title */}
      <div>
        <h2 className="text-headline-lg font-bold text-on-surface tracking-tight">Customer Intelligence</h2>
        <p className="text-body-md text-on-surface-variant mt-1 font-medium">{data ? `${data.total.toLocaleString()} profiles loaded` : "Loading catalog…"}</p>
      </div>

      {/* Advanced Filters Panel */}
      <div className="glass-card rounded-xl p-md shadow-sm border border-outline-variant/60 space-y-md bg-white">
        <div className="flex flex-wrap items-center justify-between gap-md">
          <div className="flex flex-wrap items-center gap-sm flex-1 min-w-[300px]">
            
            {/* Search */}
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[16px]">search</span>
              <input 
                value={q} 
                onChange={(e) => { setQ(e.target.value); setPage(1); }} 
                placeholder="Search profiles…"
                className="bg-surface-container-low border border-outline-variant pl-8 pr-4 py-2 rounded-xl text-body-md text-on-surface placeholder-on-surface-variant/50 focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary w-44 transition-all duration-200" 
              />
            </div>

            {/* Segment select */}
            <select 
              value={segment} 
              onChange={(e) => { setSegment(e.target.value); setPage(1); }}
              className="bg-surface-container-low border border-outline-variant px-md py-2 rounded-xl text-body-md text-on-surface focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary custom-select"
            >
              <option value="">All Segments</option>
              {data?.segments.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>

            {/* Tier select */}
            <select 
              value={tier} 
              onChange={(e) => { setTier(e.target.value); setPage(1); }}
              className="bg-surface-container-low border border-outline-variant px-md py-2 rounded-xl text-body-md text-on-surface focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary custom-select"
            >
              <option value="">All Tiers</option>
              {["Platinum","Gold","Silver","Bronze"].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>

            {/* Channel select */}
            <select 
              value={channel} 
              onChange={(e) => { setChannel(e.target.value); setPage(1); }}
              className="bg-surface-container-low border border-outline-variant px-md py-2 rounded-xl text-body-md text-on-surface focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary custom-select"
            >
              <option value="">All Channels</option>
              {data?.channels.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            <div className="h-5 w-[1px] bg-outline-variant/60 hidden xl:block" />

            {/* Range prob slider */}
            <div className="flex items-center gap-3">
              <span className="text-label-sm text-on-surface-variant font-bold uppercase tracking-wider">Min Prob:</span>
              <input 
                type="range" 
                min={0} 
                max={100} 
                step={5} 
                value={minProb}
                onChange={(e) => { setMinProb(Number(e.target.value)); setPage(1); }} 
                className="w-20 accent-primary cursor-pointer" 
              />
              <span className="text-label-md font-bold text-primary w-8">{minProb}%</span>
            </div>

            <div className="h-5 w-[1px] bg-outline-variant/60 hidden xl:block" />

            {/* View togglers */}
            <div className="flex bg-surface-container border border-outline-variant/50 p-[2px] rounded-xl">
              <button 
                onClick={() => setView("grid")} 
                className={cn("p-1.5 rounded-lg transition-colors", view === "grid" ? "bg-white text-primary shadow-sm" : "text-on-surface-variant hover:text-primary")}
              >
                <span className="material-symbols-outlined text-[18px]">grid_view</span>
              </button>
              <button 
                onClick={() => setView("list")} 
                className={cn("p-1.5 rounded-lg transition-colors", view === "list" ? "bg-white text-primary shadow-sm" : "text-on-surface-variant hover:text-primary")}
              >
                <span className="material-symbols-outlined text-[18px]">view_agenda</span>
              </button>
            </div>
          </div>

          {/* Sort Controller */}
          <div className="flex items-center gap-sm">
            <span className="text-label-sm text-on-surface-variant font-bold uppercase tracking-wider">Sort by:</span>
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-white border border-outline-variant px-md py-2 rounded-xl text-body-md text-on-surface font-medium focus:outline-none focus:ring-1 focus:ring-primary/40 custom-select"
            >
              <option value="purchaseProbability">Probability ↓</option>
              <option value="churnRisk">Churn Risk ↓</option>
              <option value="valueTier">Value Tier</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </div>

        {/* Filters Chips */}
        {hasFilters && (
          <div className="flex items-center gap-sm flex-wrap pt-sm border-t border-outline-variant">
            <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">Active Filters:</span>
            {segment && <FilterChip label={`Segment: ${segment}`} onRemove={() => setSegment("")} />}
            {tier && <FilterChip label={`Tier: ${tier}`} onRemove={() => setTier("")} />}
            {channel && <FilterChip label={`Channel: ${channel}`} onRemove={() => setChannel("")} />}
            {minProb > 0 && <FilterChip label={`Prob ≥ ${minProb}%`} onRemove={() => setMinProb(0)} />}
            {q && <FilterChip label={`"${q}"`} onRemove={() => setQ("")} />}
            <button onClick={clearFilters} className="text-primary text-label-md font-bold hover:text-primary-container transition-colors px-2">Clear all</button>
          </div>
        )}
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center py-xxl gap-md min-h-[300px]">
          <span className="material-symbols-outlined text-[48px] text-primary animate-spin">sync</span>
          <p className="text-body-md text-on-surface-variant font-medium">Scanning customer directory…</p>
        </div>
      )}

      {!loading && data?.customers.length === 0 && (
        <div className="flex flex-col items-center justify-center py-xxl text-center gap-md min-h-[300px] glass-card rounded-xl border border-outline-variant/60 bg-white">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">search_off</span>
          <div>
            <p className="text-body-lg font-bold text-on-surface">No matches found</p>
            <p className="text-body-md text-on-surface-variant mt-1">Try widening the search parameters or resetting the filters.</p>
          </div>
          <button onClick={clearFilters} className="text-primary font-bold hover:text-primary-container transition-colors mt-2">Reset all filters</button>
        </div>
      )}

      {/* Grid Layout Cards */}
      {!loading && view === "grid" && data && data.customers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-lg">
          {data.customers.map((c) => <CustomerCardView key={c.id} customer={c} />)}
        </div>
      )}

      {/* List Layout Table */}
      {!loading && view === "list" && data && data.customers.length > 0 && (
        <div className="glass-card rounded-xl border border-outline-variant overflow-hidden shadow-sm bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low/80 border-b border-outline-variant">
                <tr>
                  {["Customer Name","Portfolio Segment","Value Tier","Held Products","Purchase Prob.","Churn Risk","Target Channel",""].map((h) => (
                    <th key={h} className="p-md text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {data.customers.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-container-low/30 transition-colors">
                    <td className="p-md">
                      <div className="flex items-center gap-3">
                        {c.profilePic ? (
                          <img
                            src={c.profilePic}
                            alt={c.customerName}
                            className="w-8 h-8 rounded-full object-cover shadow-sm border border-outline-variant/30 shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[11px] shrink-0">
                            {initials(c.customerName)}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-on-surface leading-none">{c.customerName}</div>
                          <div className="text-[10px] text-on-surface-variant font-mono mt-1">{c.customerId.slice(0, 10)}…</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-md">
                      <span className={cn("px-2.5 py-0.5 rounded-md text-[10px] font-semibold border", SEGMENT_COLORS[c.intelligence?.segment ?? ""] ?? "border-outline-variant text-on-surface-variant")}>
                        {c.intelligence?.segment ?? "—"}
                      </span>
                    </td>
                    <td className="p-md">
                      <span className={cn("px-2.5 py-0.5 rounded-md text-[10px] font-bold tracking-wider uppercase border", TIER_CHIPS[c.intelligence?.valueTier ?? ""] ?? "border-outline-variant text-on-surface-variant")}>
                        {c.intelligence?.valueTier ?? "—"}
                      </span>
                    </td>
                    <td className="p-md font-bold text-on-surface text-body-md">{c.productsHeld.length}</td>
                    <td className="p-md font-bold text-primary text-body-md">{c.intelligence ? formatPercent(c.intelligence.purchaseProbability) : "—"}</td>
                    <td className="p-md">
                      {c.intelligence ? (
                        <div className="flex items-center gap-2">
                          <span className={cn("w-2 h-2 rounded-full", churnDot(c.intelligence.churnRisk))} />
                          <span className="font-bold text-on-surface text-body-md">{formatPercent(c.intelligence.churnRisk)}</span>
                        </div>
                      ) : "—"}
                    </td>
                    <td className="p-md text-on-surface-variant font-medium">{c.preferredChannel}</td>
                    <td className="p-md">
                      <Link href={`/customers/${c.id}`} className="text-primary font-bold text-label-md hover:text-primary-container transition-colors flex items-center gap-1">
                        Profile <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Controller */}
      {data && data.total > data.limit && (
        <div className="flex items-center justify-between pt-lg border-t border-outline-variant mt-xl">
          <p className="text-body-md text-on-surface-variant">Showing {((data.page-1)*data.limit)+1}–{Math.min(data.page*data.limit, data.total)} of {data.total}</p>
          <div className="flex gap-sm">
            <button 
              onClick={() => setPage(page-1)} 
              disabled={page===1} 
              className="px-lg py-2 bg-white border border-outline-variant text-on-surface rounded-xl text-body-md hover:bg-surface-container-low transition-colors disabled:opacity-35 disabled:cursor-not-allowed shadow-sm"
            >
              Previous
            </button>
            <button 
              onClick={() => setPage(page+1)} 
              disabled={page*data.limit>=data.total} 
              className="px-lg py-2 bg-white border border-outline-variant text-on-surface rounded-xl text-body-md hover:bg-surface-container-low transition-colors disabled:opacity-35 disabled:cursor-not-allowed shadow-sm"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CustomersPage() {
  return <Suspense fallback={<div className="flex items-center justify-center py-xxl"><span className="material-symbols-outlined text-[48px] text-primary animate-spin">sync</span></div>}><CustomersContent /></Suspense>;
}
