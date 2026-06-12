export interface SegmentInput {
  valueScore: number;
  engagementScore: number;
  activityScore: number;
  tenureMonths: number;
  churnRisk: number;
}

export function assignSegment(s: SegmentInput): string {
  const { valueScore, engagementScore, activityScore, tenureMonths, churnRisk } = s;

  if (churnRisk >= 70 || activityScore <= 10) return "At Risk";
  if (valueScore >= 70 && engagementScore >= 60) return "High Value Active";
  if (valueScore >= 70 && engagementScore < 60) return "High Value Passive";
  if (tenureMonths >= 36 && engagementScore >= 50) return "Loyal";
  if (tenureMonths < 6) return "New Customer";
  if (valueScore >= 40 && engagementScore >= 55) return "Growth Potential";
  if (engagementScore < 35) return "Low Engagement";
  return "Standard";
}
