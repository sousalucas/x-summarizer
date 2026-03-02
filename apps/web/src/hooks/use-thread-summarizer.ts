"use client";

import { useState, useCallback, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { api } from "@/lib/api";

type SummaryStatus = "idle" | "pending" | "processing" | "completed" | "failed" | "limit_reached";

interface SummaryResult {
  id: string;
  title: string;
  summary: string;
  authorName?: string;
  authorUsername?: string;
  audioUrl?: string;
}

export function useThreadSummarizer() {
  const queryClient = useQueryClient();
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<SummaryStatus>("idle");

  const submitMutation = useMutation({
    mutationFn: ({ url, format, language }: { url: string; format: "text" | "audio"; language: string }) =>
      api.summarizeThread(url, format, language),
    onSuccess: (data) => {
      setJobId(data.jobId);
      setStatus("pending");
    },
    onError: (err) => {
      if (axios.isAxiosError(err) && err.response?.status === 403) {
        setStatus("limit_reached");
      } else {
        setStatus("failed");
      }
    },
  });

  const pollQuery = useQuery({
    queryKey: ["summary-status", jobId],
    queryFn: () => api.getSummaryStatus(jobId!),
    enabled: !!jobId && (status === "pending" || status === "processing"),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data?.status === "ready" || data?.status === "error") {
        return false;
      }
      return 2000;
    },
  });

  const pollStatus = pollQuery.data?.status;

  useEffect(() => {
    if (pollStatus === "ready" && status !== "completed") {
      setStatus("completed");
    } else if (pollStatus === "summarizing" && status === "pending") {
      setStatus("processing");
    } else if (pollStatus === "generating_audio" && status === "pending") {
      setStatus("processing");
    } else if (pollStatus === "error" && status !== "failed") {
      setStatus("failed");
    }
  }, [pollStatus, status]);

  const summary = pollQuery.data?.summary;
  const result: SummaryResult | null =
    status === "completed" && summary
      ? {
          id: summary.jobId || jobId!,
          title: summary.title || "",
          summary: summary.summaryText || "",
          authorName: pollQuery.data.authorName,
          authorUsername: pollQuery.data.authorUsername,
          audioUrl: summary.audioUrl,
        }
      : null;

  const submit = useCallback(
    (url: string, format: "text" | "audio", language: string = "en") => {
      setStatus("idle");
      setJobId(null);
      submitMutation.mutate({ url, format, language });
    },
    [submitMutation]
  );

  const reset = useCallback(() => {
    setStatus("idle");
    setJobId(null);
    queryClient.removeQueries({ queryKey: ["summary-status"] });
  }, [queryClient]);

  return {
    submit,
    reset,
    status,
    result,
    isSubmitting: submitMutation.isPending,
    isLimitReached: status === "limit_reached",
    error: submitMutation.error || pollQuery.error,
  };
}
