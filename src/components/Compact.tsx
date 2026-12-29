import type { ReactNode } from "react";

/** The open compact every step sits in: mirror on one side, tray on the other. */
export function Compact({ mirror, children }: { mirror: ReactNode; children: ReactNode }) {
  return (
    <div className="compact">
      <div className="mirror">{mirror}</div>
      <div className="hinge" />
      <div className="tray">{children}</div>
    </div>
  );
}
