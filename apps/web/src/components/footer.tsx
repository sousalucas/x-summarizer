"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Separator } from "@/components/ui/separator";

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-border">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-primary">X</span>
            <span className="text-sm font-semibold">{t("app.title")}</span>
          </div>
          <nav className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <Link href="/library" className="hover:text-foreground transition-colors">
              {t("nav.library")}
            </Link>
            <Link href="/pricing" className="hover:text-foreground transition-colors">
              {t("nav.pricing")}
            </Link>
          </nav>
        </div>
        <Separator className="my-6" />
        <p className="text-center text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} X Summarizer
        </p>
      </div>
    </footer>
  );
}
