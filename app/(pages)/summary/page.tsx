import Navbar from "@/components/view/navbar/navbar";
import { requireUser } from "@/lib/betterAuth/session";
import { db } from "@/lib/drizzle/drizzle-index";
import { proposalValues, proposals } from "@/lib/drizzle/schema";
import { currencyTotalsByProposal } from "@/lib/drizzle/proposal-summary";
import { asc } from "drizzle-orm";
import { currentProposalDate } from "@/lib/drizzle/proposal-date";
import TableBody from "./TableBody";
import { Sora, Manrope } from "next/font/google";
export const metadata = { title: "Proposal Summary" };

const sora = Sora({
  subsets: ["latin"],
  weight: ["600"],
});
const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

// Fetch every proposal and its per-currency value sums after checking the session; the table filters by year.
export default async function Summary() {
  await requireUser();
  const [proposalRows, valueLines] = await Promise.all([
    db.select().from(proposals).orderBy(asc(proposals.sl)),
    db
      .select({
        proposalId: proposalValues.proposalId,
        amountOriginal: proposalValues.amountOriginal,
        currency: proposalValues.currency,
      })
      .from(proposalValues),
  ]);
  const totalsByProposal = currencyTotalsByProposal(valueLines);
  const rows = proposalRows.map((proposal) => ({
    ...proposal,
    currencyTotals: totalsByProposal.get(proposal.sl) ?? {},
  }));
  return (
    <div
      className={`flex h-dvh min-h-0 flex-col overflow-hidden bg-muted [&>nav]:shrink-0 ${manrope.className}`}
    >
      {/* Navbar */}
      <Navbar />
      {/* Main */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col p-6 md:p-10">
        <TableBody
          proposals={rows}
          currentYear={Number(currentProposalDate().slice(0, 4))}
          heading={
            <div>
              <h1
                className={`py-1 pr-4 text-[32px] text-black ${sora.className}`}
              >
                Proposal Workspace
              </h1>
              <p className="mt-1 text-[15px] font-medium text-black">
                Comprehensive overview of all proposals, their status and value.
              </p>
            </div>
          }
        />
      </div>
    </div>
  );
}
