import { createClient } from "@/lib/supabase/server";
import { SummaryCard } from "@/components/summary-card";
import { AudioPlayerClient } from "./audio-player-client";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ id: string }>;
}

async function getSummary(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("thread_summaries")
    .select("*")
    .eq("id", id)
    .single();
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const summary = await getSummary(id);
  if (!summary) return { title: "Thread not found" };

  const description = summary.summary_text?.slice(0, 160);

  return {
    title: `${summary.title} | X Summarizer`,
    description,
    openGraph: {
      title: summary.title,
      description,
      type: "article",
      ...(summary.author_name && { authors: [summary.author_name] }),
    },
    twitter: {
      card: "summary_large_image",
      title: summary.title,
      description,
    },
  };
}

export default async function ThreadPage({ params }: Props) {
  const { id } = await params;
  const summary = await getSummary(id);

  if (!summary) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 space-y-6">
      <SummaryCard
        title={summary.title}
        summary={summary.summary_text}
        authorName={summary.author_name}
        authorUsername={summary.author_username}
      />
      {summary.audio_url && (
        <AudioPlayerClient
          audioUrl={summary.audio_url}
          title={summary.title}
        />
      )}
    </div>
  );
}
