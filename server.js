require('dotenv').config();
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const ixcRoutes = require('./ixcModules/ixcRoutes'); // IXC
const { criarServicoPPPoE } = require('./pppoeModules/pppoeService'); // BRAS Huawei (SSH)
const { criarRotasPPPoE } = require('./pppoeModules/pppoeRoutes');
const { criarMonitor } = require('./statusModules/statusMonitor'); // Status de serviços (DownDetector)
const { criarRotasStatus } = require('./statusModules/statusRoutes');
const {
    senhaConfere, authN2, assinarToken, criarLimitadorLogin,
    definirCookieN2, limparCookieN2, exigirN2Pagina, criarLimitadorGeral, assinarTokenPPPoE,
} = require('./auth');
const crypto = require('crypto');
const { auditar } = require('./audit');

if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET não configurado no .env — abortando.');
    process.exit(1);
}

// A SENHA_PPPOE libera sessões SSH no concentrador: avisa se estiver fraca ou repetida
if (process.env.SENHA_PPPOE) {
    if (process.env.SENHA_PPPOE.length < 12) {
        console.warn('[seguranca] SENHA_PPPOE tem menos de 12 caracteres — use uma senha mais longa.');
    }
    if ([process.env.SENHA_OPERADOR, process.env.SENHA_N2].includes(process.env.SENHA_PPPOE)) {
        console.warn('[seguranca] SENHA_PPPOE é igual à de operador ou N2 — a separação de acesso perde o sentido.');
    }
}

const app = express();
app.disable('x-powered-by');
// Identificador por requisição (devolvido no header e nos erros) para rastrear problemas nos logs
app.use((req, res, next) => {
    req.id = crypto.randomUUID();
    res.setHeader('X-Request-Id', req.id);
    next();
});
// Headers de segurança (CSP, anti-clickjacking, nosniff, HSTS em HTTPS...)
// 'unsafe-inline' é necessário porque as telas usam onclick/<style> inline.
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            scriptSrcAttr: ["'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
            fontSrc: ["'self'", 'https://fonts.gstatic.com'],
            imgSrc: ["'self'", 'data:'],
            connectSrc: ["'self'", 'https://viacep.com.br'],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            formAction: ["'self'"],
            frameAncestors: ["'none'"],
            upgradeInsecureRequests: null, // não força https em localhost
        },
    },
}));
// IP real do cliente atrás de proxy (necessário para o rate limit). TRUST_PROXY:
//   (vazio) -> 1 salto, como no Render | "loopback" -> só um proxy na mesma máquina (Caddy/IIS local)
//   "0"/"false" -> nenhum proxy (acesso direto) | número ou IP/sub-rede -> repassado ao Express
function lerTrustProxy(valor) {
    if (valor === undefined || valor === '') return 1;
    if (/^(0|false|nao|não)$/i.test(valor)) return false;
    if (/^\d+$/.test(valor)) return Number(valor);
    return valor;
}
app.set('trust proxy', lerTrustProxy(process.env.TRUST_PROXY));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Rate limit (só tentativas falhas) para proteger os logins contra força bruta
const limiteN2 = criarLimitadorLogin();
const limiteOperador = criarLimitadorLogin();
const limitePPPoE = criarLimitadorLogin({ max: 5 });

// Porta dinâmica para funcionar no Render (e localmente também)
const PORT = process.env.PORT || 3000;

// Healthcheck (Render/monitoramento): não consulta o IXC nem exige login
app.get('/health', (_, res) => res.json({ status: 'ok', uptime: Math.round(process.uptime()) }));

// Serve para arquivos estáticos (css, js, images) da pasta public
app.use(express.static(path.join(__dirname, 'public')));

// Rotas - cada uma aponta para um HTML em views
// Rota inicial
app.get('/', (_, res) => res.sendFile(path.join(__dirname, 'views', 'index.html')));

// Rota - Novo Atendimento
app.get('/atendimento', (_, res) => res.sendFile(path.join(__dirname, 'views', 'atendimento.html')));

// Rota - Sem Conexão
app.get('/sem-conexao', (_, res) => res.sendFile(path.join(__dirname, 'views', 'options-html', 'sem-conexao.html')));

// Rota - Conexão Lenta
app.get('/conexao-lenta', (_, res) => res.sendFile(path.join(__dirname, 'views', 'options-html', 'conexao-lenta.html')));

