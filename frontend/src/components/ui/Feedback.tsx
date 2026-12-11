import { CircleAlert, Info, RotateCw, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "./Button";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse-soft bg-layer-2 ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-10 w-72" />
      <div className="grid gap-px sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32" />)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex max-w-xl gap-3 border-l-[3px] border-danger bg-danger-10 px-4 py-4">
      <CircleAlert className="mt-0.5 size-5 shrink-0 text-danger" />
      <div>
        <h3 className="text-[14px] font-semibold">Couldn't load this data</h3>
        <p className="mt-1 text-[14px] leading-relaxed text-text-2">{error.message}</p>
        {onRetry && (
          <Button variant="ghost" size="sm" className="-ml-3 mt-2" onClick={onRetry} icon={<RotateCw className="size-4" />}>
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}

/** Carbon inline notification. */
export function Notice({ tone = "info", icon, children }: {
  tone?: "info" | "warn" | "error" | "success"; icon?: ReactNode; children: ReactNode;
}) {
  const tones = {
    info: { box: "border-blue bg-blue-10", icon: <Info className="size-5 text-blue" /> },
    warn: { box: "border-warning bg-warning-10", icon: <TriangleAlert className="size-5 text-[#8e6a00]" /> },
    error: { box: "border-danger bg-danger-10", icon: <CircleAlert className="size-5 text-danger" /> },
    success: { box: "border-success bg-success-10", icon: <Info className="size-5 text-success" /> },
  }[tone];
  return (
    <div className={`flex gap-3 border-l-[3px] px-4 py-3 text-[14px] leading-relaxed ${tones.box}`} role={tone === "error" ? "alert" : undefined}>
      <span className="mt-0.5 shrink-0 [&_svg]:size-5">{icon ?? tones.icon}</span>
      <div className="text-text">{children}</div>
    </div>
  );
}
