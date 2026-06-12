import { prisma } from "@/lib/db";
import { clampScore } from "@/lib/utils";
import { differenceInDays } from "date-fns";
import type { Customer } from "@prisma/client";
import { assignSegment } from "./segments";
import { assignValueTier } from "./tiers";
import { buildRecommendation } from "./recommendations";
import { buildChurnRationale } from "./messages";

// ── Normalisation helpers ────────────────────────────────────────────────────

function minMaxNorm(values: number[], v: number): number {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) return 50;
  return ((v - min) / (max - min)) * 100;
}

function percentileRank(values: number[], v: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const below = sorted.filter((x) => x < v).length;
  return (below / sorted.length) * 100;
}

// ── Activity score from recency ──────────────────────────────────────────────

export function activityScore(lastActivity: Date | null): number {
  if (!lastActivity) return 30; // neutral fallback
  const days = differenceInDays(new Date(), lastActivity);
  if (days <= 30) return 100;
  if (days <= 60) return 85;
  if (days <= 90) return 70;
  if (days <= 180) return 45;
  if (days <= 365) return 20;
  return 5;
}

// ── Score computation (requires dataset-level normalization) ─────────────────

interface NormVectors {
  values: number[];
  spends: number[];
  tenures: number[];
  productCounts: number[];
  txFreqs: number[];
  complaints: number[];
  activityScores: number[];
}

function computeValueScore(c: Customer, nv: NormVectors): number {
  const products = JSON.parse(c.productsHeld || "[]") as string[];
  const valueNorm = minMaxNorm(nv.values, c.customerValue);
  const spendNorm = minMaxNorm(nv.spends, c.annualSpend);
  const tenureNorm = minMaxNorm(nv.tenures, c.tenureMonths);
  const productNorm = minMaxNorm(nv.productCounts, products.length);
  return clampScore(valueNorm * 0.45 + spendNorm * 0.30 + tenureNorm * 0.15 + productNorm * 0.10);
}

function computeEngagementScore(c: Customer, nv: NormVectors): number {
  const products = JSON.parse(c.productsHeld || "[]") as string[];
  const aScore = activityScore(c.lastActivityDate);
  const txNorm = minMaxNorm(nv.txFreqs, c.transactionFreq);
  const productNorm = minMaxNorm(nv.productCounts, products.length);
  // Inverse complaint: higher complaints → lower score
  const maxComplaint = Math.max(...nv.complaints, 1);
  const inverseComplaint = 100 - (c.complaintCount / maxComplaint) * 100;
  return clampScore(aScore * 0.35 + txNorm * 0.30 + productNorm * 0.20 + inverseComplaint * 0.15);
}

function computePurchaseProbability(valueScore: number, engScore: number, actScore: number, tenureNorm: number, recommendationCompat: number): number {
  return clampScore(
    engScore * 0.30 +
    valueScore * 0.25 +
    recommendationCompat * 0.20 +
    tenureNorm * 0.15 +
    actScore * 0.10
  );
}

function computeChurnRisk(c: Customer, nv: NormVectors, engScore: number): number {
  const aScore = activityScore(c.lastActivityDate);
  const inactivity = 100 - aScore; // high inactivity = high churn risk
  const lowEngagement = 100 - engScore;
  const maxComplaint = Math.max(...nv.complaints, 1);
  const complaintScore = (c.complaintCount / maxComplaint) * 100;
  const products = JSON.parse(c.productsHeld || "[]") as string[];
  const lowAttachment = 100 - minMaxNorm(nv.productCounts, products.length);
  const lowValue = 100 - minMaxNorm(nv.values, c.customerValue);
  return clampScore(
    inactivity * 0.40 +
    lowEngagement * 0.20 +
    complaintScore * 0.20 +
    lowAttachment * 0.10 +
    lowValue * 0.10
  );
}

// ── Main engine entry point ──────────────────────────────────────────────────

export async function runIntelligenceEngine(customers: Customer[]): Promise<void> {
  if (customers.length === 0) return;

  const products = customers.map((c) => (JSON.parse(c.productsHeld || "[]") as string[]).length);

  const nv: NormVectors = {
    values: customers.map((c) => c.customerValue),
    spends: customers.map((c) => c.annualSpend),
    tenures: customers.map((c) => c.tenureMonths),
    productCounts: products,
    txFreqs: customers.map((c) => c.transactionFreq),
    complaints: customers.map((c) => c.complaintCount),
    activityScores: customers.map((c) => activityScore(c.lastActivityDate)),
  };

  // Compute all value scores first (needed for tier assignment)
  const valuescores = customers.map((c) => computeValueScore(c, nv));

  const results = customers.map((c, i) => {
    const held = JSON.parse(c.productsHeld || "[]") as string[];
    const vScore = valuescores[i];
    const engScore = computeEngagementScore(c, nv);
    const aScore = activityScore(c.lastActivityDate);
    const tenureNorm = minMaxNorm(nv.tenures, c.tenureMonths);

    const rec = buildRecommendation(held, vScore, engScore);
    const recCompat = rec ? rec.compatibility : 50;

    const purchaseProb = computePurchaseProbability(vScore, engScore, aScore, tenureNorm, recCompat);
    const churnRisk = computeChurnRisk(c, nv, engScore);

    const segment = assignSegment({ valueScore: vScore, engagementScore: engScore, activityScore: aScore, tenureMonths: c.tenureMonths, churnRisk });
    const valueTier = assignValueTier(i, valuescores);

    const estimatedOpportunity = rec
      ? rec.estimatedValue * (purchaseProb / 100)
      : 0;

    return {
      customerId: c.id,
      valueScore: vScore,
      engagementScore: engScore,
      activityScore: aScore,
      purchaseProbability: purchaseProb,
      churnRisk,
      segment,
      valueTier,
      upsellProduct: rec?.type === "upsell" ? rec.product : null,
      crossSellProduct: rec?.type === "cross-sell" ? rec.product : null,
      nextBestAction: rec
        ? `Contact via ${c.preferredChannel} with ${rec.product} offer`
        : "Schedule relationship review",
      estimatedOpportunity,
      upsellRationale: rec?.type === "upsell" ? rec.rationale : null,
      crossSellRationale: rec?.type === "cross-sell" ? rec.rationale : null,
      churnRationale: buildChurnRationale(c, churnRisk, aScore),
    };
  });

  // Upsert all intelligence results
  await Promise.all(
    results.map((r) =>
      prisma.intelligenceResult.upsert({
        where: { customerId: r.customerId },
        create: r,
        update: r,
      })
    )
  );
}
