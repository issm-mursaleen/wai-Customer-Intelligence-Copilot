// Product catalogue and recommendation logic

export const PRODUCTS = [
  "Basic Current Account",
  "Premium Current Account",
  "Savings Account",
  "High-Yield Savings Account",
  "Standard Credit Card",
  "Platinum Credit Card",
  "Personal Loan",
  "Auto Loan",
  "Mortgage",
  "Home Insurance",
  "Travel Insurance",
  "Life Insurance",
  "Investment Account",
  "Retirement Plan",
  "Business Account",
];

// upsell paths: from → to
const UPSELL_PATHS: [string, string][] = [
  ["Basic Current Account", "Premium Current Account"],
  ["Savings Account", "High-Yield Savings Account"],
  ["Standard Credit Card", "Platinum Credit Card"],
  ["Home Insurance", "Life Insurance"],
  ["Travel Insurance", "Life Insurance"],
];

// cross-sell pairs: if holds A → recommend B
const CROSS_SELL_PATHS: [string, string][] = [
  ["Standard Credit Card", "Travel Insurance"],
  ["Platinum Credit Card", "Travel Insurance"],
  ["Mortgage", "Home Insurance"],
  ["Savings Account", "Investment Account"],
  ["High-Yield Savings Account", "Investment Account"],
  ["Basic Current Account", "Standard Credit Card"],
  ["Premium Current Account", "Standard Credit Card"],
  ["Premium Current Account", "Platinum Credit Card"],
  ["Auto Loan", "Home Insurance"],
  ["Investment Account", "Retirement Plan"],
  ["Business Account", "Personal Loan"],
];

export interface RecommendationResult {
  type: "upsell" | "cross-sell";
  product: string;
  rationale: string;
  compatibility: number; // 0–100
  estimatedValue: number;
}

export function buildRecommendation(
  held: string[],
  valueScore: number,
  engagementScore: number
): RecommendationResult | null {
  const heldSet = new Set(held.map((p) => p.toLowerCase().trim()));

  // Try upsell first
  for (const [from, to] of UPSELL_PATHS) {
    if (heldSet.has(from.toLowerCase()) && !heldSet.has(to.toLowerCase())) {
      const compat = Math.round((valueScore * 0.6 + engagementScore * 0.4));
      return {
        type: "upsell",
        product: to,
        rationale: buildUpsellRationale(from, to, valueScore, engagementScore, held),
        compatibility: compat,
        estimatedValue: estimateOpportunity(to, valueScore),
      };
    }
  }

  // Try cross-sell
  for (const [from, to] of CROSS_SELL_PATHS) {
    if (heldSet.has(from.toLowerCase()) && !heldSet.has(to.toLowerCase())) {
      const compat = Math.round((engagementScore * 0.5 + valueScore * 0.5));
      return {
        type: "cross-sell",
        product: to,
        rationale: buildCrossSellRationale(from, to, valueScore, engagementScore, held),
        compatibility: compat,
        estimatedValue: estimateOpportunity(to, valueScore),
      };
    }
  }

  // Generic recommendation for customers with no matching path
  if (held.length === 0 || !heldSet.has("savings account")) {
    const compat = Math.round(engagementScore * 0.7);
    return {
      type: "cross-sell",
      product: "Savings Account",
      rationale: `This customer does not currently hold a savings product. Given their ${valueScore >= 50 ? "strong" : "moderate"} value profile, a Savings Account would deepen the relationship and improve product attachment.`,
      compatibility: compat,
      estimatedValue: estimateOpportunity("Savings Account", valueScore),
    };
  }

  return null;
}

function buildUpsellRationale(from: string, to: string, vScore: number, eScore: number, held: string[]): string {
  const vDesc = vScore >= 70 ? "high-value" : vScore >= 45 ? "mid-value" : "developing";
  const eDesc = eScore >= 65 ? "highly engaged" : eScore >= 40 ? "moderately engaged" : "less active";
  return `This customer is ${vDesc} and ${eDesc}, currently holding a ${from}. An upgrade to ${to} aligns with their usage patterns and would increase their product value and relationship depth.`;
}

function buildCrossSellRationale(from: string, to: string, vScore: number, eScore: number, held: string[]): string {
  const productCount = held.length;
  const attachDesc = productCount >= 3 ? "strong" : productCount >= 2 ? "moderate" : "limited";
  return `This customer holds a ${from} and has ${attachDesc} product attachment (${productCount} product${productCount !== 1 ? "s" : ""}). Adding a ${to} would complement their existing holdings, diversify their relationship, and increase lifetime value.`;
}

function estimateOpportunity(product: string, valueScore: number): number {
  const baseValues: Record<string, number> = {
    "Platinum Credit Card": 1200,
    "High-Yield Savings Account": 800,
    "Premium Current Account": 600,
    "Mortgage": 5000,
    "Investment Account": 3000,
    "Retirement Plan": 2500,
    "Home Insurance": 900,
    "Life Insurance": 1100,
    "Travel Insurance": 400,
    "Personal Loan": 1500,
    "Auto Loan": 1800,
    "Standard Credit Card": 700,
    "Savings Account": 500,
    "Business Account": 2000,
    "Basic Current Account": 300,
  };
  const base = baseValues[product] ?? 500;
  return Math.round(base * (0.5 + (valueScore / 100) * 1.0));
}
