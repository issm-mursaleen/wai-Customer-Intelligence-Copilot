"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { cn, formatCurrency, formatPercent } from "@/lib/utils";
import { format, differenceInYears } from "date-fns";

interface CustomerDetail {
  id: string; customerId: string; customerName: string; dateOfBirth: string | null;
  preferredChannel: string; productsHeld: string[]; tenureMonths: number;
  balance: number; annualSpend: number; customerValue: number;
  lastActivityDate: string | null; transactionFreq: number; complaintCount: number;
  profilePic?: string | null;
  intelligence: {
    segment: string; valueTier: string;
    valueScore: number; engagementScore: number; activityScore: number;
    purchaseProbability: number; churnRisk: number;
    upsellProduct: string | null; crossSellProduct: string | null;
    nextBestAction: string; estimatedOpportunity: number;
    upsellRationale: string | null; crossSellRationale: string | null;
    churnRationale: string;
  } | null;
}

const TIER_CHIPS: Record<string, string> = {
  Platinum: "bg-tertiary-fixed text-on-tertiary-fixed border-tertiary/20 shadow-sm",
  Gold: "bg-secondary-fixed text-on-secondary-fixed border-secondary/20 shadow-sm",
  Silver: "bg-surface-container text-on-surface-variant border-outline-variant",
  Bronze: "bg-primary-fixed text-on-primary-fixed border-primary/20",
};

