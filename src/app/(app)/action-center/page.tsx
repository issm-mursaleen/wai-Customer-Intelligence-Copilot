"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency, cn } from "@/lib/utils";

interface ACCustomer {
  id: string;
  customerId: string;
  customerName: string;
  preferredChannel: string;
  productsHeld: string[];
  alreadyContacted: boolean;
  intelligence: {
    segment: string;
    valueTier: string;
    purchaseProbability: number;
    churnRisk: number;
    upsellProduct: string | null;
    crossSellProduct: string | null;
    upsellRationale: string | null;
    crossSellRationale: string | null;
    estimatedOpportunity: number;
    nextBestAction: string;
  };
}

interface FilterOptions { products: string[]; segments: string[]; }

const TIER_CHIPS: Record<string, string> = {
  Platinum: "bg-tertiary-fixed text-on-tertiary-fixed border-tertiary/20 shadow-sm",
  Gold: "bg-secondary-fixed text-on-secondary-fixed border-secondary/20 shadow-sm",
  Silver: "bg-surface-container text-on-surface-variant border-outline-variant",
  Bronze: "bg-primary-fixed text-on-primary-fixed border-primary/20",
};

export default function ActionCenterPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<ACCustomer[]>([]);
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({ products: [], segments: [] });
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sentCount, setSentCount] = useState(0);

  // Filters
  const [minProb, setMinProb] = useState(60);
  const [maxChurn, setMaxChurn] = useState(100);
  const [segment, setSegment] = useState("");
  const [product, setProduct] = useState("");

  // Selection
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showConfirm, setShowConfirm] = useState(false);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      minProb: String(minProb),
      maxChurn: String(maxChurn),
      ...(segment && { segment }),
      ...(product && { product }),
    });
    const res = await fetch(`/api/action-center?${params}`);
    const data = await res.json() as { customers: ACCustomer[]; filterOptions: FilterOptions };
    setCustomers(data.customers ?? []);
    setFilterOptions(data.filterOptions ?? { products: [], segments: [] });
    setSelected(new Set());
    setLoading(false);
  }, [minProb, maxChurn, segment, product]);

  useEffect(() => { void fetchCustomers(); }, [fetchCustomers]);

  function toggleAll() {
    if (selected.size === customers.length) setSelected(new Set());
    else setSelected(new Set(customers.map((c) => c.id)));
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  async function sendBulk() {
    setSending(true);
    const targets = customers
      .filter((c) => selected.has(c.id))
      .map((c) => ({
        customerId: c.id,
        product: c.intelligence.upsellProduct ?? c.intelligence.crossSellProduct ?? "our services",
        rationale: c.intelligence.upsellRationale ?? c.intelligence.crossSellRationale ?? "",
      }));

    const res = await fetch("/api/outreach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bulk: targets }),
    });
    if (res.ok) {
      const data = await res.json() as { results: { duplicate: boolean }[] };
      setSentCount(data.results.filter((r) => !r.duplicate).length);
      setShowConfirm(false);
      await fetchCustomers();
    }
    setSending(false);
  }

  const totalOpportunity = customers
    .filter((c) => selected.has(c.id))
    .reduce((s, c) => s + c.intelligence.estimatedOpportunity, 0);

  return (
    <div className="space-y-xl">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
        <div>
          <h2 className="text-headline-lg font-bold text-on-surface tracking-tight">Action Center</h2>
          <p className="text-body-md text-on-surface-variant mt-1">Configure threshold intelligence values to automate personalized client campaigns.</p>
        </div>
        
        {sentCount > 0 && (
          <div className="flex items-center gap-2.5 px-lg py-2.5 bg-green-500/10 border border-green-500/25 text-green-700 rounded-xl shadow-sm self-start sm:self-center">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            <span className="text-body-md font-bold">{sentCount} Campaign Dispatched</span>
          </div>
        )}
      </div>

      {/* Threshold Filters Panel */}
      <div className="glass-card rounded-xl p-lg border border-outline-variant/60 shadow-sm space-y-md bg-white">
        <h3 className="text-title-md font-bold text-on-surface mb-sm">Target Threshold Parameters</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
          <div>
            <label className="text-label-sm text-on-surface-variant font-bold uppercase tracking-wider block mb-2">
              Min. Purchase Prob.: <span className="font-bold text-primary">{minProb}%</span>
            </label>
            <input 
              type="range" 
              min={0} 
              max={100} 
              step={5} 
              value={minProb}
              onChange={(e) => setMinProb(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer" 
            />
          </div>
          
          <div>
            <label className="text-label-sm text-on-surface-variant font-bold uppercase tracking-wider block mb-2">
              Max. Churn Risk: <span className="font-bold text-error">{maxChurn}%</span>
            </label>
            <input 
              type="range" 
              min={0} 
              max={100} 
              step={5} 
              value={maxChurn}
              onChange={(e) => setMaxChurn(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer" 
            />
          </div>
          
          <div>
            <label className="text-label-sm text-on-surface-variant font-bold uppercase tracking-wider block mb-2">Client Segment</label>
            <select 
              value={segment} 
              onChange={(e) => setSegment(e.target.value)}
              className="w-full border border-outline-variant px-md py-2.5 rounded-xl text-body-md bg-surface-container-low text-on-surface focus:outline-none focus:ring-1 focus:ring-primary/45 custom-select"
            >
              <option value="">All Segments</option>
              {filterOptions.segments.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          
          <div>
            <label className="text-label-sm text-on-surface-variant font-bold uppercase tracking-wider block mb-2">Target Product</label>
            <select 
              value={product} 
              onChange={(e) => setProduct(e.target.value)}
              className="w-full border border-outline-variant px-md py-2.5 rounded-xl text-body-md bg-surface-container-low text-on-surface focus:outline-none focus:ring-1 focus:ring-primary/45 custom-select"
            >
              <option value="">All Products</option>
              {filterOptions.products.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="glass-card rounded-xl p-md border border-outline-variant/60 flex flex-wrap justify-between items-center gap-md shadow-sm bg-white">
        <div className="flex items-center gap-lg">
          <button 
            onClick={toggleAll} 
            className="flex items-center gap-2.5 text-body-md text-on-surface-variant hover:text-on-surface transition-colors font-semibold"
          >
            <span className="material-symbols-outlined text-[20px] text-primary">
              {selected.size === customers.length && customers.length > 0 ? "check_box" : "check_box_outline_blank"}
            </span>
            <span>{selected.size > 0 ? `${selected.size} selected` : "Select all matching"}</span>
          </button>
          
          {selected.size > 0 && (
            <span className="text-label-sm font-bold text-secondary uppercase tracking-wider bg-secondary-fixed/50 px-2.5 py-1 rounded-md border border-secondary/20 shadow-sm">
              {formatCurrency(totalOpportunity, "compact")} pipeline
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-lg">
          <p className="text-body-md text-on-surface-variant font-medium">{loading ? "Filtering records…" : `${customers.length} matches`}</p>
          {selected.size > 0 && (
            <button
              onClick={() => setShowConfirm(true)}
              className="px-xl py-2.5 bg-primary text-white font-bold rounded-xl flex items-center gap-2 hover:bg-primary-container active:scale-[0.98] transition-all shadow-md"
            >
              <span className="material-symbols-outlined text-[18px]">send</span>
              <span>Draft Outreach ({selected.size})</span>
            </button>
          )}
        </div>
      </div>

      {/* Customer List Table */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-xxl gap-md min-h-[300px]">
          <span className="material-symbols-outlined text-[48px] text-primary animate-spin">sync</span>
          <p className="text-body-md text-on-surface-variant font-medium">Scanning target thresholds…</p>
        </div>
      ) : customers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-xxl gap-md text-center min-h-[300px] glass-card rounded-xl border border-outline-variant/60 bg-white">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">filter_alt_off</span>
          <div>
            <p className="text-body-lg font-bold text-on-surface">No target profiles match</p>
            <p className="text-body-md text-on-surface-variant mt-1">Lower the minimum probability or raise the maximum churn threshold.</p>
          </div>
        </div>
      ) : (
        <div className="glass-card border border-outline-variant rounded-xl shadow-sm overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="w-12 px-md py-sm" />
                  <th className="px-md py-sm text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Customer Profile</th>
                  <th className="px-md py-sm text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Segment & Tier</th>
                  <th className="px-md py-sm text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Target Recommendation</th>
                  <th className="px-md py-sm text-[11px] font-bold text-on-surface-variant uppercase tracking-wider text-right">Prob.</th>
                  <th className="px-md py-sm text-[11px] font-bold text-on-surface-variant uppercase tracking-wider text-right">Churn</th>
                  <th className="px-md py-sm text-[11px] font-bold text-on-surface-variant uppercase tracking-wider text-right">Est. Opportunity</th>
                  <th className="px-md py-sm text-[11px] font-bold text-on-surface-variant uppercase tracking-wider" />
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {customers.map((c, idx) => (
                  <tr key={c.id} className={cn("hover:bg-surface-container-low/30 transition-colors", idx % 2 === 1 && "bg-surface-container-low/10")}>
                    <td className="px-md py-sm">
                      <input 
                        type="checkbox" 
                        checked={selected.has(c.id)} 
                        onChange={() => toggle(c.id)}
                        className="w-4 h-4 accent-primary border border-outline-variant rounded-md cursor-pointer" 
                      />
                    </td>
                    <td className="px-md py-sm">
                      <div>
                        <p className="text-body-md font-bold text-on-surface">{c.customerName}</p>
                        <p className="text-[10px] text-on-surface-variant font-mono mt-0.5">{c.customerId.slice(0, 10)}… · {c.preferredChannel}</p>
                      </div>
                      {c.alreadyContacted && (
                        <span className="text-[10px] font-bold text-secondary flex items-center gap-1 mt-1">
                          <span className="material-symbols-outlined text-[12px]">check_circle</span> Contacted
                        </span>
                      )}
                    </td>
                    <td className="px-md py-sm">
                      <p className="text-body-md font-semibold text-on-surface">{c.intelligence.segment}</p>
                      <span className={cn("text-[9px] font-bold px-1.5 py-0.5 rounded-md border uppercase tracking-wider shadow-sm", TIER_CHIPS[c.intelligence.valueTier] ?? "")}>
                        {c.intelligence.valueTier}
                      </span>
                    </td>
                    <td className="px-md py-sm max-w-xs">
                      <p className="text-body-md font-bold text-on-surface">{c.intelligence.upsellProduct ?? c.intelligence.crossSellProduct ?? "—"}</p>
                      <p className="text-[11px] text-on-surface-variant truncate mt-0.5 font-medium">{c.intelligence.upsellRationale ?? c.intelligence.crossSellRationale ?? ""}</p>
                    </td>
                    <td className="px-md py-sm text-right">
                      <span className="text-body-md font-bold text-primary">{Math.round(c.intelligence.purchaseProbability)}%</span>
                    </td>
                    <td className="px-md py-sm text-right">
                      <span className={cn("text-body-md font-bold", c.intelligence.churnRisk >= 70 ? "text-error" : c.intelligence.churnRisk >= 40 ? "text-orange-600" : "text-green-600")}>
                        {Math.round(c.intelligence.churnRisk)}%
                      </span>
                    </td>
                    <td className="px-md py-sm text-right">
                      <span className="text-body-md font-bold text-secondary font-title">{formatCurrency(c.intelligence.estimatedOpportunity, "compact")}</span>
                    </td>
                    <td className="px-md py-sm">
                      <button 
                        onClick={() => router.push(`/customers/${c.id}`)} 
                        className="text-primary hover:text-primary-container transition-colors text-label-sm font-bold flex items-center gap-1"
                      >
                        Profile <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Confirmation Bottom Drawer Overlay */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-end justify-center backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white rounded-t-3xl border-t border-outline-variant w-full max-w-2xl p-xl shadow-2xl space-y-lg animate-[slideUp_0.3s_cubic-bezier(0.16,1,0.3,1)]">
            
            {/* Header */}
            <div className="flex justify-between items-start pb-sm border-b border-outline-variant">
              <div>
                <h3 className="text-title-lg font-bold text-on-surface">Dispatch Personalized Campaign</h3>
                <p className="text-body-md text-on-surface-variant mt-1">
                  Drafting outreach streams for <span className="font-bold text-on-surface">{selected.size} clients</span>.
                </p>
              </div>
              <button 
                onClick={() => setShowConfirm(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Campaign Summary KPI Grid */}
            <div className="grid grid-cols-2 gap-md">
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-md shadow-sm">
                <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider block mb-1">Target Dispatch Size</span>
                <p className="text-2xl font-title font-bold text-on-surface">{selected.size} Clients</p>
              </div>
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-md shadow-sm">
                <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider block mb-1">Pipeline Impact</span>
                <p className="text-2xl font-title font-bold text-secondary">{formatCurrency(totalOpportunity)}</p>
              </div>
            </div>

            {/* List */}
            <div className="space-y-sm">
              <p className="text-label-sm text-on-surface-variant font-bold uppercase tracking-wider">Preview Selected Cohort</p>
              <ul className="divide-y divide-outline-variant border border-outline-variant rounded-xl max-h-40 overflow-y-auto bg-surface-container-low p-1">
                {customers.filter((c) => selected.has(c.id)).map((c) => (
                  <li key={c.id} className="flex items-center justify-between text-body-md py-2 px-3 hover:bg-surface-container transition-colors">
                    <span className="font-bold text-on-surface">{c.customerName}</span>
                    <span className="text-primary font-bold text-xs bg-primary/10 border border-primary/20 px-2.5 py-0.5 rounded-md">
                      {c.intelligence.upsellProduct ?? c.intelligence.crossSellProduct ?? "Outreach"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Form actions */}
            <div className="flex gap-md pt-md border-t border-outline-variant">
              <button 
                onClick={() => setShowConfirm(false)} 
                className="flex-1 py-3 border border-outline-variant rounded-xl text-body-md font-bold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-all shadow-sm"
              >
                Cancel Setup
              </button>
              
              <button 
                onClick={sendBulk} 
                disabled={sending} 
                className="flex-1 py-3 bg-primary text-white rounded-xl text-body-md font-bold hover:bg-primary-container active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all shadow-md"
              >
                {sending ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-[18px]">sync</span>
                    <span>Dispatching…</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">send</span>
                    <span>Confirm & Launch</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
