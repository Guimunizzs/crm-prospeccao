"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Search, Star, Globe, Phone, MapPin, CheckCircle2, Loader2, Download, X } from "lucide-react";
import { NICHE_GROUPS, CIDADES_REGIAO } from "@/lib/constants";
import type { PlaceResult } from "@/lib/types";
import { cn, isSiteSocial } from "@/lib/utils";
import { buscarAction, importarAction } from "./actions";

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-xs transition",
        ativo ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-slate-400",
      )}
    >
      {children}
    </button>
  );
}

export function ProspectSearch({ cidadeBase }: { cidadeBase: string }) {
  const [nichos, setNichos] = useState<string[]>(["Dentista"]);
  const [nichoLivre, setNichoLivre] = useState("");
  const [cidades, setCidades] = useState<string[]>([cidadeBase]);
  const [cidadeLivre, setCidadeLivre] = useState("");
  const [resultados, setResultados] = useState<PlaceResult[] | null>(null);
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [filtro, setFiltro] = useState<"todos" | "sem_site" | "com_site">("todos");
  const [filtroCidade, setFiltroCidade] = useState("");
  const [diagnosticar, setDiagnosticar] = useState(true);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [buscando, startBusca] = useTransition();
  const [importando, startImport] = useTransition();

  const listaCidades = useMemo(
    () => [...new Set([cidadeBase, ...CIDADES_REGIAO, ...cidades])],
    [cidadeBase, cidades],
  );

  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  function buscar() {
    setMsg(null);
    startBusca(async () => {
      const r = await buscarAction(nichos, cidades);
      if (r.erro) {
        setMsg({ tipo: "erro", texto: r.erro });
        return;
      }
      setResultados(r.resultados ?? []);
      setSelecionados(new Set());
      setFiltroCidade("");
    });
  }

  const visiveis = (resultados ?? []).filter(
    (r) =>
      (filtro === "sem_site" ? (r.scorePrevio ?? 0) >= 9 : filtro === "com_site" ? r.scorePrevio == null : true) &&
      (!filtroCidade || r.cidade === filtroCidade),
  );
  const cidadesResultado = [...new Set((resultados ?? []).map((r) => r.cidade))];
  const selecionaveis = visiveis.filter((r) => !r.jaImportado);
  const todosVisiveisSelecionados = selecionaveis.length > 0 && selecionaveis.every((r) => selecionados.has(r.place_id));
  const ocultosSelecionados = selecionados.size - visiveis.filter((r) => selecionados.has(r.place_id)).length;

  function selecionarVisiveis() {
    setSelecionados(new Set([...selecionados, ...selecionaveis.map((r) => r.place_id)]));
  }
  function desmarcarVisiveis() {
    const s = new Set(selecionados);
    visiveis.forEach((r) => s.delete(r.place_id));
    setSelecionados(s);
  }

  function importar() {
    const escolhidos = (resultados ?? []).filter((r) => selecionados.has(r.place_id));
    setMsg(null);
    startImport(async () => {
      const r = await importarAction(escolhidos, diagnosticar);
      if (r.erro) {
        setMsg({ tipo: "erro", texto: r.erro });
        return;
      }
      setMsg({ tipo: "ok", texto: `${r.importados} lead(s) adicionados ao funil.` });
      setResultados((prev) =>
        (prev ?? []).map((x) => (selecionados.has(x.place_id) ? { ...x, jaImportado: true } : x)),
      );
      setSelecionados(new Set());
    });
  }

  return (
    <div className="space-y-6">
      <div className="card space-y-5 p-5">
        <div>
          <p className="label">Nichos</p>
          <div className="space-y-3">
            {NICHE_GROUPS.map((g) => (
              <div key={g.grupo}>
                <p className="mb-1.5 text-xs text-slate-500">{g.grupo}</p>
                <div className="flex flex-wrap gap-1.5">
                  {g.nichos.map((n) => (
                    <Chip key={n} ativo={nichos.includes(n)} onClick={() => setNichos(toggle(nichos, n))}>
                      {n}
                    </Chip>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-1.5">
              {nichos
                .filter((n) => !NICHE_GROUPS.some((g) => (g.nichos as readonly string[]).includes(n)))
                .map((n) => (
                  <Chip key={n} ativo onClick={() => setNichos(toggle(nichos, n))}>
                    {n} <X size={10} className="inline" />
                  </Chip>
                ))}
            </div>
            <form
              className="flex max-w-sm gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (nichoLivre.trim()) setNichos([...new Set([...nichos, nichoLivre.trim()])]);
                setNichoLivre("");
              }}
            >
              <input className="input" placeholder="Outro nicho (ex.: Ótica)" value={nichoLivre} onChange={(e) => setNichoLivre(e.target.value)} />
              <button className="btn-secondary">Adicionar</button>
            </form>
          </div>
        </div>

        <div>
          <p className="label">Cidades</p>
          <div className="flex flex-wrap gap-1.5">
            {listaCidades.map((c) => (
              <Chip key={c} ativo={cidades.includes(c)} onClick={() => setCidades(toggle(cidades, c))}>
                {c}
              </Chip>
            ))}
          </div>
          <form
            className="mt-2 flex max-w-sm gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const c = cidadeLivre.trim();
              if (c) setCidades([...new Set([...cidades, c.includes(",") ? c : `${c}, SP`])]);
              setCidadeLivre("");
            }}
          >
            <input className="input" placeholder="Outra cidade (ex.: Sorocaba)" value={cidadeLivre} onChange={(e) => setCidadeLivre(e.target.value)} />
            <button className="btn-secondary">Adicionar</button>
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary" onClick={buscar} disabled={buscando || !nichos.length || !cidades.length}>
            {buscando ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            Buscar no Google Maps
          </button>
          <span className="text-xs text-slate-500">
            {nichos.length} nicho(s) × {cidades.length} cidade(s) = {nichos.length * cidades.length} busca(s)
          </span>
        </div>
      </div>

      {msg && (
        <div
          className={cn(
            "rounded-lg px-4 py-3 text-sm",
            msg.tipo === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700",
          )}
        >
          {msg.texto} {msg.tipo === "ok" && <Link href="/leads" className="font-medium underline">Ver funil →</Link>}
        </div>
      )}

      {resultados && (
        <div className="card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">{resultados.length} empresas</span>
              <span className="text-slate-400">·</span>
              <span className="text-rose-600">{resultados.filter((r) => (r.scorePrevio ?? 0) >= 9).length} sem site</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {cidadesResultado.length > 1 && (
                <select className="input w-auto" value={filtroCidade} onChange={(e) => setFiltroCidade(e.target.value)}>
                  <option value="">Todas as cidades</option>
                  {cidadesResultado.map((c) => (
                    <option key={c} value={c}>
                      {c} ({(resultados ?? []).filter((r) => r.cidade === c).length})
                    </option>
                  ))}
                </select>
              )}
              <select className="input w-auto" value={filtro} onChange={(e) => setFiltro(e.target.value as typeof filtro)}>
                <option value="todos">Todos</option>
                <option value="sem_site">Só sem site</option>
                <option value="com_site">Só com site</option>
              </select>
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input type="checkbox" checked={diagnosticar} onChange={(e) => setDiagnosticar(e.target.checked)} />
                Diagnosticar sites ao importar
              </label>
              <button className="btn-primary" onClick={importar} disabled={importando || selecionados.size === 0}>
                {importando ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                Importar {selecionados.size} selecionado(s)
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-sm">
            <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
              <input
                type="checkbox"
                checked={todosVisiveisSelecionados}
                disabled={selecionaveis.length === 0}
                onChange={() => (todosVisiveisSelecionados ? desmarcarVisiveis() : selecionarVisiveis())}
              />
              {todosVisiveisSelecionados ? "Desmarcar todos" : `Selecionar todos (${selecionaveis.length})`}
            </label>
            {selecionados.size > 0 && (
              <button type="button" className="text-xs text-slate-500 underline hover:text-slate-800" onClick={() => setSelecionados(new Set())}>
                Limpar seleção
              </button>
            )}
            {ocultosSelecionados > 0 && (
              <span className="text-xs text-amber-700">
                + {ocultosSelecionados} selecionado(s) escondido(s) pelo filtro também serão importados
              </span>
            )}
          </div>

          <ul className="divide-y divide-slate-100">
            {visiveis.map((r) => {
              const sel = selecionados.has(r.place_id);
              const semSite = (r.scorePrevio ?? 0) >= 9;
              return (
                <li key={r.place_id} className={cn("flex gap-3 p-4", r.jaImportado && "opacity-60")}>
                  <input
                    type="checkbox"
                    className="mt-1"
                    disabled={r.jaImportado}
                    checked={sel}
                    onChange={() => {
                      const s = new Set(selecionados);
                      if (sel) s.delete(r.place_id);
                      else s.add(r.place_id);
                      setSelecionados(s);
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{r.nome}</span>
                      {semSite ? (
                        <span className="badge bg-rose-100 text-rose-700">
                          {r.site && isSiteSocial(r.site) ? "Só rede social" : "Sem site"}
                        </span>
                      ) : (
                        <span className="badge bg-slate-100 text-slate-600">Tem site</span>
                      )}
                      {r.jaImportado && (
                        <span className="badge bg-emerald-100 text-emerald-700">
                          <CheckCircle2 size={12} /> No funil
                        </span>
                      )}
                      <span className="badge bg-brand-50 text-brand-700">{r.nicho}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      {r.nota != null && (
                        <span className="flex items-center gap-1">
                          <Star size={12} className="fill-amber-400 text-amber-400" /> {r.nota} ({r.avaliacoes ?? 0})
                        </span>
                      )}
                      {r.telefone && (
                        <span className="flex items-center gap-1">
                          <Phone size={12} /> {r.telefone}
                        </span>
                      )}
                      {r.site && (
                        <a href={r.site} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:underline">
                          <Globe size={12} /> {r.site.replace(/^https?:\/\//, "").slice(0, 40)}
                        </a>
                      )}
                      {r.endereco && (
                        <span className="flex items-center gap-1">
                          <MapPin size={12} /> {r.endereco}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
            {visiveis.length === 0 && <li className="p-6 text-center text-sm text-slate-500">Nada encontrado com esse filtro.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
