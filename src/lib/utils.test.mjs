import test from "node:test";
import assert from "node:assert/strict";
import { capitalizeSelectedFields, capitalizeWords } from "./utils.ts";

test("capitalizes lowercase names, shops, companies, products, and addresses", () => {
  const cases = [
    ["rahul kumar", "Rahul Kumar"],
    ["sharma general store", "Sharma General Store"],
    ["tata consumer products", "Tata Consumer Products"],
    ["premium basmati rice", "Premium Basmati Rice"],
    ["123, main market road", "123, Main Market Road"],
    ["flat 204, green park colony", "Flat 204, Green Park Colony"],
    ["uttar pradesh", "Uttar Pradesh"],
    ["new delhi", "New Delhi"],
    ["coca-cola", "Coca-Cola"],
    ["john o'connor", "John O'Connor"],
  ];
  for (const [input, expected] of cases)
    assert.equal(capitalizeWords(input), expected, input);
});

test("preserves acronyms and intentional mixed-case brands", () => {
  for (const value of [
    "ABC Enterprises",
    "HDFC Bank",
    "iPhone 16 Pro",
    "eBay",
    "McDonald's",
  ]) {
    assert.equal(capitalizeWords(value), value);
  }
});

test("supports Unicode and keeps multiline address formatting", () => {
  assert.equal(capitalizeWords("álvaro núñez"), "Álvaro Núñez");
  assert.equal(capitalizeWords("κόσμος Αθήνα"), "Κόσμος Αθήνα");
  assert.equal(
    capitalizeWords("flat 204,\ngreen park colony\n near main road "),
    "Flat 204,\nGreen Park Colony\n Near Main Road",
  );
});

test("trims outer whitespace and is idempotent for empty and normalized values", () => {
  assert.equal(capitalizeWords("   "), "");
  assert.equal(capitalizeWords("  rahul kumar  "), "Rahul Kumar");
  const normalized = capitalizeWords("coca-cola");
  assert.equal(capitalizeWords(normalized), normalized);
});

test("normalizes only explicitly selected string fields", () => {
  const payload = {
    customerName: "rahul kumar",
    billingAddress: "flat 204, green park colony",
    description: "premium basmati rice, fresh stock",
    categoryDescription: "dry grocery category",
    notes: "deliver near back door",
    email: "rahul.kumar@example.com",
    username: "rahulkumar",
    phone: "9876543210",
    url: "https://example.com/main-market",
    gstin: "27ABCDE1234F1Z5",
    status: "IN_PROGRESS",
    productCode: "PDABC-001",
    id: "123e4567-e89b-12d3-a456-426614174000",
    nullable: null,
    missing: undefined,
  };
  assert.deepEqual(
    capitalizeSelectedFields(payload, ["customerName", "billingAddress"]),
    {
      ...payload,
      customerName: "Rahul Kumar",
      billingAddress: "Flat 204, Green Park Colony",
    },
  );
});
