# Prospecta — CRM de prospecção para quem vende sites

Sistema para encontrar empresas da região (começando por Cerquilho/SP) que precisam de um site, diagnosticar o site atual, abordar por WhatsApp/Instagram com mensagens personalizadas por IA e acompanhar tudo em um funil.

**Stack:** Next.js 16 (App Router) · Tailwind CSS 4 · Supabase (Postgres + login) · Claude API · Google Places API · Vercel.

## O que ele faz

| Tela | Para quê |
| --- | --- |
| **Painel** | Follow-ups do dia, melhores oportunidades, taxa de resposta, valor fechado no mês |
| **Prospectar** | Busca no Google Maps por nicho × cidade (Cerquilho, Tietê, Boituva, Tatuí...). Quem não tem site vem primeiro. Importa para o funil com diagnóstico rápido |
| **Funil** | Kanban (Novo → Abordado → Respondeu → Reunião → Proposta → Fechado/Perdido) com arrastar e soltar |
| **Ficha do lead** | Diagnóstico do site (HTTPS, celular, velocidade PageSpeed, WhatsApp, SEO, ano do rodapé) com **score de oportunidade 0–10**; gerador de mensagens com IA; botão que abre o WhatsApp com o texto pronto; histórico e follow-ups automáticos (2, 3 e 5 dias) |
| **Modo abordagem** | Fila do dia: follow-ups vencidos primeiro, depois os novos com maior score. Mensagem já escrita pela IA, um clique envia no WhatsApp e passa para o próximo |
| **Faturamento** | Vendido x recebido mês a mês, a receber por cliente, mensalidades e últimos recebimentos. O valor é pedido ao mover o lead para **Fechado**, e os pagamentos são registrados na ficha ou nesta tela |
| **Configurações** | Seu nome, oferta, portfólio e tom das mensagens (a IA usa isso) |

O envio é sempre feito por você (um clique abre o WhatsApp com a mensagem). Disparo automático pelo WhatsApp exige a API oficial e, com número comum, dá bloqueio.

---

## Como colocar no ar (≈ 20 minutos)

### 1. Supabase (banco de dados e login)
1. Crie uma conta em [supabase.com](https://supabase.com) → **New project** (região *South America (São Paulo)*).
2. Vá em **SQL Editor → New query**, cole todo o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**. Depois rode também os arquivos de [`supabase/migrations/`](supabase/migrations/) em ordem.
3. Vá em **Authentication → Users → Add user → Create new user**, coloque seu e-mail e uma senha e marque *Auto Confirm User*. Esse é o seu login.
4. Em **Authentication → Sign In / Providers**, desative **Allow new users to sign up** (só você usa o sistema).
5. Em **Project Settings → API**, copie a **Project URL** e a chave **anon public**.

### 2. Google Places API (busca de empresas)
1. Acesse [console.cloud.google.com](https://console.cloud.google.com), crie um projeto e ative o faturamento (o Google dá uma cota mensal gratuita; para uso de uma pessoa normalmente fica dentro dela, mas confira os valores atuais na página de preços).
2. Em **APIs e serviços → Biblioteca**, ative **Places API (New)** e também **PageSpeed Insights API** (opcional).
3. Em **Credenciais → Criar credenciais → Chave de API**. Restrinja a chave às APIs acima.
4. Dica: em **Cotas**, limite o número de requisições por dia para nunca ter surpresa na fatura.

### 3. Claude API (mensagens com IA)
1. Crie a chave em [console.anthropic.com](https://console.anthropic.com) → **API Keys**.
2. Adicione créditos. O modelo padrão é o `claude-haiku-5-5` (cada mensagem custa frações de centavo).
3. Sem essa chave o sistema funciona com **modelos prontos de mensagem**.

### 4. Vercel (hospedagem)
1. Suba este projeto para um repositório no GitHub.
2. Em [vercel.com](https://vercel.com) → **Add New → Project** → importe o repositório.
3. Em **Environment Variables**, cadastre (veja `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GOOGLE_PLACES_API_KEY`
   - `ANTHROPIC_API_KEY`
   - `PAGESPEED_API_KEY` (opcional)
4. **Deploy**. Acesse o link, faça login e preencha **Configurações** primeiro.

### Rodar no computador
```bash
cp .env.example .env.local   # preencha as chaves
npm install
npm run dev                  # http://localhost:3000
```

---

## Rotina sugerida
1. **Segunda:** Prospectar 1–2 nichos em 2–3 cidades e importar os "sem site".
2. **Todo dia (20 min):** abrir o Painel → fazer os follow-ups do dia → abordar 5–10 leads novos com maior score.
3. Quem responder: registrar "Respondeu" (o lead avança sozinho no funil), marcar reunião e mandar uma prévia do site feita com a sua skill de sites.

## Boas práticas (LGPD e WhatsApp)
- Use só contatos **públicos de empresas** (os do Google Maps) e aborde com mensagem personalizada, nunca em massa.
- A primeira mensagem já oferece a opção de dizer que não tem interesse. Se a pessoa pedir, marque **"Pediu para não ser contatado"** e o sistema bloqueia novos envios.
- Os dados do Google Maps são para seu uso de prospecção. Não revenda nem publique essas listas.

## Estrutura
```
src/
  proxy.ts                      # protege as páginas (login) e renova a sessão
  lib/places.ts                 # busca no Google Places
  lib/diagnose.ts               # diagnóstico do site + score de oportunidade
  lib/messages.ts               # mensagens com Claude API + modelos prontos
  app/(app)/page.tsx            # painel
  app/(app)/prospectar/         # busca e importação
  app/(app)/leads/              # funil kanban, ficha do lead, ações
  app/(app)/config/             # configurações
  app/api/diagnose/route.ts     # diagnóstico completo (até 60s)
supabase/schema.sql             # tabelas + segurança (RLS)
```

## Próximas ideias
- Aba de marketing: gerar legendas e roteiros de carrossel e vídeo para o seu Instagram.
- Relatório semanal por e-mail.
