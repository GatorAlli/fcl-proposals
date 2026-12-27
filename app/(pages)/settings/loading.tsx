import Navbar from "@/components/view/navbar/navbar";
import { Manrope } from "next/font/google";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

// Shown immediately on navigation while the Settings lists and users load.
export default function SettingsLoading() {
  return (
    <div className={`min-h-screen ${manrope.className}`}>
      <Navbar />
      <p role="status" className="sr-only">
        Loading settings…
      </p>
      <div aria-hidden="true">
        {/* Client and system lists */}
        <div className="p-4">
          <div className="grid grid-cols-1 items-start gap-4 rounded-lg border bg-card p-5 sm:p-6 md:grid-cols-2">
            <div className="loading-shimmer col-span-full h-8 w-56 rounded-sm" />
            {[0, 1].map((list) => (
              <div
                key={list}
                className="flex flex-col gap-6 rounded-lg border p-5 sm:p-6"
              >
                <div className="loading-shimmer h-6 w-28 rounded-sm" />
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className="flex flex-col gap-2">
                    <div className="loading-shimmer h-4 w-20 rounded-sm" />
                    <div className="loading-shimmer h-10 rounded-lg" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        {/* Users table */}
        <div className="mx-4 mb-4 flex flex-col gap-6 rounded-lg border bg-card p-5 sm:p-6">
          <div className="loading-shimmer h-8 w-28 rounded-sm" />
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="loading-shimmer h-8 rounded-sm" />
          ))}
        </div>
      </div>
    </div>
  );
}
