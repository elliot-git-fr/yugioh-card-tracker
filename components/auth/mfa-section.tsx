"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  cancelMfaEnrollmentAction,
  confirmMfaEnrollmentAction,
  disableMfaAction,
  enrollMfaAction,
} from "@/lib/actions/mfa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type Factor = { id: string; status: string };

export function MfaSection({ initialFactor }: { initialFactor: Factor | null }) {
  const router = useRouter();
  const t = useTranslations("settings.security.mfa");
  const tButtons = useTranslations("buttons");
  const [pending, startTransition] = useTransition();
  const [enrollment, setEnrollment] = useState<{ factorId: string; qrCode: string } | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [factor, setFactor] = useState(initialFactor);

  function startEnroll() {
    setError(null);
    startTransition(async () => {
      const result = await enrollMfaAction();
      if (result.status === "error") {
        setError(result.error);
        return;
      }
      setEnrollment({ factorId: result.factorId, qrCode: result.qrCode });
    });
  }

  function cancelEnroll() {
    if (!enrollment) return;
    const factorId = enrollment.factorId;
    setEnrollment(null);
    setCode("");
    startTransition(async () => {
      await cancelMfaEnrollmentAction(factorId);
    });
  }

  function confirmEnroll() {
    if (!enrollment) return;
    setError(null);
    startTransition(async () => {
      const result = await confirmMfaEnrollmentAction(enrollment.factorId, code);
      if (result.status === "error") {
        setError(result.error);
        return;
      }
      setFactor({ id: enrollment.factorId, status: "verified" });
      setEnrollment(null);
      setCode("");
      toast.success(t("enrolledSuccess"));
      router.refresh();
    });
  }

  function disable() {
    if (!factor) return;
    startTransition(async () => {
      const result = await disableMfaAction(factor.id);
      if (result.status === "error") {
        toast.error(result.error);
        return;
      }
      setFactor(null);
      toast.success(t("disabledSuccess"));
      router.refresh();
    });
  }

  if (factor) {
    return (
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">{t("enabledTitle")}</p>
          <p className="text-sm text-muted-foreground">{t("enabledDescription")}</p>
        </div>
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="outline" disabled={pending} />}>
            {t("disable")}
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("disableConfirmTitle")}</AlertDialogTitle>
              <AlertDialogDescription>{t("disableConfirmDescription")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{tButtons("cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={disable}>{t("disable")}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  if (enrollment) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">{t("scanInstructions")}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={enrollment.qrCode} alt={t("qrCodeAlt")} className="size-40 rounded-md border p-2" />
        <div className="space-y-2">
          <Label htmlFor="mfa-code">{t("verificationCode")}</Label>
          <Input
            id="mfa-code"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="123456"
          />
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <div className="flex gap-2">
          <Button onClick={confirmEnroll} disabled={pending || code.length !== 6}>
            {tButtons("confirm")}
          </Button>
          <Button variant="ghost" onClick={cancelEnroll} disabled={pending}>
            {tButtons("cancel")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium">{t("disabledTitle")}</p>
        <p className="text-sm text-muted-foreground">{t("disabledDescription")}</p>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button onClick={startEnroll} disabled={pending}>
        {t("enable")}
      </Button>
    </div>
  );
}
