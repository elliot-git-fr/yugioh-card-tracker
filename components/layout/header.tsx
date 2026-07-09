import { logoutAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./theme-toggle";
import { LogOut } from "lucide-react";

export function Header({ email }: { email: string }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b px-4 md:px-6">
      <span className="text-sm text-muted-foreground">{email}</span>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <form action={logoutAction}>
          <Button variant="ghost" size="icon" type="submit" aria-label="Se déconnecter">
            <LogOut className="size-4" />
          </Button>
        </form>
      </div>
    </header>
  );
}
