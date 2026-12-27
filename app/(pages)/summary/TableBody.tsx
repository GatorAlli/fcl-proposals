"use client";

import { formatMoney } from "@/lib/format-money";
import type { Proposal } from "@/lib/drizzle/schema";
import { clsx } from "clsx";
import { cn } from "@/lib/utils";
import { ArrowUpRight } from "lucide-react";
import { projectStatuses } from "@/lib/drizzle/project-status";
import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import YearSelect from "@/components/view/year-select";
import ProjectStatusBadge from "@/components/view/project-status-badge";
import {
  proposalsInYear,
  selectableYears,
  statusTotals,
  summaryCurrencyColumns,
  userStatusTotals,
  type CurrencyTotals,
  type StatusTotal,
} from "@/lib/drizzle/proposal-summary";

type SummaryProposal = Proposal & { currencyTotals: CurrencyTotals };
import {
  formatProposalDate,
  formatProposalEditDate,
} from "@/lib/drizzle/proposal-date";

type Column = {
  heading: string;
  cell: (proposal: SummaryProposal) => ReactNode;
  numeric?: boolean;
};

// Columns before the grouped VALUE header.
const leadingColumns: Column[] = [
  { heading: "CREATED BY", cell: (p) => <strong>{p.createdBy}</strong> },
  {
    heading: "REFERENCE NO.",
    cell: (p) => <strong>{p.referenceNumber}</strong>,
  },
  {
    heading: "DATE CREATED",
    cell: (p) => formatProposalDate(p.createdDate),
    numeric: true,
  },
  { heading: "LAST EDITED BY", cell: (p) => p.lastEditedBy ?? "—" },
  {
    heading: "LAST EDITED AT",
    cell: (p) =>
      p.lastEditedAt ? formatProposalEditDate(p.lastEditedAt) : "—",
    numeric: true,
  },
  { heading: "PROJECT NAME", cell: (p) => p.projectName },
  { heading: "CLIENT NAME", cell: (p) => p.clientName },
  { heading: "END USER", cell: (p) => p.endUser },
  { heading: "CONSULTANT", cell: (p) => p.consultant },
  { heading: "SYSTEM", cell: (p) => p.system },
];

// One sub-column per currency under VALUE: the sum of that currency's lines.
const currencyColumns = summaryCurrencyColumns.map(({ currency, label }) => ({
  currency,
  heading: label,
  cell: (p: SummaryProposal) => formatMoney(p.currencyTotals[currency]),
  numeric: true,
}));

const trailingColumns: Column[] = [
  {
    heading: "TOTAL (BDT)",
    cell: (p) => formatMoney(p.valueBdt),
    numeric: true,
  },
  {
    heading: "STATUS",
    cell: (p) => (
      <ProjectStatusBadge
        status={p.projectStatus}
        otherText={p.projectStatusOther}
      />
    ),
  },
  {
    heading: "FINALIZATION DATE",
    cell: (p) =>
      p.finalizationDate ? formatProposalDate(p.finalizationDate) : "",
    numeric: true,
  },
];

function ProposalNoteButton({
  note,
  referenceNumber,
  onOpen,
}: {
  note: string | null;
  referenceNumber: string;
  onOpen: (note: string) => void;
}) {
  if (!note) return null;

  return (
    <Button
      type="button"
      size="xs"
      className="cursor-pointer"
      aria-label={`Read proposal notes for ${referenceNumber}`}
      aria-haspopup="dialog"
      onClick={() => onOpen(note)}
    >
      READ
      <ArrowUpRight
        aria-hidden="true"
        data-icon="inline-end"
        strokeWidth={2.5}
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </Button>
  );
}

