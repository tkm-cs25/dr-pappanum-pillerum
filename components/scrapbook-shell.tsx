import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { KahanniLogo } from "@/components/kahanni-logo";

interface ScrapbookShellProps {
  eyebrow: string;
  title: ReactNode;
  description: string;
  backHref?: string;
  backLabel?: string;
  headerRight?: ReactNode;
  children: ReactNode;
}

export function ScrapbookShell({
  eyebrow,
  title,
  description,
  backHref = "/",
  backLabel = "Back to home",
  headerRight,
  children,
}: ScrapbookShellProps) {
  return (
    <main className="collection-page">
      <header className="collection-top">
        <Link href="/" className="collection-brand">
          <KahanniLogo size={26} /> KAHANNI <span>· 2025 CSE</span>
        </Link>
        <div className="flex items-center gap-4">
          {headerRight}
          <Link href={backHref} className="collection-back">
            <ArrowLeft size={15} /> {backLabel}
          </Link>
        </div>
      </header>

      <section className="collection-hero" style={{ maxWidth: 1080 }}>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
        <div className="mt-10 w-full text-left">{children}</div>
      </section>

      <footer className="collection-footer">
        <span>WE WERE HERE. WE LIVED IT.</span>
        <span>TKM COLLEGE OF ENGINEERING · B.TECH CSE · 2025</span>
      </footer>
    </main>
  );
}
