import Navbar from "@/components/view/navbar/navbar";
import TableSkeleton from "@/components/view/loading/TableSkeleton";
import { Sora, Manrope } from "next/font/google";

const sora = Sora({ subsets: ["latin"], weight: ["600"] });
const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

// Shown immediately on navigation while the Home page loads its proposals.
export default function HomeLoading() {
  return (
    <div
      className={`flex h-dvh min-h-0 flex-col overflow-hidden bg-muted [&>nav]:shrink-0 ${manrope.className}`}
    >
      <Navbar />
      <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col px-6 pt-4 pb-6 md:px-10 md:pb-10">
        <p role="status" className="sr-only">
          Loading proposals…
        </p>
        <div className="mb-4 shrink-0">
          <h1 className={`pr-4 text-[32px] text-black ${sora.className}`}>
            Proposal Workspace
          </h1>
          <div className="loading-shimmer mt-1 h-5.5 w-40 rounded-sm" />
        </div>
        <TableSkeleton />
        <div className="shrink-0 pt-4">
          <div className="loading-shimmer h-10 w-32 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
