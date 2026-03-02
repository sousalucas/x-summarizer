"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { ThreadUrlInput } from "@/components/thread-url-input";
import { FileText, Headphones, BookOpen } from "lucide-react";

export default function LandingPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const router = useRouter();

  const handleTryThread = (url: string) => {
    if (user) {
      router.push(`/summarize?url=${encodeURIComponent(url)}`);
    } else {
      router.push(
        `/login?redirect=${encodeURIComponent(`/summarize?url=${encodeURIComponent(url)}`)}`
      );
    }
  };

  const features = [
    {
      icon: FileText,
      titleKey: "landing.features.text.title",
      descKey: "landing.features.text.description",
    },
    {
      icon: Headphones,
      titleKey: "landing.features.audio.title",
      descKey: "landing.features.audio.description",
    },
    {
      icon: BookOpen,
      titleKey: "landing.features.library.title",
      descKey: "landing.features.library.description",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4">
      {/* Hero */}
      <section className="flex flex-col items-center py-20 text-center md:py-32">
        <h1 className="text-4xl font-bold tracking-tight md:text-6xl">
          {t("landing.hero")}
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground md:text-xl">
          {t("landing.subtitle")}
        </p>
        <div className="mt-8 flex gap-3">
          {user ? (
            <Button asChild size="lg">
              <Link href="/summarize">{t("landing.cta")}</Link>
            </Button>
          ) : (
            <Button asChild size="lg">
              <Link href="/login">{t("landing.ctaSignUp")}</Link>
            </Button>
          )}
          <Button asChild variant="outline" size="lg">
            <Link href="/library">{t("nav.library")}</Link>
          </Button>
        </div>
      </section>

      {/* Try it */}
      <section className="mx-auto max-w-xl pb-16">
        <ThreadUrlInput
          onSubmit={handleTryThread}
          submitLabel={t("landing.cta")}
        />
      </section>

      {/* Features */}
      <section className="grid gap-8 pb-20 md:grid-cols-3">
        {features.map((feature) => (
          <div
            key={feature.titleKey}
            className="rounded-lg border border-border bg-card p-6 text-center"
          >
            <feature.icon className="mx-auto h-10 w-10 text-primary" />
            <h3 className="mt-4 text-lg font-semibold">
              {t(feature.titleKey)}
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {t(feature.descKey)}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
