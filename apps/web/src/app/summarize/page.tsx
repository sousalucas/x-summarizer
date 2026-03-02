"use client";

import { useTranslation } from "react-i18next";
import { ThreadUrlInput } from "@/components/thread-url-input";
import { SummaryCard } from "@/components/summary-card";
import { AudioPlayer } from "@/components/audio-player";
import { useThreadSummarizer } from "@/hooks/use-thread-summarizer";
import { usePlayerStore } from "@/store/player-store";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Share2, RotateCcw, FileText, Headphones, Loader2, Lock } from "lucide-react";
import { useState } from "react";
import Link from "next/link";

export default function SummarizePage() {
  const { t, i18n } = useTranslation();
  const [format, setFormat] = useState<"text" | "audio">("text");
  const { submit, reset, status, result, isSubmitting, isLimitReached } =
    useThreadSummarizer();
  const setAudio = usePlayerStore((s) => s.setAudio);

  const handleSubmit = (url: string) => {
    submit(url, format, i18n.language);
  };

  const handleShare = async () => {
    if (!result) return;
    const url = `${window.location.origin}/thread/${result.id}`;
    if (navigator.share) {
      await navigator.share({ title: result.title, url });
    } else {
      await navigator.clipboard.writeText(url);
    }
  };

  const handleListen = () => {
    if (result?.audioUrl) {
      setAudio(result.audioUrl, result.title);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="mb-8 text-2xl font-bold">{t("summarize.title")}</h1>

      <Tabs
        value={format}
        onValueChange={(v) => setFormat(v as "text" | "audio")}
        className="mb-6"
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="text" className="gap-2">
            <FileText className="h-4 w-4" />
            {t("summarize.textTab")}
          </TabsTrigger>
          <TabsTrigger value="audio" className="gap-2">
            <Headphones className="h-4 w-4" />
            {t("summarize.audioTab")}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {status === "idle" && (
        <ThreadUrlInput
          onSubmit={handleSubmit}
          loading={isSubmitting}
          submitLabel={t("summarize.submit")}
        />
      )}

      {(status === "pending" || status === "processing") && (
        <div className="flex flex-col items-center gap-4 py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">{t("summarize.generating")}</p>
          <div className="w-full max-w-md space-y-3">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      )}

      {status === "completed" && result && (
        <div className="space-y-6">
          <SummaryCard
            title={result.title}
            summary={result.summary}
            authorName={result.authorName}
            authorUsername={result.authorUsername}
          />

          {result.audioUrl && (
            <div className="space-y-3">
              <Button variant="outline" className="gap-2" onClick={handleListen}>
                <Headphones className="h-4 w-4" />
                {t("summarize.listen")}
              </Button>
              <AudioPlayer />
            </div>
          )}

          <div className="flex gap-3">
            <Button variant="outline" className="gap-2" onClick={handleShare}>
              <Share2 className="h-4 w-4" />
              {t("summarize.share")}
            </Button>
            <Button variant="ghost" className="gap-2" onClick={reset}>
              <RotateCcw className="h-4 w-4" />
              {t("common.retry")}
            </Button>
          </div>
        </div>
      )}

      {status === "failed" && (
        <div className="flex flex-col items-center gap-4 py-16">
          <p className="text-destructive">{t("common.error")}</p>
          <Button variant="outline" onClick={reset}>
            {t("common.retry")}
          </Button>
        </div>
      )}

      {isLimitReached && (
        <div className="flex flex-col items-center gap-4 rounded-lg border border-yellow-500/50 bg-yellow-500/10 p-8 text-center">
          <Lock className="h-8 w-8 text-yellow-500" />
          <h2 className="text-lg font-semibold text-yellow-500">
            {t("summarize.limitReachedTitle")}
          </h2>
          <p className="text-muted-foreground">
            {t("summarize.limitReachedMessage")}
          </p>
          <div className="flex gap-3">
            <Button asChild>
              <Link href="/pricing">{t("summarize.viewPricing")}</Link>
            </Button>
            <Button variant="ghost" onClick={reset}>
              {t("common.retry")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