// Rota - Mudança de Endereço
app.get('/mudanca-endereco', (_, res) => res.sendFile(path.join(__dirname, 'views', 'options-html', 'mudanca-endereco.html')));

// Rota - Suporte de SVA's
app.get('/sva', (_, res) => res.sendFile(path.join(__dirname, 'views', 'options-html', 'sva.html')));

// Rota - Serviços (Mudança de Cômodo, Passagem de Cabo, Verificação de Rede, Config. Roteador)
app.get('/servicos', (_, res) => res.sendFile(path.join(__dirname, 'views', 'options-html', 'servicos.html')));

// Rota - Verificação de Rede (redireciona para /servicos)
app.get('/verificacao-rede', (_, res) => res.redirect('/servicos'));

// Rota - Pagamento
app.get('/pagamento', (_, res) => res.sendFile(path.join(__dirname, 'views', 'options-html', 'pagamento.html')));

// Rota - Dúvidas
app.get('/duvidas', (_, res) => res.sendFile(path.join(__dirname, 'views', 'options-html', 'duvidas.html')));

// Rota - Telefonia Móvel (MVNO / TIP)
app.get('/telefonia-movel', (_, res) => res.sendFile(path.join(__dirname, 'views', 'options-html', 'telefonia-movel.html')));

// Rota - DB Elevado (agendamento sinal -30 dBm ou menos)
app.get('/db-elevado', (_, res) => res.sendFile(path.join(__dirname, 'views', 'options-html', 'db-elevado.html')));

// Rota - Status dos Serviços (DownDetector)
app.get('/status', (_, res) => res.sendFile(path.join(__dirname, 'views', 'status.html')));

// Rota - Consulta PPPoE (tela só de consulta; a API exige SENHA_PPPOE ou N2)
app.get('/consulta-pppoe', (_, res) => res.sendFile(path.join(__dirname, 'views', 'consulta-pppoe.html')));

// Rota - Tutorial
app.get('/tutorial', (_, res) => res.sendFile(path.join(__dirname, 'views', 'tutorial.html')));

// ---------------------------------------- //
// Login de operador (N1 e N2) — protege as rotas /api/ixc/*
app.post('/api/auth/operador', limiteOperador.verificar, (req, res) => {
    if (!process.env.SENHA_OPERADOR) {
        return res.status(503).json({ erro: 'SENHA_OPERADOR não configurada no servidor' });
    }
    const senha = req.body?.senha;
    if (!senhaConfere(senha, process.env.SENHA_OPERADOR)) {
        limiteOperador.falha(req);
        auditar('login.operador', { ok: false, ip: req.ip });
        return res.status(401).json({ erro: 'Senha incorreta' });
    }
    limiteOperador.sucesso(req);
    auditar('login.operador', { ok: true, ip: req.ip });
    res.json({ token: assinarToken(1) });
});

// ---------------------------------------- //
// Login da consulta PPPoE — senha própria (SENHA_PPPOE), separada da de operador
app.post('/api/auth/pppoe', limitePPPoE.verificar, (req, res) => {
    if (!process.env.SENHA_PPPOE) {
        return res.status(503).json({ erro: 'SENHA_PPPOE não configurada no servidor' });
    }
    const senha = req.body?.senha;
    if (!senhaConfere(senha, process.env.SENHA_PPPOE)) {
        limitePPPoE.falha(req);
        auditar('login.pppoe', { ok: false, ip: req.ip });
        return res.status(401).json({ erro: 'Senha incorreta' });
    }
    limitePPPoE.sucesso(req);
    const { token, sessao } = assinarTokenPPPoE();
    auditar('login.pppoe', { ok: true, ip: req.ip, sessao });
    res.json({ token });
});

// ---------------------------------------- //
// Rotas Nível 2
app.get('/login-n2', (_, res) => res.sendFile(path.join(__dirname, 'views', 'login-n2.html')));
app.get('/nivel2', exigirN2Pagina, (_, res) => res.sendFile(path.join(__dirname, 'views', 'nivel2.html')));

app.post('/api/auth/n2', limiteN2.verificar, (req, res) => {
    const senha = req.body?.senha;
    if (!senhaConfere(senha, process.env.SENHA_N2)) {
        limiteN2.falha(req);
        auditar('login.n2', { ok: false, ip: req.ip });
        return res.status(401).json({ erro: 'Senha incorreta' });
    }
    limiteN2.sucesso(req);
    auditar('login.n2', { ok: true, ip: req.ip });
    const token = assinarToken(2);
    definirCookieN2(req, res, token);
    res.json({ token });
});

