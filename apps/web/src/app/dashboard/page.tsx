"use client";

import { useTranslation } from "react-i18next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function DashboardPage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("dashboard.title")}</h1>
        <Button asChild className="gap-2">
          <Link href="/summarize">
            <Plus className="h-4 w-4" />
            {t("dashboard.summarize")}
          </Link>
        </Button>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">
          {t("dashboard.recentSummaries")}
        </h2>
        <p className="py-12 text-center text-muted-foreground">
          {t("dashboard.empty")}
        </p>
      </div>
    </div>
  );
}
