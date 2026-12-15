import Link from "next/link";
import { Trophy, Wallet, Clock, Repeat, ChevronLeft, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Pagamento } from "@/lib/types";
import { brl, cn, dataBR, diaDe, hojeISO, mesDe } from "@/lib/utils";
import { GraficoMensal, type PontoMensal } from "./GraficoMensal";
import { RegistrarPagamento } from "./RegistrarPagamento";

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const TIPO: Record<string, string> = { entrada: "Entrada", site: "Parcela do site", mensalidade: "Mensalidade", outro: "Outro" };

type Cliente = {
  id: string;
  nome: string;
  nicho: string | null;
  cidade: string | null;
  valor_fechado: number | null;
  mensalidade: number | null;
  fechado_em: string | null;
};

export default async function FaturamentoPage({ searchParams }: PageProps<"/faturamento">) {
  const supabase = await createClient();
  const sp = await searchParams;
  const hoje = hojeISO();
  const anoAtual = Number(hoje.slice(0, 4));
  const ano = Number(sp.ano) || anoAtual;
  const mesAtual = hoje.slice(0, 7);

  const [{ data: clientesRaw }, { data: pagamentosRaw }] = await Promise.all([
    supabase
      .from("leads")
      .select("id, nome, nicho, cidade, valor_fechado, mensalidade, fechado_em")
      .eq("stage", "fechado")
      .order("fechado_em", { ascending: false })
      .limit(2000),
    supabase.from("pagamentos").select("*").order("data", { ascending: false }).limit(5000),
  ]);

  const clientes = (clientesRaw ?? []) as Cliente[];
  const pagamentos = (pagamentosRaw ?? []) as Pagamento[];
  const nomePorId = new Map(clientes.map((c) => [c.id, c.nome]));

  const num = (v: unknown) => Number(v) || 0;
  const vendidoEm = (prefixo: string) =>
    clientes.filter((c) => c.fechado_em && mesDe(c.fechado_em).startsWith(prefixo)).reduce((s, c) => s + num(c.valor_fechado), 0);
  const recebidoEm = (prefixo: string) => pagamentos.filter((p) => p.data.startsWith(prefixo)).reduce((s, p) => s + num(p.valor), 0);

  // Por cliente: recebido do site (sem mensalidades) e saldo
  const recebidoSitePorCliente = new Map<string, number>();
  for (const p of pagamentos) {
    if (p.tipo === "mensalidade") continue;
    recebidoSitePorCliente.set(p.lead_id, (recebidoSitePorCliente.get(p.lead_id) ?? 0) + num(p.valor));
  }
  const linhas = clientes.map((c) => {
    const recebido = recebidoSitePorCliente.get(c.id) ?? 0;
    return { ...c, recebido, saldo: Math.max(0, num(c.valor_fechado) - recebido) };
  });

  const aReceber = linhas.reduce((s, l) => s + l.saldo, 0);
  const recorrente = clientes.reduce((s, c) => s + num(c.mensalidade), 0);
  const comMensalidade = clientes.filter((c) => num(c.mensalidade) > 0).length;

  const doAno = clientes.filter((c) => c.fechado_em && mesDe(c.fechado_em).startsWith(String(ano)));
  const vendidoAno = vendidoEm(String(ano));
  const recebidoAno = recebidoEm(String(ano));
  const ticket = doAno.length ? vendidoAno / doAno.length : 0;

  const serie: PontoMensal[] = MESES.map((m, i) => {
    const chave = `${ano}-${String(i + 1).padStart(2, "0")}`;
    return { mes: m, chave, vendido: vendidoEm(chave), recebido: recebidoEm(chave), futuro: chave > mesAtual };
  });

  const kpis = [
    { label: "Vendido no mês", valor: brl(vendidoEm(mesAtual)), extra: `${clientes.filter((c) => c.fechado_em && mesDe(c.fechado_em) === mesAtual).length} site(s) fechado(s)`, icon: Trophy },
    { label: "Recebido no mês", valor: brl(recebidoEm(mesAtual)), extra: "Entradas, parcelas e mensalidades", icon: Wallet },
    { label: "A receber", valor: brl(aReceber), extra: `${linhas.filter((l) => l.saldo > 0).length} cliente(s) com saldo`, icon: Clock },
    { label: "Mensalidades", valor: `${brl(recorrente)}/mês`, extra: `${comMensalidade} cliente(s) com plano`, icon: Repeat },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Faturamento</h1>
          <p className="text-sm text-slate-500">
            O que você vendeu e o que já entrou no caixa. O valor é informado ao mover um lead para <strong>Fechado</strong>.
          </p>
        </div>
        <RegistrarPagamento clientes={clientes.map((c) => ({ id: c.id, nome: c.nome }))} />
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, valor, extra, icon: Icon }) => (
          <div key={label} className="card p-4">
            <div className="flex items-center justify-between text-sm text-slate-500">
              {label} <Icon size={16} />
            </div>
            <div className="mt-2 text-2xl font-semibold tabular-nums">{valor}</div>
            <div className="mt-1 text-xs text-slate-500">{extra}</div>
          </div>
        ))}
      </div>

      <section className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Mês a mês</h2>
            <p className="text-xs text-slate-500">
              {ano}: {brl(vendidoAno)} vendidos · {brl(recebidoAno)} recebidos · {doAno.length} site(s) · ticket médio {brl(ticket)}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Link href={`/faturamento?ano=${ano - 1}`} className="btn-ghost p-1.5" aria-label="Ano anterior">
              <ChevronLeft size={16} />
            </Link>
            <span className="w-12 text-center text-sm font-medium tabular-nums">{ano}</span>
            <Link
              href={`/faturamento?ano=${ano + 1}`}
              className={cn("btn-ghost p-1.5", ano >= anoAtual && "pointer-events-none opacity-30")}
              aria-label="Próximo ano"
            >
              <ChevronRight size={16} />
            </Link>
          </div>
        </div>
        <GraficoMensal dados={serie} />
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="card lg:col-span-3">
          <header className="border-b border-slate-200 p-4 font-semibold">Clientes</header>
          {linhas.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-slate-500">
                  <tr className="border-b border-slate-100">
                    <th className="px-4 py-2 font-medium">Cliente</th>
                    <th className="px-4 py-2 font-medium">Fechado em</th>
                    <th className="px-4 py-2 text-right font-medium">Valor</th>
                    <th className="px-4 py-2 text-right font-medium">Recebido</th>
                    <th className="px-4 py-2 text-right font-medium">A receber</th>
                    <th className="px-4 py-2 text-right font-medium">Mensal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {linhas.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5">
                        <Link href={`/leads/${l.id}`} className="font-medium hover:underline">
                          {l.nome}
                        </Link>
                        <div className="text-xs text-slate-500">{[l.nicho, l.cidade?.split(",")[0]].filter(Boolean).join(" · ")}</div>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{l.fechado_em ? dataBR(diaDe(l.fechado_em)) : "—"}</td>
                      <td className="px-4 py-2.5 text-right">{brl(l.valor_fechado)}</td>
                      <td className="px-4 py-2.5 text-right text-emerald-700">{brl(l.recebido)}</td>
                      <td className={cn("px-4 py-2.5 text-right", l.saldo > 0 ? "font-medium text-amber-700" : "text-slate-400")}>
                        {l.saldo > 0 ? brl(l.saldo) : "Quitado"}
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-600">{num(l.mensalidade) > 0 ? brl(l.mensalidade) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-6 text-center text-sm text-slate-500">
              Nenhuma venda ainda. Quando fechar um site, mova o lead para <strong>Fechado</strong> no funil e informe o valor.
            </p>
          )}
        </section>

        <section className="card lg:col-span-2">
          <header className="border-b border-slate-200 p-4 font-semibold">Últimos recebimentos</header>
          <ul className="divide-y divide-slate-100">
            {pagamentos.slice(0, 12).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <div className="min-w-0">
                  <Link href={`/leads/${p.lead_id}`} className="block truncate font-medium hover:underline">
                    {nomePorId.get(p.lead_id) ?? "Cliente"}
                  </Link>
                  <div className="text-xs text-slate-500">
                    {TIPO[p.tipo] ?? p.tipo} · {dataBR(p.data)}
                  </div>
                </div>
                <span className="font-medium tabular-nums text-emerald-700">{brl(num(p.valor))}</span>
              </li>
            ))}
            {!pagamentos.length && <li className="p-6 text-center text-sm text-slate-500">Nenhum pagamento registrado.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
