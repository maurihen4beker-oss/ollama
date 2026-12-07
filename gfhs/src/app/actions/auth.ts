"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { CITIES, normalizeBjPhone } from "@/lib/constants";
import { withError } from "@/lib/session";

const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/espace";
};

export async function signIn(form: FormData) {
  const next = safeNext(form.get("suite"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  });
  if (error) redirect(withError(`/connexion?suite=${encodeURIComponent(next)}`, "E-mail ou mot de passe incorrect."));
  redirect(next);
}

const SignUp = z.object({
  full_name: z.string().trim().min(3, "Indiquez votre nom complet."),
  email: z.email("Adresse e-mail invalide."),
  phone: z.string(),
  city: z.enum(CITIES, { error: "Choisissez une ville." }),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères."),
  role: z.enum(["client", "provider"]),
  consent: z.literal("on", { error: "Vous devez accepter la politique de confidentialité et les conditions d'utilisation." }),
  marketing: z.string().optional(),
});

export async function signUp(form: FormData) {
  const role = form.get("role") === "provider" ? "provider" : "client";
  const back = `/inscription?role=${role}`;
  const parsed = SignUp.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(withError(back, parsed.error.issues[0].message));
  const d = parsed.data;
  const phone = normalizeBjPhone(d.phone);
  if (!phone) redirect(withError(back, "Numéro de téléphone béninois invalide (ex. 01 97 00 00 00)."));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: d.email,
    password: d.password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm`,
      data: {
        full_name: d.full_name,
        phone,
        city: d.city,
        role: d.role,
        consent_at: new Date().toISOString(),
        marketing_opt_in: d.marketing === "on",
      },
    },
  });
  if (error) redirect(withError(back, error.message.includes("registered") ? "Un compte existe déjà avec cet e-mail." : "Inscription impossible pour le moment. Réessayez."));
  if (!data.session) redirect("/connexion?ok=" + encodeURIComponent("Compte créé. Confirmez votre adresse e-mail via le lien reçu, puis connectez-vous."));
  redirect(d.role === "provider" ? "/prestataire/profil" : "/espace");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
