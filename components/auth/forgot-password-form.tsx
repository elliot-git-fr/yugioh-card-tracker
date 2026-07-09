"use client";

import { useActionState } from "react";
import { forgotPasswordAction } from "@/lib/actions/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "./submit-button";
import { FieldError } from "./field-error";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, null);
  const submitted = !pending && state !== null && !state.error && !state.fieldErrors;

  if (submitted) {
    return (
      <p className="rounded-md bg-muted p-3 text-sm">
        Si un compte existe avec cette adresse, un e-mail de réinitialisation vient d&apos;être envoyé.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
        <FieldError errors={state?.fieldErrors?.email} />
      </div>
      {state?.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      <SubmitButton>Envoyer le lien de réinitialisation</SubmitButton>
    </form>
  );
}
