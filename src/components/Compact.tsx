import type { ReactNode } from "react";

/** The open compact every step sits in: mirror on one side, tray on the other. */
export function Compact({ mirror, wide, children }: {
  mirror: ReactNode;
  /** Gives the mirror more room than the tray. */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="compact" data-wide={wide || undefined}>
      <div className="mirror">{mirror}</div>
      <div className="hinge" />
      <div className="tray">{children}</div>
    </div>
  );
}
