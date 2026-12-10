import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { diagnosticarSite } from "@/lib/diagnose";
import { instagramHandle } from "@/lib/utils";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const { leadId, pageSpeed = true } = (await req.json()) as { leadId: string; pageSpeed?: boolean };
    const { supabase } = await requireUser();

    const { data: lead, error } = await supabase
      .from("leads")
      .select("id, site, instagram, email")
      .eq("id", leadId)
      .single();
    if (error || !lead) return NextResponse.json({ error: "Lead não encontrado." }, { status: 404 });

    const { diagnostico, score } = await diagnosticarSite(lead.site, { pageSpeed });

    const update: Record<string, unknown> = {
      diagnostico,
      score,
      diagnosticado_em: new Date().toISOString(),
    };
    if (!lead.instagram && diagnostico.instagramEncontrado) update.instagram = instagramHandle(diagnostico.instagramEncontrado);
    if (!lead.email && diagnostico.emailEncontrado) update.email = diagnostico.emailEncontrado;

    await supabase.from("leads").update(update).eq("id", leadId);
    await supabase.from("activities").insert({
      lead_id: leadId,
      tipo: "diagnostico",
      conteudo: `Diagnóstico: oportunidade ${score}/10 — ${diagnostico.problemas.length} problema(s) encontrado(s).`,
    });

    return NextResponse.json({ diagnostico, score });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
