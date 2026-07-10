import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

const ACCENT_CLASSES = {
  primary: { border: "border-l-primary", icon: "bg-primary/10 text-primary" },
  success: { border: "border-l-success", icon: "bg-success/10 text-success" },
  warning: { border: "border-l-warning", icon: "bg-warning/10 text-warning" },
} as const;

export function StatCard({
  label,
  value,
  icon: Icon,
  accent = "primary",
  className,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  accent?: keyof typeof ACCENT_CLASSES;
  className?: string;
}) {
  const accentClasses = ACCENT_CLASSES[accent];
  return (
    <Card className={cn("gap-2 border-l-2 py-4", accentClasses.border, className)}>
      <CardContent className="flex items-center justify-between px-4">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-semibold tracking-tight">{value}</p>
        </div>
        <div className={cn("flex size-9 items-center justify-center rounded-lg", accentClasses.icon)}>
          <Icon className="size-4.5" />
        </div>
      </CardContent>
    </Card>
  );
}
