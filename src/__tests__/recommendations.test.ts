import { describe, it, expect } from "vitest";
import { buildRecommendation } from "../lib/engine/recommendations";

describe("buildRecommendation", () => {
  it("returns an upsell when customer holds Basic Current Account", () => {
    const result = buildRecommendation(["Basic Current Account"], 80, 70);
    expect(result).not.toBeNull();
    expect(result?.type).toBe("upsell");
    expect(result?.product).toBe("Premium Current Account");
  });

  it("returns a cross-sell when customer holds Standard Credit Card", () => {
    // Standard Credit Card upsell is to Platinum CC; but they already hold it
    const result = buildRecommendation(["Standard Credit Card", "Platinum Credit Card"], 60, 55);
    // Should cross-sell Travel Insurance
    expect(result).not.toBeNull();
    expect(result?.product).toBe("Travel Insurance");
  });

  it("never recommends a product the customer already holds", () => {
    const all = ["Basic Current Account", "Premium Current Account", "Savings Account", "High-Yield Savings Account",
      "Standard Credit Card", "Platinum Credit Card", "Personal Loan", "Auto Loan", "Mortgage",
      "Home Insurance", "Travel Insurance", "Life Insurance", "Investment Account", "Retirement Plan", "Business Account"];
    const result = buildRecommendation(all, 80, 80);
    // All products held — generic fallback should still not recommend a held product
    if (result !== null) {
      expect(all.map((p) => p.toLowerCase())).not.toContain(result.product.toLowerCase());
    }
  });

  it("returns a result with a rationale string", () => {
    const result = buildRecommendation(["Mortgage"], 70, 65);
    expect(typeof result?.rationale).toBe("string");
    expect((result?.rationale?.length ?? 0)).toBeGreaterThan(20);
  });

  it("estimatedOpportunity scales with value score", () => {
    const low = buildRecommendation(["Basic Current Account"], 10, 50);
    const high = buildRecommendation(["Basic Current Account"], 90, 50);
    expect((high?.estimatedValue ?? 0)).toBeGreaterThan((low?.estimatedValue ?? 0));
  });
});
