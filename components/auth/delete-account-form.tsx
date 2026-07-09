"use client";

import { useActionState } from "react";
import { deleteAccountAction } from "@/lib/actions/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "./submit-button";
import { FieldError } from "./field-error";

export function DeleteAccountForm() {
  const [state, formAction] = useActionState(deleteAccountAction, null);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="password">Mot de passe</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
        <FieldError errors={state?.fieldErrors?.password} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirmation">
          Tapez <span className="font-mono font-semibold">SUPPRIMER</span> pour confirmer
        </Label>
        <Input id="confirmation" name="confirmation" required />
        <FieldError errors={state?.fieldErrors?.confirmation} />
      </div>
      {state?.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      <SubmitButton>Supprimer définitivement mon compte</SubmitButton>
    </form>
  );
}
