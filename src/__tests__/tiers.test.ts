import { describe, it, expect } from "vitest";
import { assignValueTier } from "../lib/engine/tiers";

describe("assignValueTier", () => {
  const scores = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]; // 10 customers

  it("assigns Platinum to top 10% (score 100 at index 9)", () => {
    expect(assignValueTier(9, scores)).toBe("Platinum");
  });

  it("assigns Gold to 10–30% range", () => {
    // index 8 = score 90, rank position = 1/10 = 0.10 → Gold
    expect(assignValueTier(8, scores)).toBe("Gold");
  });

  it("assigns Silver to middle range", () => {
    // index 4 = score 50, rank 5/10 = 0.50 → Silver
    expect(assignValueTier(4, scores)).toBe("Silver");
  });

  it("assigns Bronze to bottom 30%", () => {
    // index 0 = score 10, rank 0/10 = 0 → Platinum boundary edge
    // index 1 = score 20, rank 1/10 = 0.10 → Gold boundary edge
    // index 2 = score 30, rank 2/10 = 0.20 → Gold
    // lowest actual Bronze: index 0 where rank=0 → Platinum, so use larger dataset
    const s2 = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100]; // 20 items
    // Bottom 30% = bottom 6 items (indices 0–5 = scores 5,10,15,20,25,30)
    expect(assignValueTier(0, s2)).toBe("Bronze");
    expect(assignValueTier(2, s2)).toBe("Bronze");
  });

  it("handles single-customer dataset without crashing", () => {
    const tier = assignValueTier(0, [75]);
    expect(["Platinum", "Gold", "Silver", "Bronze"]).toContain(tier);
  });
});
