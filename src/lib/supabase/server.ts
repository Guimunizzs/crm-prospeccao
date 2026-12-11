import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";

export async function createClient() {
  const cookieStore = await cookies();
  // O cliente do Supabase lê o relógio (Date.now) ao carregar a sessão:
  // avisa o Next que daqui em diante é dado por requisição, não estático.
  await io();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Chamado de um Server Component: a sessão é renovada no proxy.
          }
        },
      },
    },
  );
}

/** Retorna o cliente e o usuário logado (ou lança erro). */
export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sessão expirada. Faça login novamente.");
  return { supabase, user };
}