function StatusTotalsBar({
  totals,
  label,
}: {
  totals: StatusTotal[];
  label: string;
}) {
  return (
    <div
      className="h-10 w-max max-w-full min-w-0 shrink [scrollbar-width:thin] overflow-x-auto overflow-y-hidden rounded-lg border border-input bg-white focus-visible:outline-2 focus-visible:outline-ring"
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <div className="flex h-full w-max items-center divide-x divide-border text-sm whitespace-nowrap">
        {totals.map(({ status, count, totalBdt }) => (
          <div key={status} className="flex shrink-0 items-center gap-2 px-4">
            <span className="font-semibold">{status}</span>
            <span className="text-muted-foreground">({count})</span>
            <span className="tabular-nums">{formatMoney(totalBdt)} BDT</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Admin only: status totals with and without hidden projects.
function HiddenTotalsTable({
  rows,
}: {
  rows: { label: string; totals: StatusTotal[] }[];
}) {
  return (
    <div
      className="mt-3 w-max max-w-full shrink-0 [scrollbar-width:thin] overflow-x-auto rounded-lg border border-input bg-white focus-visible:outline-2 focus-visible:outline-ring"
      role="region"
      aria-label="Proposal totals in BDT with and without hidden projects, admin only"
      tabIndex={0}
    >
      <table className="border-collapse text-left text-sm whitespace-nowrap">
        <thead>
          <tr className="border-b border-border">
            <td />
            {rows[0].totals.map(({ status }) => (
              <th
                className="border-l border-border px-4 py-2 font-semibold"
                key={status}
                scope="col"
              >
                {status}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map(({ label, totals }) => (
            <tr key={label}>
              <th className="px-4 py-2 font-semibold" scope="row">
                {label}
              </th>
              {totals.map(({ status, count, totalBdt }) => (
                <td
                  className="border-l border-border px-4 py-2 tabular-nums"
                  key={status}
                >
                  <span className="mr-2 text-muted-foreground">({count})</span>
                  {formatMoney(totalBdt)} BDT
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function TableBody({
  proposals,
  currentYear,
  isAdmin,
  heading,
}: {
  proposals: SummaryProposal[];
  currentYear: number;
  isAdmin: boolean;
  heading: ReactNode;
}) {
  // Year filtering drives the rows, the status totals and the user report.
  const [selectedYear, setSelectedYear] = useState(String(currentYear));
  const [activeNote, setActiveNote] = useState("");
  const noteDialog = useRef<HTMLDialogElement>(null);
  const visibleProposals = proposalsInYear(proposals, selectedYear);
  // Totals without hidden projects match what non-admins see.
  const totals = statusTotals(
    visibleProposals.filter((p) => p.proposalManagerAccess),
  );
  const hasHidden =
    isAdmin && visibleProposals.some((p) => !p.proposalManagerAccess);
  const userReport = userStatusTotals(visibleProposals);
  // Show only currencies used by at least one visible proposal.
  const valueColumns: Column[] = currencyColumns.filter(({ currency }) =>
    visibleProposals.some((p) => p.currencyTotals[currency] !== undefined),
  );
  const bodyColumns = [...leadingColumns, ...valueColumns, ...trailingColumns];
  const headerRows = valueColumns.length > 0 ? 2 : 1;

  function openNote(note: string) {
    setActiveNote(note);
    noteDialog.current?.showModal();
  }

  const headerStyling = clsx(
    "px-4 py-2 text-left text-[13px] font-bold text-black uppercase whitespace-nowrap bg-white border-b border-r border-gray-200",
  );
  const cellStyling = clsx(
    "h-12 px-4 py-2 text-sm text-black whitespace-nowrap border-b border-r border-gray-200 group-hover:bg-gray-50 transition-colors",
  );

  // The proposal table fills the first screen; the user report follows on page scroll.
  return (
    <>
      <div className="flex h-full min-w-0 flex-col">
        {/* Status totals share a row with the year filter. With hidden projects the totals
            move below the table and the filter moves up beside the subtitle. The filter
            stays mounted so it keeps focus when the year changes the layout. */}
        <div
          className={cn(
            "grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4",
            hasHidden ? "pb-5" : "pb-4",
          )}
        >
          <div className={cn("min-w-0", !hasHidden && "col-span-2 mb-6")}>
            {heading}
          </div>
          {!hasHidden && (
            <StatusTotalsBar
              totals={totals}
              label="Proposal totals in BDT for selected year"
            />
          )}
          {/* Filter the original list so switching years restores the matching proposals. */}
          <YearSelect
            value={selectedYear}
            years={selectableYears(currentYear)}
            onChange={setSelectedYear}
            // Centres the taller filter on the subtitle line.
            className={hasHidden ? "-mb-2" : undefined}
          />
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-gray-300 bg-white shadow-sm">
          <div className="h-1.5 w-full shrink-0 bg-primary" />
          <div
            className="table-scroll min-h-0 w-full flex-1 overflow-auto focus-visible:outline-2 focus-visible:outline-ring"
            role="region"
            aria-label="Proposal summary table"
            tabIndex={0}
          >
            <table className="w-full border-collapse text-left">
              {/* Two header rows: VALUE groups the per-currency columns; the rest span both rows. */}
              <thead className="sticky top-0 z-10 bg-white">
                <tr>
                  <th className={headerStyling} rowSpan={headerRows}>
                    SL
                  </th>
                  {leadingColumns.map((column) => (
                    <th
                      className={headerStyling}
                      key={column.heading}
                      rowSpan={headerRows}
                    >
                      {column.heading}
                    </th>
                  ))}
                  {valueColumns.length > 0 && (
                    <th
                      className={cn(headerStyling, "text-center")}
                      colSpan={valueColumns.length}
                      scope="colgroup"
                    >
                      VALUE
                    </th>
                  )}
                  {trailingColumns.map((column) => (
                    <th
                      className={headerStyling}
                      key={column.heading}
                      rowSpan={headerRows}
                    >
                      {column.heading}
                    </th>
                  ))}
                  <th className={headerStyling} rowSpan={headerRows}>
                    PROPOSAL NOTES
                  </th>
                </tr>
                {valueColumns.length > 0 && (
                  <tr>
                    {valueColumns.map((column) => (
                      <th
                        className={cn(headerStyling, "text-center")}
                        key={column.heading}
                      >
                        {column.heading}
                      </th>
                    ))}
                  </tr>
                )}
              </thead>
              <tbody className="bg-white">
                {visibleProposals.map((proposal, index) => {
                  const rowStyling = cn(
                    cellStyling,
                    isAdmin &&
                      !proposal.proposalManagerAccess &&
                      "bg-red-100 group-hover:bg-red-200",
                  );
                  return (
                    <tr className="group" key={proposal.sl}>
                      <td className={rowStyling}>{index + 1}</td>
                      {bodyColumns.map((column) => (
                        <td
                          key={column.heading}
                          className={clsx(
                            rowStyling,
                            column.numeric && "tabular-nums",
                          )}
                        >
                          {column.cell(proposal)}
                        </td>
                      ))}
                      <td
                        className={clsx(rowStyling, "text-center align-middle")}
                      >
                        <ProposalNoteButton
                          note={proposal.proposalNotes}
                          referenceNumber={proposal.referenceNumber}
                          onOpen={openNote}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {visibleProposals.length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                No proposals for this year yet.
              </p>
            )}
          </div>
        </div>
        {hasHidden && (
          <HiddenTotalsTable
            rows={[
              { label: "Without hidden projects", totals },
              {
                label: "With hidden projects",
                totals: statusTotals(visibleProposals),
              },
            ]}
          />
        )}
      </div>
      <section aria-labelledby="user-report-title" className="mt-4">
        <h2
          id="user-report-title"
          className="mb-4 text-xl font-semibold text-black"
        >
          User Report
        </h2>
        {hasHidden && (
          <p className="-mt-3 mb-3 text-sm text-muted-foreground">
            Includes hidden projects. Only admins see these figures.
          </p>
        )}
        <div className="overflow-hidden rounded-lg border border-gray-300 bg-white shadow-sm">
          <div className="h-1.5 w-full bg-primary" />
          <div
            className="table-scroll w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-ring"
            role="region"
            aria-label="User report table, totals in BDT"
            tabIndex={0}
          >
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className={headerStyling} scope="col">
                    USER
                  </th>
                  {projectStatuses.map((status) => (
                    <th className={headerStyling} key={status} scope="col">
                      {status} (BDT)
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {userReport.map(({ user, totals: userTotals }) => (
                  <tr className="group hover:bg-gray-50" key={user}>
                    <th className={cellStyling} scope="row">
                      {user}
                    </th>
                    {userTotals.map(({ status, totalBdt }) => (
                      <td
                        className={clsx(cellStyling, "tabular-nums")}
                        key={status}
                      >
                        {formatMoney(totalBdt)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {userReport.length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                No user activity for this year yet.
              </p>
            )}
          </div>
        </div>
      </section>
      <dialog
        ref={noteDialog}
        aria-labelledby="proposal-note-title"
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-lg border bg-card p-6 text-card-foreground shadow-lg backdrop:bg-black/50"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="proposal-note-title" className="text-xl font-semibold">
            Proposal Notes
          </h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => noteDialog.current?.close()}
          >
            Close
          </Button>
        </div>
        <p className="mt-4 text-sm wrap-anywhere whitespace-pre-wrap">
          {activeNote}
        </p>
      </dialog>
    </>
  );
}
