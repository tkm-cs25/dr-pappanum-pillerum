import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { SiteHeader, type HeaderUser } from "@/components/site-header";
import { Footer } from "@/components/footer";

interface ScrapbookShellProps {
  eyebrow?: string;
  title: ReactNode;
  description: string;
  backHref?: string;
  backLabel?: string;
  headerRight?: ReactNode;
  user?: HeaderUser | null;
  children: ReactNode;
}

export function ScrapbookShell({
  eyebrow,
  title,
  description,
  backHref = "/",
  backLabel = "Back to home",
  headerRight,
  user = null,
  children,
}: ScrapbookShellProps) {
  return (
    <div className="collection-page" id="top">
      <SiteHeader user={user} />

      <main className="collection-hero">
        <div className="collection-subnav">
          <Link href={backHref} className="collection-back">
            <ArrowLeft size={16} aria-hidden="true" /> {backLabel}
          </Link>
          {headerRight && <div className="flex flex-wrap items-center gap-3">{headerRight}</div>}
        </div>

        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        <p>{description}</p>
        <div className="mt-10 w-full text-left">{children}</div>
      </main>

      <Footer />
    </div>
  );
}
