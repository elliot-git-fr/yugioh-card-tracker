"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { deleteAccountAction } from "@/lib/actions/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "./submit-button";
import { FieldError } from "./field-error";

export function DeleteAccountForm() {
  const [state, formAction] = useActionState(deleteAccountAction, null);
  const t = useTranslations("settings.security.dangerZone");

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="password">{t("password")}</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
        <FieldError errors={state?.fieldErrors?.password} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirmation">
          {t.rich("confirmationLabel", {
            word: t("confirmationWord"),
            b: (chunks) => <span className="font-mono font-semibold">{chunks}</span>,
          })}
        </Label>
        <Input id="confirmation" name="confirmation" required />
        <FieldError errors={state?.fieldErrors?.confirmation} />
      </div>
      {state?.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      <SubmitButton>{t("submit")}</SubmitButton>
    </form>
  );
}
