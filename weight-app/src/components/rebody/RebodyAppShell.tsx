"use client";

import { AmbientOrbs } from "./GlassOrbs";
import { RebodyAppNav } from "./RebodyAppNav";

export function RebodyAppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="rb-root rb-root--app">
      <div className="rb-shell rb-app-shell" role="application" aria-label="Re:body">
        <AmbientOrbs />
        <RebodyAppNav />
        <div className="rb-main">
          <main className="rb-content">
            <div className="rb-content__inner rb-app-content">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
