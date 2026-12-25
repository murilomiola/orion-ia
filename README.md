# ORION IA

Starter SaaS para uma plataforma de IA com Next.js, Supabase, OpenAI e Stripe.

## O que já está implementado
- Interface responsiva com identidade azul/preto/branco.
- Cadastro e login por e-mail/senha via Supabase Auth.
- Criação, listagem, abertura e exclusão de conversas.
- Persistência de mensagens no Supabase.
- Chat conectado à OpenAI API (quando a chave é configurada).
- Planos Free, Pro e Ultra com créditos verificados na rota de chat.
- Checkout de assinatura Stripe e webhook básico de ativação.
- Módulos de imagem, vídeo, código, pesquisa e documentos preparados com indicação honesta de integração pendente.

## Requisitos
Node.js 20+, projeto Supabase, chave OpenAI. Stripe é opcional até ativar pagamentos.

## Instalação
1. Descompacte o projeto e entre na pasta `orion-ia`.
2. Execute `npm install`.
3. Copie `.env.example` para `.env.local` e preencha as variáveis.
4. No Supabase, execute `supabase/schema.sql` no SQL Editor.
5. Ative confirmação de e-mail no Supabase se desejar.
6. Execute `npm run dev` e abra http://localhost:3000.

## Variáveis
- `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Project Settings > API.
- `SUPABASE_SERVICE_ROLE_KEY`: apenas no servidor; nunca exponha no browser.
- `OPENAI_API_KEY`: chave da API OpenAI.
- `OPENAI_MODEL`: modelo habilitado na sua conta.
- Stripe: crie preços recorrentes para Pro e Ultra e informe os IDs `price_...`.
- Configure webhook Stripe para `/api/stripe-webhook`, evento `checkout.session.completed`.

## Importante antes de produção
Este é um ponto de partida funcional, não um serviço hospedado nem um produto pronto para vender.
- O chat consome créditos, mas implemente também cotas por período, idempotência e prevenção de chamadas simultâneas antes de abrir ao público.
- A policy de atualização de perfil no SQL é permissiva para facilitar o primeiro teste. Endureça-a para impedir que clientes alterem `plan` e `credits`; use funções RPC seguras ou backend com service role.
- O webhook de exemplo trata conclusão de checkout. Adicione eventos de renovação, falha de pagamento, cancelamento e reembolso; valide assinatura e sincronize status.
- Configure limites de tamanho, moderação, proteção contra abuso, logs, monitoramento, backups, política de privacidade e termos.
- Login Google requer configurar OAuth no Supabase.
- Não há geração real de imagem/vídeo nem pesquisa web conectada ainda. Integre provedores específicos antes de anunciar esses recursos.
- Não coloque chaves secretas no frontend nem envie service role ao navegador.

## Estrutura
- `app/`: páginas e rotas API.
- `components/orion-app.tsx`: interface principal.
- `lib/`: clientes Supabase e planos.
- `supabase/schema.sql`: tabelas, índices, RLS e trigger de perfil.
