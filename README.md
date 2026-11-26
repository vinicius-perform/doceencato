# Doce Encanto — Gestão & Produção
> **Slogan:** *Organização em cada detalhe.*

Sistema completo de gestão, planejamento e acompanhamento da produção para confeitaria artesanal, doces personalizados, papelaria em camadas e topos de bolo.

---

## 🎨 Identidade Visual e Design System

- **Rosé:** `#A66D85`
- **Rosé escuro:** `#92536E`
- **Creme:** `#FAF6F2`
- **Lavanda:** `#9277AF`
- **Verde:** `#43866B`
- **Grafite:** `#303036`
- **Branco:** `#FFFFFF`

---

## 🚀 Como Conectar ao Supabase (Em 2 Minutos)

1. Crie um projeto gratuito no [Supabase](https://supabase.com).
2. Acesse o **SQL Editor** do seu projeto no Supabase e execute os 3 scripts contidos na pasta `supabase/`:
   - [schema.sql](file:///c:/Users/vinic/.gemini/antigravity/scratch/doce-encanto/supabase/schema.sql): Cria todas as tabelas, tipos ENUM, políticas de segurança Row Level Security (RLS) e triggers de geração automática de papelaria.
   - [seed.sql](file:///c:/Users/vinic/.gemini/antigravity/scratch/doce-encanto/supabase/seed.sql): Popula o catálogo inicial de produtos (cupcakes, cones trufados, trufas, maçãs, topos) e kits (20, 40, 80 e 100 peças).
   - [storage.sql](file:///c:/Users/vinic/.gemini/antigravity/scratch/doce-encanto/supabase/storage.sql): Configura os buckets de armazenamento privado para anexos, referências de fotos e logos.
3. No sistema, clique no botão **Configurar DB** no cabeçalho ou insira no arquivo `.env`:
   ```env
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-chave-anonima-publica
   ```

---

## 📱 Instalação como Aplicativo (PWA)

O sistema foi estruturado como **Progressive Web App**:
- **iPhone (iOS Safari):** Toque no botão Compartilhar > *Adicionar à Tela de Início*.
- **Android (Chrome):** Menu ⋮ > *Instalar aplicativo*.
- **Computador (Chrome/Edge):** Ícone de instalação na barra de navegação ou botão *Instalar App* no topo da tela.

---

## 📦 Módulos Principais

1. **Dashboard Principal:** Indicadores dinâmicos calculados a partir do banco de dados (pedidos de hoje, semana, pendentes, bolos, quilos, demandas de papelaria e alertas).
2. **Agenda Semanal da Confeitaria:** Visualização em Segunda a Domingo, visão separada de Produção e Entrega, impressão A4 e cartões detalhados.
3. **Painel da Papelaria & Quadro Kanban:** Demandas geradas automaticamente para topos de bolo e saias/apliques dos kits, com movimentação arrastar-e-soltar e controle de entrega/recebimento entre setores.
4. **Cadastro de Encomendas & Módulo de Bolos:** Ficha completa, fotos de referência, checklist interativo de etapas do bolo, itens avulsos e kits, com controle de versão de concorrência (`version`).
5. **Separação de Kits & Etiquetas:** Conferência de doces separados com emissão de etiquetas para caixas.
6. **Produção Semanal Automática:** Consolidação das quantidades sem duplicidade de itens em kits.
7. **Painel Logístico:** Controle de rotas, endereços, horários previstos e checklist pré-saída.
8. **Financeiro & Despesas:** Faturamento, pagamentos parciais (PIX, Cartão, Dinheiro), despesas e margem estimada.
9. **Mural Interno & Auditoria:** Bate-papo interno por encomenda e log histórico de alterações.
10. **Lixeira / Arquivamento:** Proteção contra exclusão acidental e restauração de pedidos.
