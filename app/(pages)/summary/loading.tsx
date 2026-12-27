import Navbar from "@/components/view/navbar/navbar";
import TableSkeleton from "@/components/view/loading/TableSkeleton";
import { Sora, Manrope } from "next/font/google";

const sora = Sora({ subsets: ["latin"], weight: ["600"] });
const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

// Shown immediately on navigation while the Summary page loads its proposals.
export default function SummaryLoading() {
  return (
    <div
      className={`flex h-dvh min-h-0 flex-col overflow-hidden bg-muted [&>nav]:shrink-0 ${manrope.className}`}
    >
      <Navbar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col px-6 pt-4 pb-6 md:px-10 md:pb-10">
        <p role="status" className="sr-only">
          Loading proposal summary…
        </p>
        <div className="mb-6 flex shrink-0 flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className={`pr-4 text-[32px] text-black ${sora.className}`}>
              Proposal Workspace
            </h1>
            <p className="mt-1 text-[15px] font-medium text-black">
              Comprehensive overview of all proposals, their status and value.
            </p>
          </div>
          <div className="loading-shimmer h-10 w-32 shrink-0 rounded-lg" />
        </div>
        <TableSkeleton />
        <div className="shrink-0 pt-4">
          <div className="loading-shimmer h-10 w-full max-w-2xl rounded-lg" />
        </div>
      </div>
    </div>
  );
}
