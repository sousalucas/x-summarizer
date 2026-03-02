"use client";

import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { LogOut } from "lucide-react";

export default function SettingsPage() {
  const { t, i18n } = useTranslation();
  const { user, signOut } = useAuth();

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 space-y-6">
      <h1 className="text-2xl font-bold">{t("settings.title")}</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("settings.profile")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <p className="font-medium">{user?.email}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("settings.language")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            {["en", "pt"].map((lng) => (
              <Button
                key={lng}
                variant={i18n.language === lng ? "default" : "outline"}
                size="sm"
                onClick={() => i18n.changeLanguage(lng)}
              >
                {t(`language.${lng}`)}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Separator />

      <Button variant="destructive" className="gap-2" onClick={signOut}>
        <LogOut className="h-4 w-4" />
        {t("settings.signOut")}
      </Button>
    </div>
  );
}
