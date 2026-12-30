"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { APP_NAME } from "@/lib/brand";
import { PAGES } from "@/lib/pages";

type Props = {
  /** Hides the links while someone is taking photos or judging colors. */
  focused?: boolean;
  action?: ReactNode;
};

/** The awning over every page. */
export function SiteHeader({ focused = false, action }: Props) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  return (
    <header
      className="awning"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        close();
        toggle.current?.focus();
      }}
    >
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="awning-row wrap">
        <Link href="/" className="logo" onClick={close}>
          {APP_NAME}
        </Link>
        {!focused && (
          <nav aria-label="Main" className="awning-nav">
            <button
              ref={toggle}
              type="button"
              className="menu-button"
              aria-expanded={open}
              aria-controls="main-menu"
              onClick={() => setOpen(!open)}
            >
              {open ? "Close" : "Menu"}
            </button>
            <ul id="main-menu" className="awning-menu" data-open={open || undefined}>
              {PAGES.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} aria-current={path === href ? "page" : undefined} onClick={close}>
                    {label}
                  </Link>
                </li>
              ))}
              {path !== "/scan" && (
                <li className="awning-start">
                  <Link href="/scan" className="button button-pink" onClick={close}>
                    Find my season
                  </Link>
                </li>
              )}
            </ul>
          </nav>
        )}
        {action}
      </div>
    </header>
  );
}
