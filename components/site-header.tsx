"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X, ChevronDown, Heart } from "lucide-react";
import { KahanniLogo } from "@/components/kahanni-logo";

const links = [
  { href: "/people", label: "People" },
  { href: "/memories", label: "Memories" },
  { href: "/journey", label: "Journey" },
  { href: "/hall-of-fame", label: "Hall of Fame" },
];

const moreLinks = [
  { href: "/confessions", label: "Confession wall" },
  { href: "/guestbook", label: "Guestbook" },
  { href: "/projects", label: "Our projects" },
  { href: "/time-capsule", label: "Time capsule" },
];

export interface HeaderUser {
  name: string;
  role: "batchmate" | "steward";
}

export function SiteHeader({ user = null }: { user?: HeaderUser | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);

  const isMoreActive = moreLinks.some((l) => pathname === l.href || pathname.startsWith(`${l.href}/`));

  useEffect(() => {
    setOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen && !open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMoreOpen(false);
        setOpen(false);
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [moreOpen, open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="site-header">
      <div className="nav-shell">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark">
            <KahanniLogo size={28} />
          </span>
          <span className="brand-name">
            Kahanni
            <small>2025 CSE MEMORY BOOK</small>
          </span>
        </Link>

        <nav className={open ? "main-nav nav-open" : "main-nav"} aria-label="Main navigation">
          {links.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={active ? "nav-active" : undefined}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            );
          })}

          <div ref={moreRef} className={moreOpen ? "nav-more nav-more-open" : "nav-more"}>
            <button
              type="button"
              className={isMoreActive ? "nav-more-trigger nav-active" : "nav-more-trigger"}
              aria-haspopup="true"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((prev) => !prev)}
            >
              More <ChevronDown size={14} aria-hidden="true" />
            </button>
            <div className="nav-dropdown">
              {moreLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={active ? "nav-active" : undefined}
                    onClick={() => {
                      setMoreOpen(false);
                      setOpen(false);
                    }}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <Link className="nav-cta" href="/guestbook" onClick={() => setOpen(false)}>
            Leave a note <Heart size={14} aria-hidden="true" />
          </Link>

          {user ? (
            <>
              {user.role === "steward" && (
                <Link
                  href="/admin"
                  aria-current={isActive("/admin") ? "page" : undefined}
                  className={isActive("/admin") ? "nav-active" : undefined}
                  onClick={() => setOpen(false)}
                >
                  Steward Desk
                </Link>
              )}
              <Link
                href="/account"
                aria-current={isActive("/account") ? "page" : undefined}
                className={isActive("/account") ? "nav-active" : undefined}
                onClick={() => setOpen(false)}
              >
                Account
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              aria-current={isActive("/login") ? "page" : undefined}
              className={isActive("/login") ? "nav-active" : undefined}
              onClick={() => setOpen(false)}
            >
              Sign in
            </Link>
          )}
        </nav>

        <button
          type="button"
          className="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
    </header>
  );
}
