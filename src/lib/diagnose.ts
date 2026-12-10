import "server-only";
import type { Diagnostico } from "./types";
import { isSiteSocial, instagramHandle } from "./utils";

async function fetchComTimeout(url: string, ms: number, init?: RequestInit) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal, cache: "no-store" });
  } finally {
    clearTimeout(t);
  }
}

function normalizarUrl(site: string) {
  return /^https?:\/\//i.test(site) ? site : `https://${site}`;
}

async function pageSpeed(url: string) {
  const params = new URLSearchParams({ url, strategy: "mobile" });
  params.append("category", "performance");
  params.append("category", "seo");
  if (process.env.PAGESPEED_API_KEY) params.set("key", process.env.PAGESPEED_API_KEY);
  try {
    const res = await fetchComTimeout(
      `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params}`,
      45000,
    );
    if (!res.ok) return { perf: null, seo: null };
    const data = await res.json();
    const cats = data?.lighthouseResult?.categories ?? {};
    const pct = (v: unknown) => (typeof v === "number" ? Math.round(v * 100) : null);
    return { perf: pct(cats.performance?.score), seo: pct(cats.seo?.score) };
  } catch {
    return { perf: null, seo: null };
  }
}

/**
 * Analisa o site da empresa e devolve problemas, pontos fortes e um score
 * de OPORTUNIDADE de 0 a 10 (10 = precisa muito de um site novo).
 */
export async function diagnosticarSite(
  site: string | null,
  opcoes: { pageSpeed?: boolean } = {},
): Promise<{ diagnostico: Diagnostico; score: number }> {
  if (!site) {
    return {
      score: 10,
      diagnostico: {
        temSite: false,
        problemas: ["Não tem site: quem pesquisa no Google acha só o perfil do Maps (ou o concorrente)."],
        pontosFortes: [],
      },
    };
  }

  if (isSiteSocial(site)) {
    return {
      score: 9,
      diagnostico: {
        temSite: false,
        siteSocial: true,
        urlFinal: site,
        instagramEncontrado: instagramHandle(site),
        problemas: [
          "O \"site\" no Google é uma rede social/link de bio — não tem site próprio.",
          "Sem site, não aparece bem no Google e passa menos credibilidade que os concorrentes.",
        ],
        pontosFortes: ["Já é ativo nas redes sociais."],
      },
    };
  }

  const url = normalizarUrl(site);
  const problemas: string[] = [];
  const pontosFortes: string[] = [];
  const diag: Diagnostico = { temSite: true, problemas, pontosFortes };
  let pontos = 0;

  let html = "";
  try {
    const inicio = Date.now();
    const res = await fetchComTimeout(url, 15000, {
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Mobile Safari/537.36",
        "Accept-Language": "pt-BR,pt;q=0.9",
      },
    });
    html = await res.text();
    diag.tempoMs = Date.now() - inicio;
    diag.urlFinal = res.url || url;

    if (!res.ok) {
      problemas.push(`O site respondeu com erro (${res.status}) — pode estar fora do ar.`);
      pontos += 6;
    }
  } catch {
    // Tenta http:// se o https falhou
    try {
      const res = await fetchComTimeout(url.replace(/^https:/, "http:"), 10000, { redirect: "follow" });
      html = await res.text();
      diag.urlFinal = res.url;
    } catch {
      diag.erro = "Não foi possível abrir o site.";
      problemas.push("O site não abre (fora do ar, domínio vencido ou muito lento).");
      return { score: 9, diagnostico: diag };
    }
  }

  const lower = html.toLowerCase();

  diag.https = (diag.urlFinal ?? url).startsWith("https://");
  if (diag.https) pontosFortes.push("Tem HTTPS (cadeado de segurança).");
  else {
    problemas.push("Sem HTTPS: o navegador mostra \"Não seguro\" para os visitantes.");
    pontos += 2;
  }

  diag.responsivo = /<meta[^>]+name=["']?viewport/i.test(html);
  if (diag.responsivo) pontosFortes.push("Tem versão para celular (viewport).");
  else {
    problemas.push("Não é adaptado para celular — a maioria dos clientes acessa pelo celular.");
    pontos += 3;
  }

  if (diag.tempoMs != null && diag.tempoMs > 4000) {
    problemas.push(`Demorou ${(diag.tempoMs / 1000).toFixed(1)}s para responder — visitante desiste.`);
    pontos += 1;
  }

  diag.temWhatsapp = /(wa\.me\/|api\.whatsapp\.com|whatsapp:\/\/|web\.whatsapp\.com)/i.test(html);
  if (diag.temWhatsapp) pontosFortes.push("Tem botão/link de WhatsApp.");
  else {
    problemas.push("Não tem botão de WhatsApp — perde contato rápido de quem visita.");
    pontos += 1;
  }

  const titulo = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim();
  diag.temTitulo = !!titulo && titulo.length > 3;
  diag.temDescricao = /<meta[^>]+name=["']?description["']?[^>]+content=["'][^"']{20,}/i.test(html);
  if (!diag.temTitulo || !diag.temDescricao) {
    problemas.push("SEO básico incompleto (título/descrição) — aparece mal no Google.");
    pontos += 1;
  }

  const anos = [...lower.matchAll(/(?:©|&copy;|copyright)\s*(?:[^0-9<]{0,20})?((?:19|20)\d{2})(?:\s*[-–]\s*((?:19|20)\d{2}))?/g)].map(
    (m) => Number(m[2] ?? m[1]),
  );
  diag.anoCopyright = anos.length ? Math.max(...anos) : null;
  const anoAtual = new Date().getFullYear();
  if (diag.anoCopyright && diag.anoCopyright <= anoAtual - 3) {
    problemas.push(`Rodapé com ano ${diag.anoCopyright} — passa a impressão de site abandonado.`);
    pontos += 1;
  }

  if (/wix\.com|wixsite|parked|domain for sale|este domínio|hostgator.*suspended|account suspended/i.test(lower)) {
    problemas.push("Site em plataforma genérica/gratuita ou página de domínio estacionado.");
    pontos += 2;
  }

  const ig = html.match(/instagram\.com\/([A-Za-z0-9_.]{2,30})/i)?.[0];
  diag.instagramEncontrado = instagramHandle(ig ?? null);
  diag.emailEncontrado =
    html.match(/mailto:([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/i)?.[1] ?? null;

  if (opcoes.pageSpeed !== false) {
    const psi = await pageSpeed(diag.urlFinal ?? url);
    diag.psiPerformance = psi.perf;
    diag.psiSeo = psi.seo;
    if (psi.perf != null) {
      if (psi.perf < 50) {
        problemas.push(`Nota de velocidade no celular: ${psi.perf}/100 (Google PageSpeed) — lento.`);
        pontos += 2;
      } else if (psi.perf >= 85) pontosFortes.push(`Rápido no celular (${psi.perf}/100 no PageSpeed).`);
    }
    if (psi.seo != null && psi.seo < 80) {
      problemas.push(`Nota de SEO: ${psi.seo}/100 — dá para melhorar a posição no Google.`);
      pontos += 1;
    }
  }

  return { score: Math.max(0, Math.min(10, pontos)), diagnostico: diag };
}
