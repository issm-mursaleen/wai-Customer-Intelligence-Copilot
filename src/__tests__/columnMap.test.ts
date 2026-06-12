import { describe, it, expect } from "vitest";
import { detectColumns } from "../lib/excel/columnMap";

describe("detectColumns", () => {
  it("maps exact canonical headers", () => {
    const mapping = detectColumns(["customer_id", "customer_name", "balance"]);
    expect(mapping["customer_id"]).toBe("customer_id");
    expect(mapping["customer_name"]).toBe("customer_name");
    expect(mapping["balance"]).toBe("balance");
  });

  it("maps common aliases to canonical fields", () => {
    const mapping = detectColumns(["Customer ID", "Full Name", "Account Balance"]);
    expect(mapping["Customer ID"]).toBe("customer_id");
    expect(mapping["Full Name"]).toBe("customer_name");
    expect(mapping["Account Balance"]).toBe("balance");
  });

  it("returns undefined for unrecognised headers", () => {
    const mapping = detectColumns(["mystery_field"]);
    expect(mapping["mystery_field"]).toBeUndefined();
  });

  it("maps channel aliases", () => {
    const mapping = detectColumns(["preferred_channel", "channel", "contact preference"]);
    expect(mapping["preferred_channel"]).toBe("preferred_channel");
    expect(mapping["channel"]).toBe("preferred_channel");
    expect(mapping["contact preference"]).toBe("preferred_channel");
  });
});
