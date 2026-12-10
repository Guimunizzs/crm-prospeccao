import { criarLeadAction } from "../actions";

export default function NovoLeadPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Novo lead</h1>
        <p className="text-sm text-slate-500">Para indicações, quem te chamou no Instagram, contatos de eventos etc.</p>
      </header>
      <form action={criarLeadAction} className="card grid gap-4 p-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">Nome da empresa / profissional *</label>
          <input name="nome" required className="input" />
        </div>
        <div>
          <label className="label">Nicho</label>
          <input name="nicho" className="input" placeholder="Dentista, Advogado..." />
        </div>
        <div>
          <label className="label">Cidade</label>
          <input name="cidade" className="input" defaultValue="Cerquilho, SP" />
        </div>
        <div>
          <label className="label">Telefone</label>
          <input name="telefone" className="input" placeholder="(15) 99999-9999" />
        </div>
        <div>
          <label className="label">WhatsApp (se diferente)</label>
          <input name="whatsapp" className="input" />
        </div>
        <div>
          <label className="label">Instagram</label>
          <input name="instagram" className="input" placeholder="@perfil" />
        </div>
        <div>
          <label className="label">E-mail</label>
          <input name="email" type="email" className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Site atual (deixe vazio se não tem)</label>
          <input name="site" className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Anotações</label>
          <textarea name="notas" rows={3} className="input" />
        </div>
        <div className="sm:col-span-2">
          <button className="btn-primary">Criar lead</button>
        </div>
      </form>
    </div>
  );
}
