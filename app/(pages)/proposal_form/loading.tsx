import Navbar from "@/components/view/navbar/navbar";
import { Manrope } from "next/font/google";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

// Shown immediately on navigation while a new or saved proposal loads.
export default function ProposalLoading() {
  return (
    <div className={manrope.className}>
      <Navbar />
      <p role="status" className="sr-only">
        Loading proposal…
      </p>
      <div
        aria-hidden="true"
        className="grid grid-cols-1 items-start gap-4 p-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
      >
        {/* Proposal fields */}
        <div className="flex min-w-0 flex-col gap-8 rounded-lg border bg-card p-5 sm:p-6">
          {[6, 4, 2].map((fields) => (
            <div
              key={fields}
              className="grid grid-cols-1 gap-x-8 gap-y-5 rounded-lg border p-4 sm:grid-cols-2"
            >
              <div className="loading-shimmer col-span-full h-6 w-48 rounded-sm" />
              {Array.from({ length: fields }, (_, field) => (
                <div key={field} className="flex flex-col gap-2">
                  <div className="loading-shimmer h-4 w-28 rounded-sm" />
                  <div className="loading-shimmer h-10 rounded-lg" />
                </div>
              ))}
            </div>
          ))}
        </div>
        {/* Record details and exchange rates */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="loading-shimmer h-96 rounded-lg" />
          <div className="loading-shimmer h-56 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
