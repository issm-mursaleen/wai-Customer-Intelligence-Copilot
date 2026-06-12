import { describe, it, expect, vi } from "vitest";

// Mock @/lib/db so importing scoring.ts doesn't instantiate PrismaClient
vi.mock("@/lib/db", () => ({ prisma: {} }));
vi.mock("@prisma/client", () => ({ PrismaClient: vi.fn() }));

import { activityScore } from "../lib/engine/scoring";

describe("activityScore", () => {
  it("returns 100 for activity within 30 days", () => {
    const recent = new Date(Date.now() - 1000 * 60 * 60 * 24 * 10);
    expect(activityScore(recent)).toBe(100);
  });

  it("returns 85 for activity 31–60 days ago", () => {
    const d = new Date(Date.now() - 1000 * 60 * 60 * 24 * 45);
    expect(activityScore(d)).toBe(85);
  });

  it("returns 70 for activity 61–90 days ago", () => {
    const d = new Date(Date.now() - 1000 * 60 * 60 * 24 * 75);
    expect(activityScore(d)).toBe(70);
  });

  it("returns 45 for activity 91–180 days ago", () => {
    const d = new Date(Date.now() - 1000 * 60 * 60 * 24 * 120);
    expect(activityScore(d)).toBe(45);
  });

  it("returns 20 for activity 181–365 days ago", () => {
    const d = new Date(Date.now() - 1000 * 60 * 60 * 24 * 270);
    expect(activityScore(d)).toBe(20);
  });

  it("returns 5 for activity over a year ago", () => {
    const d = new Date(Date.now() - 1000 * 60 * 60 * 24 * 400);
    expect(activityScore(d)).toBe(5);
  });

  it("returns 30 neutral fallback when null", () => {
    expect(activityScore(null)).toBe(30);
  });
});
