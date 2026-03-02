"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isValidThreadUrl } from "@x-summarizer/shared";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ClipboardPaste } from "lucide-react";

interface ThreadUrlInputProps {
  onSubmit: (url: string) => void;
  loading?: boolean;
  submitLabel?: string;
}

export function ThreadUrlInput({
  onSubmit,
  loading,
  submitLabel,
}: ThreadUrlInputProps) {
  const { t } = useTranslation();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setUrl(text);
      setError(null);
    } catch {
      // Clipboard API may not be available
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setError(t("summarize.enterUrl"));
      return;
    }
    if (!isValidThreadUrl(url.trim())) {
      setError(t("summarize.invalidUrl"));
      return;
    }
    setError(null);
    onSubmit(url.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="text-sm text-muted-foreground">
        {t("summarize.urlLabel")}
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            type="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError(null);
            }}
            placeholder={t("summarize.urlPlaceholder")}
            className="pr-10"
            disabled={loading}
          />
          <button
            type="button"
            onClick={handlePaste}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            title={t("summarize.paste")}
          >
            <ClipboardPaste className="h-4 w-4" />
          </button>
        </div>
        <Button type="submit" disabled={loading}>
          {loading ? t("summarize.generating") : submitLabel || t("summarize.submit")}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
