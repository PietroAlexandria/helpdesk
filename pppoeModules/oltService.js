/* global require, module, process, setTimeout, clearTimeout */
// oltService.js — consulta o sinal óptico (dB) da ONU do cliente na OLT Datacom (DmOS), via SSH.
//
// Fluxo: a VLAN da sessão no Ultron (PeVlan, ex.: 560) diz qual OLT atende o cliente
// (OLT_HOSTS=560=10.0.0.1;561=10.0.0.2). Numa única sessão SSH, percorre as PONs com
// `show interface gpon 1/1/<PON> onu` até achar a ONU cujo nome tem o número do login
// (CAIXA-50915-Nome) e então lê `show interface gpon 1/1/<PON> onu <ID>` (Rx Optical Power).
const { Client } = require('ssh2');
const { listarOnus, numeroDoLogin, onusDoLogin, interpretarDetalheOnu } = require('./oltParser');

const PROMPT = /(?:^|\n)([A-Za-z0-9._-]+)#\s*$/;
const MAIS = /--\s*More\s*--[^\n]*$/i;

function erroComCodigo(msg, code) {
  return Object.assign(new Error(msg), { code });
}

// "560=10.0.0.1;561=olt2.interno" -> { '560': '10.0.0.1', '561': 'olt2.interno' }
function lerMapaOlts(texto = process.env.OLT_HOSTS) {
  const mapa = {};
  for (const par of String(texto || '').split(/[;,\s]+/)) {
    const m = par.match(/^(\d+)=(.+)$/);
    if (m) mapa[m[1]] = m[2];
  }
  return mapa;
}

function configurado() {
  return Boolean(process.env.OLT_SSH_USER && process.env.OLT_SSH_PASS && Object.keys(lerMapaOlts()).length);
}

// Abre um shell na OLT e devolve { nome, rodar(comando), fechar() }. Um comando por vez.
function abrirSessaoOlt(host, { senha, timeoutMs = Number(process.env.OLT_SSH_TIMEOUT_MS || 30000) } = {}) {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    let stream = null;
    let buffer = '';
    let aguardando = null; // { resolve, reject } do comando em andamento
    let encerrado = false;
    let nome = null;

    const timer = setTimeout(() => fechar(erroComCodigo('Tempo limite esgotado ao consultar a OLT.', 'ETIMEDOUT')), timeoutMs);

    function fechar(err) {
      if (encerrado) return;
      encerrado = true;
      clearTimeout(timer);
      try { if (stream) stream.write('exit\n'); } catch { /* já fechado */ }
      conn.end();
      if (err) {
        if (aguardando) aguardando.reject(err);
        else reject(err);
      }
    }

    function aoReceber(dados) {
      buffer += dados.toString('utf8');
      if (MAIS.test(buffer)) { buffer = buffer.replace(MAIS, ''); stream.write(' '); return; }
      const m = buffer.match(PROMPT);
      if (!m) return;
      const saida = buffer;
      buffer = '';
      if (!nome) {
        nome = m[1];
        resolve({
          nome,
          rodar(comando) {
            if (encerrado) return Promise.reject(erroComCodigo('Sessão com a OLT encerrada.', 'ECONNRESET'));
            return new Promise((res, rej) => {
              aguardando = { resolve: res, reject: rej };
              stream.write(comando + '\n');
            });
          },
          fechar: () => fechar(),
        });
      } else if (aguardando) {
        const a = aguardando;
        aguardando = null;
        a.resolve(saida);
      }
    }

    conn.on('ready', () => {
      conn.shell({ term: 'vt100', cols: 200, rows: 500 }, (err, s) => {
        if (err) return fechar(err);
        stream = s;
        s.on('data', aoReceber);
        s.on('close', () => fechar(erroComCodigo('A OLT encerrou a sessão SSH.', 'ECONNRESET')));
      });
    });
    conn.on('error', (err) => fechar(err));

    conn.connect({
      host,
      port: Number(process.env.OLT_SSH_PORT || 22),
      username: process.env.OLT_SSH_USER,
      password: senha,
      readyTimeout: 8000,
    });
  });
}

// `abrirSessao` é injetável para os testes não precisarem de uma OLT real
function criarServicoOLT({ abrirSessao = abrirSessaoOlt, totalPons = Number(process.env.OLT_PONS || 16) } = {}) {
  async function consultarSinal(login, vlanBruta) {
    const numero = numeroDoLogin(login);
    if (!numero) throw erroComCodigo('O login não começa com número; não dá para achar a ONU pelo nome.', 'SEM_NUMERO');

    const vlan = String(vlanBruta || '').match(/^\d+/)?.[0];
    const host = vlan && lerMapaOlts()[vlan];
    if (!host) throw erroComCodigo(`Nenhuma OLT cadastrada para a VLAN ${vlan || '?'} (OLT_HOSTS no .env).`, 'OLT_DESCONHECIDA');

    // Senha própria por VLAN (OLT_SSH_PASS_560) ou a geral (OLT_SSH_PASS)
    const senha = process.env[`OLT_SSH_PASS_${vlan}`] || process.env.OLT_SSH_PASS;
    const sessao = await abrirSessao(host, { senha });
    try {
      for (let pon = 1; pon <= totalPons; pon++) {
        const lista = await sessao.rodar(`show interface gpon 1/1/${pon} onu`);
        const [onu] = onusDoLogin(listarOnus(lista), login);
        if (!onu) continue;

        const detalhe = interpretarDetalheOnu(await sessao.rodar(`show interface gpon ${onu.pon} onu ${onu.id}`));
        return { olt: sessao.nome, vlan, pon: onu.pon, onuId: onu.id, serial: onu.serial, ...detalhe };
      }
      throw erroComCodigo(`ONU com o número ${numero} não encontrada nas PONs da OLT ${sessao.nome}.`, 'ONU_NAO_ENCONTRADA');
    } finally {
      sessao.fechar();
    }
  }

  return { consultarSinal, configurado };
}

module.exports = { criarServicoOLT, abrirSessaoOlt, lerMapaOlts, configurado };