// Valida o token e renova o cookie das páginas (sessões antigas só tinham localStorage)
app.post('/api/auth/n2/verify', authN2, (req, res) => {
    definirCookieN2(req, res, req.headers['x-n2-token']);
    res.json({ ok: true });
});

app.post('/api/auth/n2/logout', (req, res) => {
    limparCookieN2(res);
    res.json({ ok: true });
});

// Rota - Troca de Titularidade (N2)
app.get('/troca-titularidade', exigirN2Pagina, (_, res) => res.sendFile(path.join(__dirname, 'views', 'options-html', 'n2', 'troca-titularidade.html')));

// Rota - Suporte Hospedagem (N2)
app.get('/suporte-hospedagem', exigirN2Pagina, (_, res) => res.sendFile(path.join(__dirname, 'views', 'options-html', 'n2', 'suporte-hospedagem.html')));

// ---------------------------------------- //
// Rotas da integração IXC (exigem login de operador)
// Limite geral (60 req/min por IP) antes mesmo da autenticação
app.use('/api/ixc', criarLimitadorGeral({ max: 60, janelaMs: 60 * 1000 }), ixcRoutes);

// ---------------------------------------- //
// Consulta de sessão PPPoE direto no concentrador (SSH, usuário somente leitura)
app.use('/api/pppoe', criarLimitadorGeral({ max: 60, janelaMs: 60 * 1000 }), criarRotasPPPoE(criarServicoPPPoE()));

// ---------------------------------------- //
// Status de serviços de terceiros (Meta, Google, Microsoft...). A coleta roda em segundo plano
// (iniciada só no listen, abaixo); a rota apenas lê o último estado.
const statusMonitor = criarMonitor();
app.use('/api/status', criarLimitadorGeral({ max: 60, janelaMs: 60 * 1000 }), criarRotasStatus(statusMonitor));

// ---------------------------------------- //
// /api/* inexistente responde JSON (e não o HTML padrão do Express)
app.use('/api', (_, res) => res.status(404).json({ erro: 'Rota não encontrada' }));

// Handler global de erros: JSON padronizado, sem vazar stack trace
app.use((err, req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ erro: 'JSON inválido' });
    }
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ erro: 'Corpo da requisição grande demais' });
    }
    console.error(JSON.stringify({ nivel: 'erro', requestId: req.id, metodo: req.method, url: req.originalUrl, msg: err.message, stack: err.stack }));
    if (res.headersSent) return;
    res.status(500).json({ erro: 'Erro interno do servidor', requestId: req.id });
});

// ---------------------------------------- //
// Inicia o servidor só quando executado diretamente (os testes importam o app)
if (require.main === module) {
    // HOST=127.0.0.1 aceita conexões só da própria máquina (o proxy HTTPS), sem atalho pela porta direta
    const HOST = process.env.HOST || undefined;
    const server = app.listen(PORT, HOST, () => console.log(`Rodando em http://${HOST || 'localhost'}:${PORT}`));
    if (process.env.STATUS_MONITOR !== '0') statusMonitor.iniciar(); // STATUS_MONITOR=0 desliga a coleta

    // Encerramento gracioso (o Render envia SIGTERM no redeploy): termina as requisições em andamento
    let encerrando = false;
    const encerrar = (sinal) => {
        if (encerrando) return;
        encerrando = true;
        console.log(`${sinal} recebido — encerrando o servidor...`);
        server.close(() => process.exit(0));
        server.closeIdleConnections?.();
        setTimeout(() => process.exit(1), 10000).unref(); // força a saída se travar
    };
    process.on('SIGTERM', () => encerrar('SIGTERM'));
    process.on('SIGINT', () => encerrar('SIGINT'));

    process.on('unhandledRejection', (motivo) => {
        console.error(JSON.stringify({ nivel: 'erro', evento: 'unhandledRejection', msg: String(motivo?.message || motivo) }));
    });
    process.on('uncaughtException', (err) => {
        console.error(JSON.stringify({ nivel: 'fatal', evento: 'uncaughtException', msg: err.message, stack: err.stack }));
        encerrar('uncaughtException');
    });
}

module.exports = app;
module.exports.lerTrustProxy = lerTrustProxy;
