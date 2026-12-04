# Radar de Clientes

Sistema de prospecção para quem vende sites, landing pages e sistemas: leads com mensagem pronta, funil de vendas, agenda de follow-up, propostas, projetos e relatórios. Feito em HTML, CSS e JavaScript puro, com banco de dados no **Supabase** (Auth + Postgres com RLS e tempo real).

## O que tem

| Tela | Para que serve |
|---|---|
| Painel | Meta do dia, tarefas e follow-ups de hoje, dinheiro (vendido, a receber, recorrente), funil e os melhores leads para abordar agora |
| Leads | 186 negócios reais de Janaúba e região (Google Maps), com filtros, cards ou tabela, ações em lote e exportação CSV |
| Ficha do lead | Mensagem e follow-up personalizados, envio pelo WhatsApp em 1 clique, modelos, anotações, tarefas e histórico |
| Funil de vendas | Quadro arrastável (Novo → Contatado → Respondeu → Negociando → Fechado), com o valor em cada coluna |
| Agenda | Tarefas por data e follow-ups automáticos |
| Clientes e projetos | Etapas do projeto, prazo, valor recebido e a receber, manutenção mensal |
| Propostas | Proposta montada com a sua tabela de preços; WhatsApp, cópia ou PDF |
| Modelos de mensagem | Textos com variáveis ({nome}, {ramo}, {servico}...) |
| Relatórios | Taxa de resposta por ramo, cidade e temperatura; mensagens por semana |
| Configurações | Nome, meta diária, preços, importar leads, backup e restauração |

## Estrutura

```
index.html             tela de login + aplicativo
css/style.css          visual (amarelo, preto e branco, responsivo)
js/supabase-config.js  URL e chave pública (anon) do projeto Supabase
js/db.js               Auth + Postgres + tempo real (ou modo demonstração no navegador)
js/app.js              rotas e menu
js/lead.js             ficha do lead, mensagens, fechar negócio
js/views/*.js          uma tela por arquivo
data/leads.json        leads iniciais (dados públicos do Google Maps, 04/12/2026)
supabase/schema.sql    tabelas, segurança (RLS) e tempo real
```

## Banco de dados (Supabase)

Tabelas `leads`, `tarefas`, `projetos`, `propostas`, `modelos`, `atividades` (colunas `id`, `user_id`, `dados jsonb`, `criado_em`, `atualizado_em`) e `configuracoes` (uma linha por usuário).
Todas têm **Row Level Security**: cada usuário logado só lê e grava as próprias linhas. As mudanças chegam em tempo real em todos os aparelhos abertos.

## Como configurar o Supabase

1. Crie um projeto em [supabase.com](https://supabase.com/dashboard).
2. **SQL Editor** → cole e rode `supabase/schema.sql`.
3. **Project Settings → API Keys** → copie a URL do projeto e a chave **anon / publishable** para `js/supabase-config.js`. Nunca use a chave `service_role`/secret no site.
4. **Authentication → URL Configuration** → em *Site URL* e *Redirect URLs*, coloque o endereço do GitHub Pages (ex.: `https://seuusuario.github.io/radar-de-clientes/`).
5. (Opcional) **Authentication → Sign In / Providers → Google** para entrar com Google.

Sem o passo 3 o sistema abre em **modo demonstração** (dados só no navegador).

## Rodar no computador

Os módulos JavaScript precisam de um servidor (não abre com dois cliques no arquivo):
```
python -m http.server 8080
```
e acesse http://localhost:8080 (adicione `http://localhost:8080` nas Redirect URLs do Supabase para os links de e-mail voltarem para cá).

## Aviso

Os leads são dados públicos de empresas (nome, telefone comercial, endereço, nota no Google). Envie mensagens uma a uma, respeite quem pedir para não receber mais e não faça disparos em massa.
