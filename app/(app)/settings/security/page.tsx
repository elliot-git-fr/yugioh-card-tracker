import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MfaSection } from "@/components/auth/mfa-section";
import { DeleteAccountForm } from "@/components/auth/delete-account-form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default async function SecurityPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.listFactors();
  const verifiedTotp = data?.totp.find((f) => f.status === "verified") ?? null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Sécurité</h1>
        <p className="text-sm text-muted-foreground">Gérez l&apos;authentification et la sécurité de votre compte</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Double authentification (MFA)</CardTitle>
          <CardDescription>Protégez votre compte avec un code à usage unique</CardDescription>
        </CardHeader>
        <CardContent>
          <MfaSection initialFactor={verifiedTotp ? { id: verifiedTotp.id, status: verifiedTotp.status } : null} />
        </CardContent>
      </Card>

      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="text-base text-destructive">Zone de danger</CardTitle>
          <CardDescription>Cette action est irréversible</CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog>
            <DialogTrigger render={<Button variant="destructive" />}>Supprimer mon compte</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Supprimer votre compte</DialogTitle>
              </DialogHeader>
              <p className="text-sm text-muted-foreground">
                Toutes vos données (collection, historique) seront définitivement supprimées.
              </p>
              <DeleteAccountForm />
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
