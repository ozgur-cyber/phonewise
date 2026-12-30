import React from "react";

export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6 animate-pulse">
      <div className="h-9 w-72 rounded-xl bg-[color:var(--bg-subtle)]" />
      <div className="h-4 w-96 max-w-full rounded-lg bg-[color:var(--bg-subtle)]" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="surface-card rounded-2xl p-5 h-64 space-y-4">
            <div className="h-5 w-40 rounded bg-[color:var(--bg-subtle)]" />
            <div className="h-28 w-full rounded-xl bg-[color:var(--bg-subtle)]" />
            <div className="h-8 w-full rounded-lg bg-[color:var(--bg-subtle)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
