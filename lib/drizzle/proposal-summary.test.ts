import assert from "node:assert/strict";
import { test } from "node:test";
import {
  currencyTotalsByProposal,
  proposalsInYear,
  selectableYears,
  statusTotals,
  userStatusTotals,
} from "./proposal-summary";

const rows = [
  {
    referenceNumber: "FCL/Quote/2025/001",
    projectStatus: "Secured" as const,
    valueBdt: "1000.00",
  },
  {
    referenceNumber: "FCL/Quote/2026/001",
    projectStatus: "Current" as const,
    valueBdt: "12500.00",
  },
  {
    referenceNumber: "FCL/Quote/2026/002",
    projectStatus: "Current" as const,
    valueBdt: null,
  },
  {
    referenceNumber: "FCL/Quote/2026/003",
    projectStatus: "Lost" as const,
    valueBdt: "0.10",
  },
];

test("the year filter keeps only that year's references", () => {
  assert.equal(proposalsInYear(rows, "all").length, 4);
  assert.deepEqual(
    proposalsInYear(rows, "2026").map((row) => row.referenceNumber),
    ["FCL/Quote/2026/001", "FCL/Quote/2026/002", "FCL/Quote/2026/003"],
  );
  assert.equal(proposalsInYear(rows, "2024").length, 0);
});

test("selectable years run from the first year to the current year", () => {
  assert.deepEqual(selectableYears(2026), [2024, 2025, 2026]);
  assert.deepEqual(selectableYears(2024), [2024]);
  assert.deepEqual(selectableYears(2020), [2024]);
});

test("status totals count each status and add exact BDT cents", () => {
  assert.deepEqual(statusTotals(proposalsInYear(rows, "2026")), [
    { status: "Current", count: 2, totalBdt: "12500.00" },
    { status: "Secured", count: 0, totalBdt: "0.00" },
    { status: "Lost", count: 1, totalBdt: "0.10" },
    { status: "Others", count: 0, totalBdt: "0.00" },
  ]);
  assert.equal(statusTotals([]).length, 4);
});

test("user totals group each creator's proposals by status", () => {
  const report = userStatusTotals([
    { createdBy: "Rahim", projectStatus: "Current", valueBdt: "100.10" },
    { createdBy: "Karim", projectStatus: "Lost", valueBdt: null },
    { createdBy: "Rahim", projectStatus: "Current", valueBdt: "0.20" },
    { createdBy: "Rahim", projectStatus: "Others", valueBdt: "5.00" },
  ]);
  assert.deepEqual(
    report.map(({ user, totals }) => [user, ...totals.map((t) => t.totalBdt)]),
    [
      ["Karim", "0.00", "0.00", "0.00", "0.00"],
      ["Rahim", "100.30", "0.00", "0.00", "5.00"],
    ],
  );
  assert.deepEqual(userStatusTotals([]), []);
});

test("currencyTotalsByProposal sums each proposal's lines per currency", () => {
  const totals = currencyTotalsByProposal([
    { proposalId: 1, amountOriginal: "100.50", currency: "USD" },
    { proposalId: 1, amountOriginal: "0.50", currency: "USD" },
    { proposalId: 1, amountOriginal: "2000.00", currency: "BDT" },
    { proposalId: 2, amountOriginal: "10.00", currency: "EUR" },
  ]);
  assert.deepEqual(totals.get(1), { USD: "101.00", BDT: "2000.00" });
  assert.deepEqual(totals.get(2), { EUR: "10.00" });
  assert.equal(totals.get(3), undefined);
});
