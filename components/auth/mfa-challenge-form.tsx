"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { verifyMfaAction } from "@/lib/actions/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "./submit-button";
import { FieldError } from "./field-error";

export function MfaChallengeForm({ factorId, challengeId }: { factorId: string; challengeId: string }) {
  const [state, formAction] = useActionState(verifyMfaAction, null);
  const t = useTranslations("auth.mfaChallenge");

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="factorId" value={factorId} />
      <input type="hidden" name="challengeId" value={challengeId} />
      <div className="space-y-2">
        <Label htmlFor="code">{t("code")}</Label>
        <Input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="123456"
          autoFocus
          required
        />
        <FieldError errors={state?.fieldErrors?.code} />
      </div>
      {state?.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      <SubmitButton>{t("submit")}</SubmitButton>
    </form>
  );
}
