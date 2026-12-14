import { Suspense } from "react";
import { MobileCompanion } from "@/components/MobileCompanion";

export default function MobileCompanionPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-400">
          Loading Project ACE Companion...
        </div>
      }
    >
      <MobileCompanion />
    </Suspense>
  );
}
