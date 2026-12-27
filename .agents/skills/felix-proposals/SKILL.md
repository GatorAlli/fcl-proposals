---
name: felix-proposals
description: "Change Felix Controls proposal forms, BDT currency conversion, exchange rates, project status, proposal references, Home and Summary tables, or Settings client/system catalogs while preserving saved-proposal compatibility."
---

# Felix proposals

Paths below are relative to the repository root. Read the current implementation before changing behavior; these notes describe existing contracts, not a replacement specification. `docs/initial_migration/` explains how each part was converted from the original order app.

## Find the change

- Form state, BDT preview and save orchestration: `app/(pages)/proposal_form/PageBody.tsx`.
- Server writes and attribution: `app/(pages)/proposal_form/actions.ts` and `lib/drizzle/proposal-values.ts`.
- Money and rates: `lib/drizzle/currency.ts` and `lib/format-money.ts`.
- Status values: `lib/drizzle/project-status.ts` and `components/view/project-status-badge.tsx`.
- References: `lib/drizzle/proposal-reference.ts` (browser-safe format/prefix) and `lib/drizzle/next-proposal-reference.ts` (allocation).
- Home and Summary: `app/(pages)/home/`, `app/(pages)/summary/`, `lib/drizzle/proposal-summary.ts` and `components/view/year-select.tsx`.
- Catalogs: `app/(pages)/settings/actions.ts`, `app/(pages)/settings/SettingsLists.tsx`, `lib/drizzle/datalist-values.ts` and `lib/drizzle/proposal-datalists.ts`.
- Tables and migrations: `lib/drizzle/schema.ts`, `drizzle.config.ts`, `lib/drizzle/migrations/` and the reference dump `docker/postgres/schema.sql`.

## Preserve the contracts

- Money is stored as decimal strings with exact scaled-integer arithmetic. Reuse the conversion and summing helpers rather than introducing floating-point maths.
- Currencies are USD, SGD, EUR, GBP and BDT. BDT is the base: every rate means "1 unit = X BDT" (`usdToBdtRate`, `sgdToBdtRate`, `eurToBdtRate`, `gbpToBdtRate`). Rates have at most two decimal places and are saved per proposal; defaults only prefill new proposals.
- `convertToBdt` is amount × rate; `convertFromBdt` is BDT ÷ rate and is display-only. Both round halves up once and return null on invalid input or numeric(18,2) overflow.
- A proposal has zero or more value lines in `proposal_values` (`description`, `amountOriginal`, `currency`, `amountBdt`, ordered by `position`), submitted as parallel `valueDescription`/`valueAmount`/`valueCurrency` fields. Saves replace all lines in the same transaction as the proposal write. The server recomputes each `amountBdt` and stores their total in `proposals.valueBdt`; never trust a browser-supplied BDT value. Blank lines are ignored; no lines stores null. Legacy `valueOriginal`/`valueCurrency` (no longer read by any page) are set only when every line shares one currency.
- Project Name, Client Name and Project Status are required. Status is `Current`, `Secured`, `Lost` or `Others` (default `Current`), also enforced by a database check constraint. `Others` requires free text in `projectStatusOther` (null for every other status), which is displayed in place of "Others" via `projectStatusLabel`. Finalization Date is optional but must be a real `YYYY-MM-DD` date.
- Client and System suggest from Settings but accept free text. End User and Consultant are free text.
- `createdBy` and `lastEditedBy` come from the authenticated profile. Updates preserve the original creator, creation date and reference.
- New-proposal dates use `Asia/Dhaka`. Allocate unique `FCL/Quote/YYYY/NNN` references through `nextProposalReference` inside the inserting transaction; its yearly advisory lock (namespace `0x465154`) prevents duplicates. Year filters use `referenceYearPrefix`.
- Admins can edit every proposal. Proposal managers (`proposal`) can create proposals and edit only those with `proposalManagerAccess`; enforce the flag in the database write as well as the UI. Guests cannot save.
- Settings is open to every signed-in user. Admins and proposal managers edit the client/system lists, guests see them read-only, and only admins get the Users section.
- "Revoke Access" (`proposalManagerAccess = false`) marks a confidential proposal: only admins can see it. Every read path (Home, Summary, form page, document routes) must check `canViewProposal` server-side, before data reaches the client. Admins see these rows in red; When the selected year has one, an admin's Summary moves the totals below the table as one table with a column per status and rows "Without hidden projects" and "With hidden projects", and the year filter up beside the subtitle. The User Report includes them. Reference-number gaps are accepted.
- Settings saves replace a whole catalog transactionally under advisory lock `(4604748, 1|2)` for clients/systems. Duplicates are compared case-insensitively.
- Summary shows every proposal column plus per-status counts and BDT totals for the selected year. Its VALUE header groups one column per currency (USD, EURO, SGD, GBP, BDT; `summaryCurrencyColumns`), each the sum of that proposal's value lines in that currency (a currency column is hidden when no proposal in the selected year uses it), followed by TOTAL (BDT) (`proposals.valueBdt`). The User Report table below it lists BDT totals per status for each saved `createdBy` name in the selected year (`userStatusTotals`); renamed users keep separate rows for their old name. Add a proposal-table column by adding one entry to `leadingColumns` or `trailingColumns`.

## Verify the affected behavior

Run the relevant existing tests, for example:

```sh
node --import tsx --test lib/drizzle/currency.test.ts lib/drizzle/proposal-access.test.ts lib/drizzle/proposal-reference.test.ts lib/drizzle/proposal-summary.test.ts
```

For changed UI or saves, also run lint, TypeScript and a production build. Never edit an applied migration; generate a new one (use `--hints` to answer rename prompts non-interactively) and regenerate `docker/postgres/schema.sql` with `npx drizzle-kit export --sql`. Load the existing Postgres skill before schema or SQL changes; use the installed Next.js docs before framework changes.
