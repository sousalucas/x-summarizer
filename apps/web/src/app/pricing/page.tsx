"use client";

import { useTranslation } from "react-i18next";

export default function PricingPage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="mb-12 text-center">
        <h1 className="text-3xl font-bold">{t("pricing.title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("pricing.subtitle")}</p>
      </div>
      <p className="text-center text-muted-foreground py-16">
        Pricing plans coming soon.
      </p>
    </div>
  );
}
