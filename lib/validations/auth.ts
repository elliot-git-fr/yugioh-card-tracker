import { z } from "zod";

// 12+ chars, at least one lowercase, one uppercase, one digit, one symbol.
export const passwordSchema = z
  .string()
  .min(12, "Le mot de passe doit contenir au moins 12 caractères")
  .max(128)
  .regex(/[a-z]/, "Le mot de passe doit contenir une minuscule")
  .regex(/[A-Z]/, "Le mot de passe doit contenir une majuscule")
  .regex(/[0-9]/, "Le mot de passe doit contenir un chiffre")
  .regex(/[^a-zA-Z0-9]/, "Le mot de passe doit contenir un caractère spécial");

export const emailSchema = z.string().trim().toLowerCase().email("Adresse e-mail invalide");

export const registerSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Mot de passe requis"),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });

export const mfaVerifySchema = z.object({
  factorId: z.string().min(1),
  challengeId: z.string().min(1),
  code: z.string().length(6, "Le code doit contenir 6 chiffres").regex(/^\d{6}$/),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Mot de passe requis pour confirmer"),
  confirmation: z.literal("SUPPRIMER"),
});
