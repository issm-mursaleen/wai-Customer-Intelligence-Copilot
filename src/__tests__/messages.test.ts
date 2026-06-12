import { describe, it, expect } from "vitest";
import { buildOutreachMessage, buildSimulatedReply, buildChurnRationale } from "../lib/engine/messages";

describe("buildOutreachMessage", () => {
  it("includes the customer name", () => {
    const msg = buildOutreachMessage("Jane Smith", "Alex", "Platinum Credit Card", "High value", "Email");
    expect(msg).toContain("Jane"); // message uses first name only
  });

  it("includes the product name", () => {
    const msg = buildOutreachMessage("John Doe", "Alex", "Investment Account", "Strong engagement", "Phone");
    expect(msg).toContain("Investment Account");
  });

  it("returns a non-empty string for every channel", () => {
    ["Email", "Phone", "Mobile", "Branch"].forEach((channel) => {
      const msg = buildOutreachMessage("Test User", "Advisor", "Savings Account", "Good fit", channel);
      expect(msg.length).toBeGreaterThan(10);
    });
  });
});

describe("buildSimulatedReply", () => {
  it("returns a non-empty string", () => {
    const reply = buildSimulatedReply("Alice", "Mortgage");
    expect(typeof reply).toBe("string");
    expect(reply.length).toBeGreaterThan(5);
  });

  it("is deterministic for the same inputs", () => {
    const r1 = buildSimulatedReply("Alice", "Mortgage");
    const r2 = buildSimulatedReply("Alice", "Mortgage");
    expect(r1).toBe(r2);
  });
});

describe("buildChurnRationale", () => {
  it("returns a string explaining the churn risk", () => {
    const rationale = buildChurnRationale(
      { customerName: "Bob", complaintCount: 3, transactionFreq: 0.5, tenureMonths: 6, productsHeld: "[]" } as never,
      85,
      5
    );
    expect(typeof rationale).toBe("string");
    expect(rationale.length).toBeGreaterThan(20);
  });
});
