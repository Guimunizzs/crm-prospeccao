"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";

export async function salvarSettingsAction(form: FormData) {
  try {
    const { supabase, user } = await requireUser();
    const txt = (k: string) => {
      const v = String(form.get(k) ?? "").trim();
      return v || null;
    };
    const preco = txt("preco_base");
    const { error } = await supabase.from("settings").upsert({
      user_id: user.id,
      nome: txt("nome"),
      empresa: txt("empresa"),
      cidade_base: txt("cidade_base") ?? "Cerquilho, SP",
      whatsapp: txt("whatsapp"),
      instagram: txt("instagram"),
      portfolio_url: txt("portfolio_url"),
      oferta: txt("oferta"),
      preco_base: preco ? Number(preco.replace(/\./g, "").replace(",", ".")) : null,
      tom: txt("tom"),
    });
    if (error) return { erro: error.message };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { erro: (e as Error).message };
  }
}
