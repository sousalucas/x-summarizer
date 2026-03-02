import { createClient } from "@/lib/supabase/server";
import { LibraryGrid } from "@/components/library-grid";

export const metadata = {
  title: "Thread Library | X Summarizer",
  description:
    "Browse a growing collection of summarized X/Twitter threads on tech, business, culture, and more.",
};

async function getSummaries() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("thread_summaries")
    .select("id, title, summary_text, author_name, author_username, url")
    .order("created_at", { ascending: false })
    .limit(50);

  return (data || []).map((s) => ({
    id: s.id,
    title: s.title,
    summary: s.summary_text,
    authorName: s.author_name,
    authorUsername: s.author_username,
    url: s.url,
  }));
}

export default async function LibraryPage() {
  const summaries = await getSummaries();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="mb-8 text-2xl font-bold">Thread Library</h1>
      <LibraryGrid summaries={summaries} />
    </div>
  );
}
