# Proxy CORS — Terminal KuCoin

A API REST da KuCoin não envia headers de CORS, então o navegador bloqueia
chamadas feitas direto do front-end (confirmado pela própria KuCoin em
https://github.com/Kucoin/kucoin-api-docs/issues/352). Este pequeno servidor
resolve isso: ele fica no meio, repassando as chamadas já assinadas pelo
Terminal KuCoin para a KuCoin de verdade, e devolve a resposta com os headers
de CORS liberados para o navegador.

Ele **não guarda suas chaves de API** — só repassa os headers `KC-API-*` que
o front-end já monta. As chaves continuam sendo configuradas no painel admin
do terminal (armazenadas lá, não aqui).

## Rodando localmente

```bash
npm install
npm start
```

O servidor sobe em `http://localhost:3000`.

## Deploy (qualquer uma dessas opções funciona)

**Render.com (grátis, mais simples)**
1. Crie um repositório com estes arquivos (`server.js`, `package.json`, `vercel.json`, este README).
2. Em render.com → New → Web Service → conecte o repositório.
3. Build command: `npm install` · Start command: `npm start`.
4. Após o deploy, você recebe uma URL tipo `https://seu-proxy.onrender.com`.

**Vercel**
1. Suba os mesmos arquivos (incluindo o `vercel.json`, que já vem pronto neste pacote) para um repositório no GitHub.
2. Em vercel.com → "Add New..." → "Project" → importe esse repositório.
3. A Vercel detecta o `vercel.json` automaticamente — não precisa configurar build/start command, só clicar em "Deploy".
4. Após o deploy, a URL fica algo como `https://seu-projeto.vercel.app`.
5. Importante: a Vercel roda cada chamada como uma função separada (serverless) em vez de um servidor sempre ligado — funciona igual para o proxy, só a primeira chamada depois de um tempo parado pode demorar um pouco mais (cold start).

**Railway.app**
1. New Project → Deploy from GitHub repo (ou `railway up` via CLI apontando para esta pasta).
2. Railway detecta o Node automaticamente e sobe o serviço.

**VPS próprio (qualquer provedor)**
```bash
npm install
npm install -g pm2
pm2 start server.js --name kucoin-proxy
```
Coloque um domínio/HTTPS na frente (Nginx + Certbot, ou Caddy, que já faz HTTPS sozinho).

## Configurando no Terminal KuCoin

1. Depois de hospedar, copie a URL do proxy (ex: `https://seu-proxy.onrender.com`).
2. No painel admin do terminal (`#admin` ou clique 5x na logo), cole essa URL no
   novo campo **"URL do proxy CORS"** e salve.
3. Pronto — o terminal passa a chamar a KuCoin através do seu proxy, e as
   chamadas de mercado, saldo, ordens, depósito e saque devem funcionar.

Se você deixar esse campo em branco, o terminal volta a tentar chamar a
KuCoin direto (o que vai continuar dando erro de rede/CORS, como antes).
