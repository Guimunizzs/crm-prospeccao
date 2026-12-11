import {
  Star,
  MapPin,
  Phone,
  MessageCircle,
  Camera,
  CheckCircle2,
  HeartPulse,
  Scale,
  Ruler,
  Sparkles,
  Clock,
  ShieldCheck,
  CalendarCheck,
  Users,
} from "lucide-react";
import type { PreviaPublica, TemaPrevia } from "@/lib/types";
import { instagramHandle, instagramLink, toWhatsappNumber, whatsappLink } from "@/lib/utils";

const TEMAS: Record<
  TemaPrevia,
  { hero: string; acento: string; botao: string; suave: string; texto: string; icone: typeof HeartPulse }
> = {
  saude: {
    hero: "bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800",
    acento: "text-teal-700",
    botao: "bg-teal-600 hover:bg-teal-700",
    suave: "bg-teal-50",
    texto: "text-teal-100",
    icone: HeartPulse,
  },
  juridico: {
    hero: "bg-gradient-to-br from-slate-800 via-slate-900 to-[#0b1a33]",
    acento: "text-amber-700",
    botao: "bg-amber-600 hover:bg-amber-700",
    suave: "bg-amber-50",
    texto: "text-slate-300",
    icone: Scale,
  },
  construcao: {
    hero: "bg-gradient-to-br from-stone-800 via-stone-900 to-orange-950",
    acento: "text-orange-700",
    botao: "bg-orange-600 hover:bg-orange-700",
    suave: "bg-orange-50",
    texto: "text-stone-300",
    icone: Ruler,
  },
  geral: {
    hero: "bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900",
    acento: "text-blue-700",
    botao: "bg-blue-600 hover:bg-blue-700",
    suave: "bg-blue-50",
    texto: "text-blue-100",
    icone: Sparkles,
  },
};

const ICONES_SERVICO = [CalendarCheck, ShieldCheck, Users, Clock];

function iniciais(nome: string) {
  return nome
    .replace(/^(dra?\.?|dr\.?)\s+/i, "")
    .split(/\s+/)
    .filter((p) => p.length > 2)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}