function ScoreGauge({ label, value, colorClasses = "from-primary to-primary-container" }: { label: string; value: number; colorClasses?: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center text-body-md font-medium">
        <span className="text-on-surface-variant">{label}</span>
        <span className="font-bold text-on-surface font-title text-[15px]">{Math.round(value)}</span>
      </div>
      <div className="h-2.5 bg-surface-container-low border border-outline-variant/60 rounded-full overflow-hidden">
        <div className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-500", colorClasses)} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

const getPositiveColor = (val: number) => {
  if (val >= 70) return "from-green-500 to-green-300";
  if (val >= 40) return "from-yellow-500 to-yellow-300";
  return "from-error to-red-400";
};

const getNegativeColor = (val: number) => {
  if (val >= 70) return "from-error to-red-400";
  if (val >= 40) return "from-yellow-500 to-yellow-300";
  return "from-green-500 to-green-300";
};

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sentMsg, setSentMsg] = useState("");

  useEffect(() => {
    fetch(`/api/customers/${id}`)
      .then((r) => r.json())
      .then((d) => { setCustomer(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  async function sendOutreach() {
    if (!customer) return;
    setSending(true);
    const product = customer.intelligence?.upsellProduct ?? customer.intelligence?.crossSellProduct ?? "our services";
    const res = await fetch("/api/outreach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId: customer.id, product, rationale: customer.intelligence?.upsellRationale ?? customer.intelligence?.crossSellRationale ?? "" }),
    });
    if (res.ok) {
      setSentMsg("Outreach generated successfully! Transitioning to communications deck…");
      const data = await res.json() as { ok: boolean; results?: { conversationId: string }[] };
      const convId = data.results?.[0]?.conversationId;
      if (convId) {
        setTimeout(() => router.push(`/outreach?conv=${convId}`), 1500);
      } else {
        setTimeout(() => router.push("/outreach"), 1500);
      }
    } else {
      setSentMsg("Failed to dispatch outreach. Verify connectivity and try again.");
    }
    setSending(false);
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-xxl gap-md min-h-[400px]">
        <span className="material-symbols-outlined text-[48px] text-primary animate-spin">sync</span>
        <p className="text-body-md text-on-surface-variant font-medium">Resolving profile attributes…</p>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center py-xxl gap-md min-h-[400px] glass-card border border-outline-variant rounded-xl bg-white">
        <span className="material-symbols-outlined text-[48px] text-error">person_off</span>
        <p className="text-body-lg font-bold text-on-surface">Record ID not resolved</p>
        <button onClick={() => router.back()} className="text-primary font-bold hover:underline">Return to catalog</button>
      </div>
    );
  }

  const intel = customer.intelligence;
  const age = customer.dateOfBirth ? differenceInYears(new Date(), new Date(customer.dateOfBirth)) : null;

  return (
    <div className="space-y-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-md">
        <div className="flex items-center gap-md">
          <button 
            onClick={() => router.back()} 
            className="w-10 h-10 border border-outline-variant rounded-xl flex items-center justify-center bg-white hover:bg-surface-container-low transition-colors text-primary shadow-sm shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </button>
          
          {/* Profile Picture */}
          {customer.profilePic ? (
            <img
              src={customer.profilePic}
              alt={customer.customerName}
              className="w-14 h-14 rounded-full object-cover shadow-sm border border-outline-variant/30 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center text-headline-sm font-bold shadow-sm shrink-0">
              {customer.customerName.charAt(0).toUpperCase()}
            </div>
          )}
          
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-headline-lg font-bold text-on-surface tracking-tight leading-none">{customer.customerName}</h2>
              {intel && (
                <span className={cn("px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border", TIER_CHIPS[intel.valueTier] ?? "")}>
                  {intel.valueTier}
                </span>
              )}
            </div>
            <p className="text-body-md text-on-surface-variant mt-1.5">{customer.customerId} · {intel?.segment}</p>
          </div>
        </div>

        <button
          onClick={sendOutreach}
          disabled={sending}
          className="px-xl py-3 bg-primary text-white hover:bg-primary-container rounded-xl flex items-center justify-center gap-2 transition-all shadow-md font-bold self-start sm:self-center disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">send</span>
          <span>{sending ? "Dispatching…" : "Initiate Outreach"}</span>
        </button>
      </div>

      {sentMsg && (
        <div className={cn(
          "flex items-center gap-2.5 p-md border rounded-xl text-body-md shadow-sm",
          sentMsg.includes("Failed") 
            ? "bg-error-container text-on-error-container border-error/25" 
            : "bg-green-500/10 border-green-500/25 text-green-800"
        )}>
          <span className="material-symbols-outlined text-[20px]">
            {sentMsg.includes("Failed") ? "error" : "check_circle"}
          </span> 
          <span>{sentMsg}</span>
        </div>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-12 gap-lg">
        
        {/* Left Column: Attributes & Assets */}
        <div className="col-span-12 lg:col-span-7 space-y-lg">
          
          {/* Metadata Cards */}
          <div className="glass-card border border-outline-variant rounded-xl p-lg shadow-sm bg-white">
            <h3 className="text-title-md font-bold text-on-surface mb-lg">Customer Attributes</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-md">
              {[
                ["Age", age ? `${age} years` : "—"],
                ["Preferred Channel", customer.preferredChannel],
                ["Tenure Length", `${customer.tenureMonths} months`],
                ["Current Balance", formatCurrency(customer.balance)],
                ["Annualized Spend", formatCurrency(customer.annualSpend)],
                ["Customer Lifetime Value", formatCurrency(customer.customerValue)],
                ["Monthly Tx Freq", `${customer.transactionFreq}/mo`],
                ["Complaints Filed", customer.complaintCount],
                ["Last Activity Date", customer.lastActivityDate ? format(new Date(customer.lastActivityDate), "dd MMM yyyy") : "—"],
              ].map(([label, val]) => (
                <div key={String(label)} className="bg-surface-container-low border border-outline-variant/40 rounded-xl p-md">
                  <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider mb-1">{label}</p>
                  <p className="text-body-md font-bold text-on-surface font-title">{String(val)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Asset holdings */}
          <div className="glass-card border border-outline-variant rounded-xl p-lg shadow-sm bg-white">
            <h3 className="text-title-md font-bold text-on-surface mb-lg">Active Holdings ({customer.productsHeld.length})</h3>
            <div className="flex flex-wrap gap-2.5">
              {customer.productsHeld.length > 0
                ? customer.productsHeld.map((p) => (
                    <span key={p} className="px-lg py-2 bg-surface-container-low border border-outline-variant/60 rounded-xl text-body-md font-bold text-on-surface">{p}</span>
                  ))
                : <p className="text-body-md text-on-surface-variant/45 italic">No recorded products</p>}
            </div>
          </div>

          {/* Churn Narrative card */}
          {intel && (
            <div className={cn(
              "rounded-xl p-lg shadow-sm border transition-colors bg-white", 
              intel.churnRisk >= 70 
                ? "bg-error-container/20 border-error/25 shadow-sm" 
                : "glass-card border-outline-variant"
            )}>
              <div className="flex items-center gap-2 mb-md pb-sm border-b border-outline-variant">
                <span className={cn("material-symbols-outlined", intel.churnRisk >= 70 ? "text-error" : "text-on-surface-variant")}>
                  {intel.churnRisk >= 70 ? "warning" : "info"}
                </span>
                <h3 className="text-title-md font-bold text-on-surface">Churn Churn Analysis</h3>
                <span className={cn(
                  "ml-auto px-2.5 py-0.5 rounded-md text-[10px] font-bold border", 
                  intel.churnRisk >= 70 ? "bg-error text-white border-error/25 shadow-sm" : 
                  intel.churnRisk >= 40 ? "bg-orange-100 text-orange-800 border-orange-200" : 
                  "bg-green-105 text-green-800 border-green-200"
                )}>
                  {Math.round(intel.churnRisk)}% risk index
                </span>
              </div>
              <p className="text-body-md text-on-surface-variant leading-relaxed font-medium">{intel.churnRationale}</p>
            </div>
          )}
        </div>

        {/* Right Column: Analytics & Opportunities */}
        <div className="col-span-12 lg:col-span-5 space-y-lg">
          
          {/* Gauges */}
          {intel && (
            <div className="glass-card border border-outline-variant rounded-xl p-lg shadow-sm bg-white">
              <h3 className="text-title-md font-bold text-on-surface mb-lg">Scoring Gauges</h3>
              <div className="space-y-md">
                <ScoreGauge label="Purchase Probability" value={intel.purchaseProbability} colorClasses={getPositiveColor(intel.purchaseProbability)} />
                <ScoreGauge label="Churn Risk" value={intel.churnRisk} colorClasses={getNegativeColor(intel.churnRisk)} />
                <ScoreGauge label="Value Index Score" value={intel.valueScore} colorClasses={getPositiveColor(intel.valueScore)} />
                <ScoreGauge label="Engagement Score" value={intel.engagementScore} colorClasses={getPositiveColor(intel.engagementScore)} />
                <ScoreGauge label="Inactivity Rating" value={intel.activityScore} colorClasses={getNegativeColor(intel.activityScore)} />
              </div>
            </div>
          )}

          {/* Upsell recommendation */}
          {intel?.upsellProduct && (
            <div className="ai-insight-border rounded-xl p-lg shadow-sm relative overflow-hidden group bg-white">
              <div className="absolute -top-10 -right-10 w-24 h-24 bg-gradient-to-br from-tertiary/10 to-transparent rounded-full blur-2xl opacity-10" />
              <div className="flex items-center gap-2 mb-md">
                <span className="material-symbols-outlined text-tertiary text-[20px]">trending_up</span>
                <h3 className="text-title-md font-bold text-tertiary uppercase tracking-wider text-[11px]">Upsell Recommendation</h3>
              </div>
              <p className="text-title-md font-bold text-on-surface mb-2">{intel.upsellProduct}</p>
              <p className="text-body-md text-on-surface-variant leading-relaxed mb-lg font-medium">{intel.upsellRationale}</p>
              
              <div className="flex justify-between items-center text-label-md pt-md border-t border-outline-variant">
                <span className="text-on-surface-variant">Estimated Value Impact</span>
                <span className="font-bold text-primary text-body-md font-title">{formatCurrency(intel.estimatedOpportunity)}</span>
              </div>
            </div>
          )}

          {/* Cross-sell recommendation */}
          {intel?.crossSellProduct && (
            <div className="ai-insight-border rounded-xl p-lg shadow-sm relative overflow-hidden group bg-white">
              <div className="absolute -top-10 -right-10 w-24 h-24 bg-gradient-to-br from-secondary/15 to-transparent rounded-full blur-2xl opacity-10" />
              <div className="flex items-center gap-2 mb-md">
                <span className="material-symbols-outlined text-secondary text-[20px]">swap_horiz</span>
                <h3 className="text-title-md font-bold text-secondary uppercase tracking-wider text-[11px]">Cross-Sell Recommendation</h3>
              </div>
              <p className="text-title-md font-bold text-on-surface mb-2">{intel.crossSellProduct}</p>
              <p className="text-body-md text-on-surface-variant leading-relaxed font-medium">{intel.crossSellRationale}</p>
            </div>
          )}

          {/* Next Best Action */}
          {intel && (
            <div className="bg-surface-container-low border border-outline-variant/60 rounded-xl p-lg">
              <div className="flex items-center gap-2 mb-2 pb-1">
                <span className="material-symbols-outlined text-primary text-[20px]">bolt</span>
                <h3 className="text-title-md font-bold text-on-surface">Next Best Action</h3>
              </div>
              <p className="text-body-md text-on-surface-variant leading-relaxed font-medium">{intel.nextBestAction}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
