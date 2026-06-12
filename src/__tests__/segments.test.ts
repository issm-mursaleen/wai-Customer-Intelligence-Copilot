import { describe, it, expect } from "vitest";
import { assignSegment } from "../lib/engine/segments";

describe("assignSegment", () => {
  it("returns 'At Risk' when churn risk >= 70", () => {
    expect(assignSegment({ valueScore: 80, engagementScore: 70, activityScore: 60, tenureMonths: 48, churnRisk: 75 })).toBe("At Risk");
  });

  it("returns 'At Risk' when activity score <= 10", () => {
    expect(assignSegment({ valueScore: 80, engagementScore: 70, activityScore: 5, tenureMonths: 48, churnRisk: 30 })).toBe("At Risk");
  });

  it("returns 'High Value Active' for high value and engagement", () => {
    expect(assignSegment({ valueScore: 80, engagementScore: 70, activityScore: 50, tenureMonths: 48, churnRisk: 20 })).toBe("High Value Active");
  });

  it("returns 'High Value Passive' for high value but low engagement", () => {
    expect(assignSegment({ valueScore: 80, engagementScore: 40, activityScore: 50, tenureMonths: 48, churnRisk: 20 })).toBe("High Value Passive");
  });

  it("returns 'Loyal' for long tenure and moderate engagement", () => {
    expect(assignSegment({ valueScore: 50, engagementScore: 60, activityScore: 50, tenureMonths: 48, churnRisk: 20 })).toBe("Loyal");
  });

  it("returns 'New Customer' for tenure < 6 months", () => {
    expect(assignSegment({ valueScore: 50, engagementScore: 60, activityScore: 50, tenureMonths: 3, churnRisk: 20 })).toBe("New Customer");
  });

  it("returns 'Growth Potential' for moderate value and engagement", () => {
    expect(assignSegment({ valueScore: 50, engagementScore: 60, activityScore: 50, tenureMonths: 24, churnRisk: 20 })).toBe("Growth Potential");
  });

  it("returns 'Low Engagement' for low engagement score", () => {
    expect(assignSegment({ valueScore: 30, engagementScore: 20, activityScore: 50, tenureMonths: 24, churnRisk: 20 })).toBe("Low Engagement");
  });

  it("returns 'Standard' for mid scores", () => {
    expect(assignSegment({ valueScore: 30, engagementScore: 40, activityScore: 50, tenureMonths: 24, churnRisk: 20 })).toBe("Standard");
  });
});
