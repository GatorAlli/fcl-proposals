import Navbar from "@/components/view/navbar/navbar";
import { requireUser } from "@/lib/betterAuth/session";
import { db } from "@/lib/drizzle/drizzle-index";
import { proposalValues, proposals, users } from "@/lib/drizzle/schema";
import { canViewProposal } from "@/lib/drizzle/proposal-access";
import { currencyTotalsByProposal } from "@/lib/drizzle/proposal-summary";
import { asc, eq } from "drizzle-orm";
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
  const user = await requireUser();
  const [[profile], proposalRows, valueLines] = await Promise.all([
    user.email
      ? db
          .select({ status: users.status })
          .from(users)
          .where(eq(users.email, user.email))
          .limit(1)
      : Promise.resolve([]),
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
  const role = profile?.status ?? "";
  // Filter on the server so hidden proposals never reach a non-admin's browser.
  const rows = proposalRows
    .filter((proposal) => canViewProposal(role, proposal.proposalManagerAccess))
    .map((proposal) => ({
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
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto px-6 pt-4 pb-6 md:px-10 md:pb-10">
        <TableBody
          proposals={rows}
          isAdmin={role === "admin"}
          currentYear={Number(currentProposalDate().slice(0, 4))}
          heading={
            <div>
              <h1 className={`pr-4 text-[32px] text-black ${sora.className}`}>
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
