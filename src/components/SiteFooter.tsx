import Link from "next/link";
import { APP_NAME } from "@/lib/brand";
import { PAGES } from "@/lib/pages";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap grid gap-8 py-12 md:grid-cols-[1fr_auto] md:items-end">
        <div className="space-y-3">
          <p className="font-display text-3xl">{APP_NAME}</p>
          <p className="max-w-prose">
            Color seasons are a style guide, and consultants often disagree about them. Use yours as
            a starting point.
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-8">
          {[["/scan", "Find my season"] as const, ...PAGES].map(([href, label]) => (
            <li key={href}>
              <Link href={href} className="button-text inline-block">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