export function PreviaView({ d }: { d: PreviaPublica }) {
  const p = d.previa;
  const t = TEMAS[p.tema] ?? TEMAS.geral;
  const IconeTema = t.icone;
  const numero = d.whatsapp ?? toWhatsappNumber(d.telefone);
  const linkWpp = numero ? whatsappLink(numero, `Olá! Vim pelo site da ${d.nome}.`) : null;
  const autorNumero = toWhatsappNumber(d.autor?.whatsapp);
  const autorNome = d.autor?.empresa || d.autor?.nome || "um web designer da região";
  const linkAutor = autorNumero
    ? whatsappLink(autorNumero, `Oi! Vi a prévia do site da ${d.nome} e quero saber mais.`)
    : null;
  const cidade = d.cidade?.split(",")[0];
  const ano = new Date().getFullYear();
  const ig = instagramLink(d.instagram);

  return (
    <div className="min-h-screen bg-white text-slate-800">
      {/* Faixa da proposta — deixa claro que é uma prévia */}
      <div className="sticky top-0 z-50 bg-slate-950 px-4 py-2.5 text-center text-sm text-white">
        <span className="opacity-90">
          ✨ <strong>Prévia</strong> criada por {autorNome} para a {d.nome}. Este site ainda não está no ar.
        </span>
        {linkAutor && (
          <a href={linkAutor} target="_blank" rel="noreferrer" className="ml-3 inline-block rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-900 hover:bg-slate-200">
            Quero este site
          </a>
        )}
      </div>

      {/* Cabeçalho */}
      <header className="border-b border-slate-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${t.botao} text-sm font-bold text-white`}>
              {iniciais(d.nome) || <IconeTema size={18} />}
            </div>
            <div className="leading-tight">
              <div className="font-semibold">{d.nome}</div>
              {(d.nicho || cidade) && <div className="text-xs text-slate-500">{[d.nicho, cidade].filter(Boolean).join(" · ")}</div>}
            </div>
          </div>
          <nav className="hidden items-center gap-6 text-sm text-slate-600 md:flex">
            <a href="#servicos" className="hover:text-slate-900">Serviços</a>
            <a href="#sobre" className="hover:text-slate-900">Sobre</a>
            <a href="#contato" className="hover:text-slate-900">Contato</a>
          </nav>
          {linkWpp && (
            <a href={linkWpp} target="_blank" rel="noreferrer" className={`hidden rounded-full px-4 py-2 text-sm font-semibold text-white sm:inline-block ${t.botao}`}>
              {p.cta}
            </a>
          )}
        </div>
      </header>

      {/* Hero */}
      <section className={`${t.hero} relative overflow-hidden text-white`}>
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-[1.4fr_1fr] md:py-28">
          <div>
          {d.nota != null && (
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-sm backdrop-blur">
              <span className="flex">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} size={14} className={i < Math.round(d.nota!) ? "fill-amber-300 text-amber-300" : "text-white/40"} />
                ))}
              </span>
              <span>
                {String(d.nota).replace(".", ",")} no Google{d.avaliacoes ? ` · ${d.avaliacoes} avaliações` : ""}
              </span>
            </div>
          )}
          <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight md:text-6xl">{p.titulo}</h1>
          <p className={`mt-5 max-w-2xl text-lg md:text-xl ${t.texto}`}>{p.subtitulo}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {linkWpp && (
              <a href={linkWpp} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 font-semibold text-white shadow-lg shadow-black/20 hover:bg-[#1ebe5b]">
                <MessageCircle size={18} /> {p.cta}
              </a>
            )}
            {d.maps_url && (
              <a href={d.maps_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/40 px-6 py-3 font-semibold text-white hover:bg-white/10">
                <MapPin size={18} /> Como chegar
              </a>
            )}
          </div>
          </div>
          <div className="hidden md:block">
            <div className="ml-auto max-w-sm rotate-1 rounded-3xl border border-white/20 bg-white/10 p-7 shadow-2xl backdrop-blur-md">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20">
                <IconeTema size={28} />
              </div>
              <p className="mt-5 text-2xl font-semibold leading-snug">{d.nome}</p>
              {cidade && <p className={`mt-1 text-sm ${t.texto}`}>{d.nicho ? `${d.nicho} em ${cidade}` : cidade}</p>}
              <ul className="mt-6 space-y-3 text-sm">
                {p.diferenciais.map((dif) => (
                  <li key={dif} className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-white/80" /> {dif}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Serviços */}
      <section id="servicos" className="mx-auto max-w-6xl px-5 py-20">
        <p className={`text-sm font-semibold uppercase tracking-wider ${t.acento}`}>O que fazemos</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Serviços</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {p.servicos.map((s, i) => {
            const Icone = ICONES_SERVICO[i % ICONES_SERVICO.length];
            return (
              <div key={s.titulo} className="rounded-2xl border border-slate-100 p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${t.suave} ${t.acento}`}>
                  <Icone size={20} />
                </div>
                <h3 className="font-semibold">{s.titulo}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.descricao}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sobre */}
      <section id="sobre" className={t.suave}>
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-2 md:items-center">
          <div>
            <p className={`text-sm font-semibold uppercase tracking-wider ${t.acento}`}>Sobre</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">{d.nome}</h2>
            <p className="mt-5 text-lg leading-relaxed text-slate-700">{p.sobre}</p>
          </div>
          <ul className="space-y-4">
            {p.diferenciais.map((dif) => (
              <li key={dif} className="flex items-center gap-3 rounded-2xl bg-white p-5 shadow-sm">
                <CheckCircle2 className={t.acento} size={22} />
                <span className="font-medium">{dif}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Contato */}
      <section id="contato" className="mx-auto max-w-6xl px-5 py-20">
        <p className={`text-sm font-semibold uppercase tracking-wider ${t.acento}`}>Contato</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Fale com a gente</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {d.endereco && (
            <a href={d.maps_url ?? "#"} target="_blank" rel="noreferrer" className="flex gap-3 rounded-2xl border border-slate-100 p-6 hover:shadow-md">
              <MapPin className={t.acento} />
              <div>
                <div className="font-semibold">Endereço</div>
                <div className="mt-1 text-sm text-slate-600">{d.endereco}</div>
              </div>
            </a>
          )}
          {d.telefone && (
            <a href={`tel:${d.telefone.replace(/\D/g, "")}`} className="flex gap-3 rounded-2xl border border-slate-100 p-6 hover:shadow-md">
              <Phone className={t.acento} />
              <div>
                <div className="font-semibold">Telefone</div>
                <div className="mt-1 text-sm text-slate-600">{d.telefone}</div>
              </div>
            </a>
          )}
          {ig && (
            <a href={ig} target="_blank" rel="noreferrer" className="flex gap-3 rounded-2xl border border-slate-100 p-6 hover:shadow-md">
              <Camera className={t.acento} />
              <div>
                <div className="font-semibold">Instagram</div>
                <div className="mt-1 text-sm text-slate-600">@{instagramHandle(d.instagram)}</div>
              </div>
            </a>
          )}
        </div>
      </section>

      <footer className="border-t border-slate-100 py-8 text-center text-xs text-slate-500">
        © {ano} {d.nome}
        <div className="mt-1">Prévia demonstrativa: textos e imagens ilustrativos, sujeitos a ajustes.</div>
      </footer>

      {linkWpp && (
        <a
          href={linkWpp}
          target="_blank"
          rel="noreferrer"
          aria-label="WhatsApp"
          className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl hover:scale-105"
        >
          <MessageCircle size={26} />
        </a>
      )}
    </div>
  );
}
