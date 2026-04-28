"use client";

const skeletonHeights = [240, 320, 280, 360, 240, 300, 280, 340, 260, 320, 280, 240];

export default function SkeletonGrid() {
  return (
    <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4">
      {skeletonHeights.map((height, i) => (
        <div key={i} className="break-inside-avoid mb-4">
          <div
            className="rounded-2xl bg-slate-200 dark:bg-card animate-pulse"
            style={{ height }}
          >
            <div className="h-full rounded-2xl bg-gradient-to-br from-slate-200 to-slate-300 dark:from-card dark:to-card-hover relative overflow-hidden">
              <div
                className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite]"
                style={{
                  background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.05), transparent)",
                  animationDelay: `${i * 0.1}s`,
                }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
