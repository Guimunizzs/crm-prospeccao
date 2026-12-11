import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { PreviaPublica } from "@/lib/types";
import { PreviaView } from "./PreviaView";

export const metadata: Metadata = {
  title: "Prévia do site",
  robots: { index: false, follow: false },
};

export default async function PreviaPage({ params }: PageProps<"/p/[token]">) {
  const { token } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Não conta a visita quando é você (logado) abrindo a própria prévia.
  const { data } = await supabase.rpc("abrir_previa", { p_token: token, p_contar: !user });
  if (!data) notFound();

  const d = data as PreviaPublica;
  return <PreviaView d={d} />;
}
