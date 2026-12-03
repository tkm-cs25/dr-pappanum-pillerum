import Link from "next/link";
import { ScrapbookShell } from "@/components/scrapbook-shell";

export default function NotFound() {
  return (
    <ScrapbookShell
      title={
        <>
          This page wandered
          <br />
          off campus.
        </>
      }
      description="We couldn’t find the page you were looking for. Head back to the scrapbook to keep exploring."
    >
      <Link className="button button-primary" href="/">
        Back to the scrapbook
      </Link>
    </ScrapbookShell>
  );
}
