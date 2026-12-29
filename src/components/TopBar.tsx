import Link from "next/link";
import type { ReactNode } from "react";
import { APP_NAME } from "@/lib/brand";

export function TopBar({ children }: { children?: ReactNode }) {
  return (
    <header className="topbar">
      <Link href="/" className="flex min-h-11 items-center font-display text-xl">
        {APP_NAME}
      </Link>
      {children}
    </header>
  );
}
