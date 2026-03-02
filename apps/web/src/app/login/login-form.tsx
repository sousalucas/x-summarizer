"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Mail } from "lucide-react";

export function LoginForm() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getRedirectUrl = () => {
    const origin = window.location.origin;
    return `${origin}/auth/callback?redirect=${encodeURIComponent(redirectTo)}`;
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: getRedirectUrl() },
    });

    setLoading(false);
    if (error) {
      setError(t("login.failedMagicLink"));
    } else {
      setMagicLinkSent(true);
    }
  };

  const handleOAuth = async (provider: "twitter" | "google") => {
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: getRedirectUrl() },
    });
    if (error) {
      setError(t("login.failedOAuth", { provider }));
    }
  };

  if (magicLinkSent) {
    return (
      <div className="mx-auto flex max-w-sm flex-col items-center px-4 py-20">
        <Card className="w-full">
          <CardHeader className="text-center">
            <Mail className="mx-auto h-10 w-10 text-primary" />
            <CardTitle className="mt-4">{t("login.checkEmail")}</CardTitle>
            <CardDescription>
              {t("login.magicLinkSent", { email })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => {
                setMagicLinkSent(false);
                setEmail("");
              }}
            >
              {t("login.useDifferentEmail")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-sm flex-col items-center px-4 py-20">
      <Card className="w-full">
        <CardHeader className="text-center">
          <CardTitle>{t("login.title")}</CardTitle>
          <CardDescription>{t("login.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => handleOAuth("twitter")}
            >
              {t("login.signInWithX")}
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => handleOAuth("google")}
            >
              {t("login.signInWithGoogle")}
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-xs text-muted-foreground">
              {t("login.or")}
            </span>
            <Separator className="flex-1" />
          </div>

          <form onSubmit={handleMagicLink} className="space-y-3">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("login.emailPlaceholder")}
              required
              disabled={loading}
            />
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t("common.loading") : t("login.sendMagicLink")}
            </Button>
          </form>

          {error && (
            <p className="text-center text-sm text-destructive">{error}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
