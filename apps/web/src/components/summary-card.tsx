import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface SummaryCardProps {
  title: string;
  summary: string;
  authorName?: string;
  authorUsername?: string;
  compact?: boolean;
}

export function SummaryCard({
  title,
  summary,
  authorName,
  authorUsername,
  compact,
}: SummaryCardProps) {
  return (
    <Card className="border-border bg-card">
      <CardHeader className={compact ? "pb-2" : undefined}>
        {authorName && (
          <div className="flex items-center gap-3 mb-2">
            <div>
              <p className="text-sm font-medium">{authorName}</p>
              {authorUsername && (
                <p className="text-xs text-muted-foreground">
                  @{authorUsername}
                </p>
              )}
            </div>
          </div>
        )}
        <CardTitle className={compact ? "text-base" : "text-xl"}>
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <CardDescription className="text-sm leading-relaxed text-foreground/80 whitespace-pre-wrap">
          {compact ? summary.slice(0, 200) + (summary.length > 200 ? "..." : "") : summary}
        </CardDescription>
      </CardContent>
    </Card>
  );
}
