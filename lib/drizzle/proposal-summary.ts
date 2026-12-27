// Browser-safe helpers shared by the Home and Summary tables.
import type { Proposal, ProposalValue } from "./schema";
import type { Currency } from "./currency";
import { referenceYearPrefix } from "./proposal-reference";
import { projectStatuses, type ProjectStatus } from "./project-status";
import { sumMoneyAmounts } from "../format-money";

// The year filter offers every year from the first one up to the current year.
export const FIRST_PROPOSAL_YEAR = 2024;

export function selectableYears(currentYear: number): number[] {
  return Array.from(
    { length: Math.max(currentYear - FIRST_PROPOSAL_YEAR + 1, 1) },
    (_, index) => FIRST_PROPOSAL_YEAR + index,
  );
}

// "all" keeps every row; a year keeps rows whose reference starts with that year.
export function proposalsInYear<T extends Pick<Proposal, "referenceNumber">>(
  rows: T[],
  year: string,
): T[] {
  if (year === "all") return rows;
  const prefix = referenceYearPrefix(year);
  return rows.filter((row) => row.referenceNumber.startsWith(prefix));
}

export type StatusTotal = {
  status: ProjectStatus;
  count: number;
  totalBdt: string;
};

// One entry per status. Blank values add nothing.
export function statusTotals(
  rows: Pick<Proposal, "projectStatus" | "valueBdt">[],
): StatusTotal[] {
  return projectStatuses.map((status) => {
    const matching = rows.filter((row) => row.projectStatus === status);
    return {
      status,
      count: matching.length,
      totalBdt: sumMoneyAmounts(matching.map((row) => row.valueBdt)),
    };
  });
}

export type UserReportRow = {
  user: string;
  totals: StatusTotal[];
};

// One entry per creator name saved on the proposals, sorted by name.
export function userStatusTotals(
  rows: Pick<Proposal, "createdBy" | "projectStatus" | "valueBdt">[],
): UserReportRow[] {
  const byUser = new Map<string, typeof rows>();
  for (const row of rows) {
    const userRows = byUser.get(row.createdBy);
    if (userRows) userRows.push(row);
    else byUser.set(row.createdBy, [row]);
  }
  return [...byUser]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([user, userRows]) => ({ user, totals: statusTotals(userRows) }));
}

// Summary value columns, in spreadsheet order, with their header labels.
export const summaryCurrencyColumns: { currency: Currency; label: string }[] = [
  { currency: "USD", label: "USD" },
  { currency: "EUR", label: "EURO" },
  { currency: "SGD", label: "SGD" },
  { currency: "GBP", label: "GBP" },
  { currency: "BDT", label: "BDT" },
];

export type CurrencyTotals = Partial<Record<Currency, string>>;

// Per-proposal sums of original amounts by currency. Currencies without lines are absent.
export function currencyTotalsByProposal(
  lines: Pick<ProposalValue, "proposalId" | "amountOriginal" | "currency">[],
): Map<number, CurrencyTotals> {
  const grouped = new Map<number, Partial<Record<Currency, string[]>>>();
  for (const line of lines) {
    const byCurrency = grouped.get(line.proposalId) ?? {};
    (byCurrency[line.currency] ??= []).push(line.amountOriginal);
    grouped.set(line.proposalId, byCurrency);
  }
  return new Map(
    [...grouped].map(([proposalId, byCurrency]) => [
      proposalId,
      Object.fromEntries(
        Object.entries(byCurrency).map(([currency, amounts]) => [
          currency,
          sumMoneyAmounts(amounts),
        ]),
      ) as CurrencyTotals,
    ]),
  );
}
