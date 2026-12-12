"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import KialnaLogo from "@/components/KialnaLogo";

export default function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-[background-color,border-color,backdrop-filter,box-shadow] duration-200 ${
        scrolled
          ? "bg-white/92 backdrop-blur-md border-b border-border-light shadow-[0_1px_12px_rgba(7,33,48,0.06)]"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-18 flex items-center justify-between gap-6">
        <Link href="/" className="flex items-center gap-3 shrink-0 group">
          <KialnaLogo size={36} theme={scrolled ? "light" : "dark"} />
          <span
            className={`font-display text-xl sm:text-2xl font-extrabold tracking-[-0.03em] transition-colors duration-200 ${
              scrolled ? "text-ink" : "text-white"
            }`}
          >
            Kialna
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-8"
        >
          <a
            href="#craft"
            className={`type-sm font-medium transition-colors duration-200 ${
              scrolled
                ? "text-text-secondary hover:text-ink"
                : "text-white/80 hover:text-white"
            }`}
          >
            Craft
          </a>
          <a
            href="#logistics"
            className={`type-sm font-medium transition-colors duration-200 ${
              scrolled
                ? "text-text-secondary hover:text-ink"
                : "text-white/80 hover:text-white"
            }`}
          >
            Saigon Hub
          </a>
          <a
            href="#workspaces"
            className={`type-sm font-medium transition-colors duration-200 ${
              scrolled
                ? "text-text-secondary hover:text-ink"
                : "text-white/80 hover:text-white"
            }`}
          >
            Demo workspaces
          </a>
        </nav>

        <div className="flex items-center gap-4 shrink-0">
          <Link
            href="/login"
            className={`type-sm font-semibold transition-colors duration-200 ${
              scrolled
                ? "text-ink hover:text-brand-primary"
                : "text-white/90 hover:text-white"
            }`}
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className={`type-sm font-semibold rounded-full px-5 py-2.5 transition-[background-color,color,transform] duration-200 active:scale-[0.98] ${
              scrolled
                ? "bg-ink text-white hover:bg-ink-deep"
                : "bg-white text-ink hover:bg-surface-soft"
            }`}
          >
            Join marketplace
          </Link>
        </div>
      </div>
    </header>
  );
}
