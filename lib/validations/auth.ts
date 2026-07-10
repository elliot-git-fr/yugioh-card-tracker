import { z } from "zod";

/** Translator shape expected from `getTranslations("auth.validation")`. */
type ValidationT = (key: string) => string;

// 12+ chars, at least one lowercase, one uppercase, one digit, one symbol.
export function createPasswordSchema(t: ValidationT) {
  return z
    .string()
    .min(12, t("passwordMinLength"))
    .max(128)
    .regex(/[a-z]/, t("passwordLowercase"))
    .regex(/[A-Z]/, t("passwordUppercase"))
    .regex(/[0-9]/, t("passwordDigit"))
    .regex(/[^a-zA-Z0-9]/, t("passwordSymbol"));
}

export function createEmailSchema(t: ValidationT) {
  return z.string().trim().toLowerCase().email(t("invalidEmail"));
}

export function createRegisterSchema(t: ValidationT) {
  return z
    .object({
      email: createEmailSchema(t),
      password: createPasswordSchema(t),
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t("passwordMismatch"),
      path: ["confirmPassword"],
    });
}

export function createLoginSchema(t: ValidationT) {
  return z.object({
    email: createEmailSchema(t),
    password: z.string().min(1, t("passwordRequired")),
  });
}

export function createForgotPasswordSchema(t: ValidationT) {
  return z.object({
    email: createEmailSchema(t),
  });
}

export function createResetPasswordSchema(t: ValidationT) {
  return z
    .object({
      password: createPasswordSchema(t),
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t("passwordMismatch"),
      path: ["confirmPassword"],
    });
}

export function createMfaVerifySchema(t: ValidationT) {
  return z.object({
    factorId: z.string().min(1),
    challengeId: z.string().min(1),
    code: z.string().length(6, t("invalidCode")).regex(/^\d{6}$/),
  });
}

export function createDeleteAccountSchema(
  t: ValidationT,
  confirmationWord: string,
  confirmationMismatch: string,
) {
  return z.object({
    password: z.string().min(1, t("passwordRequiredConfirm")),
    confirmation: z.literal(confirmationWord, confirmationMismatch),
  });
}
