// Proxy CORS para a API da KuCoin
//
// A KuCoin não envia headers de CORS nas respostas da REST API, então o
// navegador bloqueia qualquer chamada feita direto do front-end (isso é
// confirmado pela própria KuCoin: https://github.com/Kucoin/kucoin-api-docs/issues/352).
// Este servidor fica no meio: o front-end chama ESTE servidor (mesma origem
// ou com CORS liberado por nós), e este servidor repassa a chamada para a
// KuCoin (chamada servidor-a-servidor, onde CORS não existe) e devolve a
// resposta para o navegador.
//
// Este proxy NÃO guarda nem precisa das suas chaves de API — ele só repassa
// os headers de assinatura (KC-API-*) que o front-end já monta. As chaves
// continuam sendo configuradas no painel admin do terminal, como antes.

const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors()); // libera para qualquer origem; troque por { origin: 'https://seu-site.com' } em produção
app.use(express.text({ type: '*/*', limit: '2mb' })); // corpo cru, repassado como veio

const HOSTS = {
  spot: 'https://api.kucoin.com',
  'spot-sandbox': 'https://openapi-sandbox.kucoin.com',
  futures: 'https://api-futures.kucoin.com',
  'futures-sandbox': 'https://api-sandbox-futures.kucoin.com',
};

const FORWARD_HEADERS = [
  'content-type',
  'kc-api-key',
  'kc-api-sign',
  'kc-api-timestamp',
  'kc-api-passphrase',
  'kc-api-key-version',
];

app.all('/proxy/:target/*', async (req, res) => {
  const target = HOSTS[req.params.target];
  if (!target) {
    return res.status(400).json({ code: 'PROXY_ERROR', msg: 'destino desconhecido: ' + req.params.target });
  }

  const path = req.originalUrl.slice(('/proxy/' + req.params.target).length);

  const headers = {};
  for (const h of FORWARD_HEADERS) {
    if (req.headers[h]) headers[h] = req.headers[h];
  }

  const hasBody = !['GET', 'HEAD'].includes(req.method) && req.body;

  try {
    const resp = await fetch(target + path, {
      method: req.method,
      headers,
      body: hasBody ? req.body : undefined,
    });
    const text = await resp.text();
    res
      .status(resp.status)
      .set('Content-Type', resp.headers.get('content-type') || 'application/json')
      .send(text);
  } catch (e) {
    res.status(502).json({ code: 'PROXY_ERROR', msg: 'falha ao repassar para a KuCoin: ' + e.message });
  }
});

app.get('/', (req, res) => {
  res.send('Proxy KuCoin no ar. Use /proxy/spot/... , /proxy/spot-sandbox/... , /proxy/futures/... ou /proxy/futures-sandbox/...');
});

// Roda como servidor normal (Render, Railway, VPS) quando executado diretamente.
// Na Vercel, o arquivo é importado como função serverless, então app.listen não roda
// (a Vercel cuida de "ligar" a função sozinha) — por isso o guard abaixo e o export.
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log('Proxy KuCoin rodando na porta ' + PORT));
}

module.exports = app;
