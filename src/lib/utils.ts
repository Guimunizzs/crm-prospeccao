export { clsx as cn } from "clsx";

/** Só dígitos. */
export function digits(v: string | null | undefined) {
  return (v ?? "").replace(/\D/g, "");
}

/**
 * Normaliza um telefone brasileiro para o formato do wa.me (55 + DDD + número).
 * Aceita "(15) 99999-1234", "+55 15 3384-1234" etc.
 */
export function toWhatsappNumber(v: string | null | undefined): string | null {
  let d = digits(v);
  if (!d) return null;
  if (d.startsWith("0")) d = d.replace(/^0+/, "");
  if (!d.startsWith("55")) d = "55" + d;
  // 55 + DDD (2) + 8 ou 9 dígitos
  if (d.length < 12 || d.length > 13) return null;
  return d;
}

/** Celular = 9 dígitos começando com 9 depois do DDD. */
export function isCelular(v: string | null | undefined) {
  const d = toWhatsappNumber(v);
  if (!d) return false;
  const local = d.slice(4);
  return local.length === 9 && local.startsWith("9");
}

export function whatsappLink(numero: string, texto?: string) {
  const base = `https://wa.me/${numero}`;
  return texto ? `${base}?text=${encodeURIComponent(texto)}` : base;
}

export function instagramHandle(v: string | null | undefined): string | null {
  if (!v) return null;
  const m = v.match(/instagram\.com\/([A-Za-z0-9_.]+)/i);
  const h = (m ? m[1] : v).replace(/^@/, "").trim();
  if (!h || ["p", "reel", "explore", "accounts"].includes(h.toLowerCase())) return null;
  return h;
}

export function instagramLink(v: string | null | undefined) {
  const h = instagramHandle(v);
  return h ? `https://instagram.com/${h}` : null;
}

export function brl(v: number | null | undefined) {
  if (v == null) return "—";
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Data de hoje (fuso de São Paulo) no formato AAAA-MM-DD. */
export function hojeISO(offsetDias = 0) {
  const d = new Date(Date.now() + offsetDias * 86400000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
}

export function dataBR(iso: string | null | undefined) {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export function dataHoraBR(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Sites que na verdade são redes sociais/agregadores (= não tem site próprio). */
export function isSiteSocial(url: string | null | undefined) {
  if (!url) return false;
  return /(instagram\.com|facebook\.com|fb\.com|linktr\.ee|linktree|wa\.me|whatsapp\.com|tiktok\.com|doctoralia|bit\.ly|beacons\.ai|linkme)/i.test(
    url,
  );
}

/** Score prévio ao importar (antes do diagnóstico completo). */
export function scorePrevio(site: string | null | undefined): number | null {
  if (!site) return 10;
  if (isSiteSocial(site)) return 9;
  return null;
}

/** Data/hora ISO de N dias atrás. */
export function diasAtrasISO(dias: number) {
  return new Date(Date.now() - dias * 86400000).toISOString();
}
