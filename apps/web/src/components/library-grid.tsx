"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { SummaryCard } from "@/components/summary-card";
import { Search } from "lucide-react";

interface LibrarySummary {
  id: string;
  title: string;
  summary: string;
  authorName?: string;
  authorUsername?: string;
  url?: string;
}

interface LibraryGridProps {
  summaries: LibrarySummary[];
}

export function LibraryGrid({ summaries }: LibraryGridProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");

  const filtered = summaries.filter(
    (s) =>
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.summary.toLowerCase().includes(search.toLowerCase()) ||
      s.authorName?.toLowerCase().includes(search.toLowerCase()) ||
      s.authorUsername?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("library.search")}
          className="pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">
          {t("library.empty")}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((summary) => (
            <Link key={summary.id} href={`/thread/${summary.id}`}>
              <SummaryCard
                title={summary.title}
                summary={summary.summary}
                authorName={summary.authorName}
                authorUsername={summary.authorUsername}
                compact
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
