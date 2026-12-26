// Testes da consulta de sinal (dB) na OLT Datacom: parser, serviço e SSH contra uma OLT simulada.
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { listarOnus, numeroDoLogin, onusDoLogin, interpretarDetalheOnu } = require('../pppoeModules/oltParser');
const { criarServicoOLT, abrirSessaoOlt, lerMapaOlts } = require('../pppoeModules/oltService');
const { criarServicoPPPoE } = require('../pppoeModules/pppoeService');

const LISTA = fs.readFileSync(path.join(__dirname, 'fixtures', 'dmos-gpon-onu-lista.txt'), 'utf8');
const DETALHE = fs.readFileSync(path.join(__dirname, 'fixtures', 'dmos-gpon-onu-detalhe.txt'), 'utf8');
const ULTRON = fs.readFileSync(path.join(__dirname, 'fixtures', 'huawei-access-user-online.txt'), 'utf8');

function comEnv(vars, fn) {
  const antes = {};
  for (const k of Object.keys(vars)) { antes[k] = process.env[k]; process.env[k] = vars[k]; }
  const restaurar = () => { for (const k of Object.keys(vars)) { if (antes[k] === undefined) delete process.env[k]; else process.env[k] = antes[k]; } };
  return Promise.resolve().then(fn).finally(restaurar);
}

describe('parser DmOS', () => {
  test('lista de ONUs: PON, ID, serial, estado e nome', () => {
    const onus = listarOnus(LISTA);
    assert.equal(onus.length, 11);
    assert.deepEqual(onus[2], { pon: '1/1/6', id: 6, serial: 'ZTEG00000006', estado: 'Up', nome: 'CX_49-7257-Ciclana_Rosa' });
    assert.equal(onus[3].estado, 'Down');
  });

  test('acha a ONU pelo número do login, sem confundir números parecidos', () => {
    const onus = listarOnus(LISTA);
    assert.equal(numeroDoLogin('7257ciclana'), '7257');
    assert.equal(numeroDoLogin('semnumero'), null);
    assert.deepEqual(onusDoLogin(onus, '7257ciclana').map((o) => o.id), [6]);   // não pega 172571
    assert.deepEqual(onusDoLogin(onus, '24199deise').map((o) => o.id), [52]);   // Cx_50_24199_nome
    assert.deepEqual(onusDoLogin(onus, '6589joana').map((o) => o.id), [26]);    // nome sem caixa
    assert.deepEqual(onusDoLogin(onus, '43971joao').map((o) => o.id), [47, 51]); // repetida: Up primeiro
    assert.deepEqual(onusDoLogin(onus, '99999x'), []);
  });

  test('detalhe da ONU: Rx/Tx em dBm e dados da ONU', () => {
    const d = interpretarDetalheOnu(DETALHE);
    assert.equal(d.rxDbm, -25.85);
    assert.equal(d.txDbm, 1.31);
    assert.equal(d.nome, 'CX_49-7257-Ciclana_Rosa');
    assert.equal(d.estado, 'Up');
    assert.equal(d.lineProfile, 'ULTRON-560-ROUTER');
    assert.equal(interpretarDetalheOnu('nada').rxDbm, null);
  });

  test('mapa VLAN -> OLT do .env', () => {
    assert.deepEqual(lerMapaOlts('560=10.0.0.1;561=olt2.interno'), { 560: '10.0.0.1', 561: 'olt2.interno' });
    assert.deepEqual(lerMapaOlts(''), {});
  });
});

describe('serviço da OLT', () => {
  // Sessão falsa: a ONU 7257 está na PON 6
  function sessaoFalsa(comandos) {
    return async () => ({
      nome: 'OLT1-TESTE',
      rodar: async (c) => {
        comandos.push(c);
        if (c === 'show interface gpon 1/1/6 onu') return LISTA;
        if (c === 'show interface gpon 1/1/6 onu 6') return DETALHE;
        return 'OLT1-TESTE# \n  Itf  ONU ID\n------\nOLT1-TESTE#';
      },
      fechar: () => comandos.push('fechou'),
    });
  }

  test('VLAN escolhe a OLT, percorre as PONs, para ao achar e lê o Rx', () => comEnv({ OLT_HOSTS: '560=10.9.9.9' }, async () => {
    const comandos = [];
    let host;
    const abrir = sessaoFalsa(comandos);
    const servico = criarServicoOLT({ abrirSessao: (h, o) => { host = h; return abrir(h, o); }, totalPons: 16 });
    const r = await servico.consultarSinal('7257ciclana', '560/-');
    assert.equal(host, '10.9.9.9');
    assert.equal(r.rxDbm, -25.85);
    assert.equal(r.pon, '1/1/6');
    assert.equal(r.onuId, 6);
    assert.equal(r.olt, 'OLT1-TESTE');
    assert.equal(comandos.length, 8); // PONs 1..6 + detalhe + fechou
    assert.equal(comandos.at(-1), 'fechou');
  }));

  test('erros claros: VLAN sem OLT, login sem número, ONU não achada', () => comEnv({ OLT_HOSTS: '560=10.9.9.9' }, async () => {
    const comandos = [];
    const servico = criarServicoOLT({ abrirSessao: sessaoFalsa(comandos), totalPons: 8 });
    await assert.rejects(servico.consultarSinal('7257x', '999/-'), { code: 'OLT_DESCONHECIDA' });
    await assert.rejects(servico.consultarSinal('semnumero', '560/-'), { code: 'SEM_NUMERO' });
    await assert.rejects(servico.consultarSinal('99999x', '560/-'), { code: 'ONU_NAO_ENCONTRADA' });
    assert.equal(comandos.at(-1), 'fechou'); // fecha a sessão mesmo quando não acha
  }));
});

describe('consulta PPPoE com sinal', () => {
  const ultron = async () => ULTRON; // fixture: PeVlan 560, login 12345fulano

  test('sem ?sinal não toca na OLT', async () => {
    const olt = { configurado: () => assert.fail('não deveria'), consultarSinal: () => assert.fail('não deveria') };
    const r = await criarServicoPPPoE({ executar: ultron, olt }).consultar('12345fulano');
    assert.equal(r.sinalDb, undefined);
  });

  test('com sinal: passa login e VLAN do Ultron para a OLT e devolve o dB', async () => {
    let args;
    const olt = { configurado: () => true, consultarSinal: async (...a) => { args = a; return { rxDbm: -30.46, pon: '1/1/2', onuId: 4 } } };
    const r = await criarServicoPPPoE({ executar: ultron, olt }).consultar('12345fulano', { sinal: true });
    assert.deepEqual(args, ['12345fulano', '560/-']);
    assert.equal(r.sinalDb, -30.46);
    assert.equal(r.online, true);
  });

  test('OLT não configurada ou com erro: resposta do Ultron continua, com o motivo', async () => {
    const semConfig = { configurado: () => false };
    let r = await criarServicoPPPoE({ executar: ultron, olt: semConfig }).consultar('12345fulano', { sinal: true });
    assert.equal(r.sinalDb, null);
    assert.match(r.sinal.erro, /não configurada/);

    const comErro = { configurado: () => true, consultarSinal: async () => { throw Object.assign(new Error('x'), { level: 'client-authentication' }); } };
    r = await criarServicoPPPoE({ executar: ultron, olt: comErro }).consultar('12345fulano', { sinal: true });
    assert.match(r.sinal.erro, /recusou/);
    assert.equal(r.online, true);
  });
});

describe('SSH contra uma OLT DmOS simulada', () => {
  const { Server, utils } = require('ssh2');

  // Banner + prompt "OLT1-TESTE#"; a lista sai paginada com --More--
  function iniciarOltFalsa(recebidos) {
    const chave = utils.generateKeyPairSync('ed25519').private;
    const servidor = new Server({ hostKeys: [chave] }, (cliente) => {
      cliente.on('authentication', (ctx) => (ctx.method === 'password' && ctx.username === 'suporte' && ctx.password === 'pw' ? ctx.accept() : ctx.reject()));
      cliente.on('session', (aceitar) => {
        const sessao = aceitar();
        sessao.on('pty', (ok) => ok && ok());
        sessao.on('shell', (ok) => {
          const s = ok();
          let linha = '';
          let resto = null;
          s.write('Welcome to the DmOS CLI\r\nsuporte connected using ssh on OLT1-TESTE\r\nOLT1-TESTE# ');
          s.on('data', (d) => {
            const txt = d.toString();
            if (txt === ' ' && resto !== null) { s.write('\r' + resto + '\r\nOLT1-TESTE# '); resto = null; return; }
            linha += txt;
            if (!linha.includes('\n')) return;
            const cmd = linha.trim();
            linha = '';
            recebidos.push(cmd);
            const corpo = (t) => t.split('\n').slice(1, -2).join('\r\n');
            if (cmd === 'show interface gpon 1/1/6 onu') {
              const linhas = corpo(LISTA).split('\r\n');
              s.write(cmd + '\r\n' + linhas.slice(0, 5).join('\r\n') + '\r\n --More-- ');
              resto = linhas.slice(5).join('\r\n');
            } else if (cmd === 'show interface gpon 1/1/6 onu 6') s.write(cmd + '\r\n' + corpo(DETALHE) + '\r\nOLT1-TESTE# ');
            else if (cmd.startsWith('show interface gpon')) s.write(cmd + '\r\n  Itf     ONU ID\r\nOLT1-TESTE# ');
            else if (cmd === 'exit') s.close();
          });
        });
      });
    });
    return new Promise((resolve) => servidor.listen(0, '127.0.0.1', () => resolve(servidor)));
  }

  test('acha a ONU atravessando a paginação e lê o Rx', async () => {
    const recebidos = [];
    const servidor = await iniciarOltFalsa(recebidos);
    try {
      await comEnv({ OLT_HOSTS: '560=127.0.0.1', OLT_SSH_PORT: String(servidor.address().port), OLT_SSH_USER: 'suporte', OLT_SSH_PASS: 'pw' }, async () => {
        const servico = criarServicoOLT({ abrirSessao: (h, o) => abrirSessaoOlt(h, { ...o, timeoutMs: 5000 }), totalPons: 8 });
        const r = await servico.consultarSinal('7257ciclana', '560/-');
        assert.equal(r.olt, 'OLT1-TESTE');
        assert.equal(r.rxDbm, -25.85);
        assert.equal(r.onuId, 6);
        assert.equal(recebidos.filter((c) => c !== 'exit').at(-1), 'show interface gpon 1/1/6 onu 6');
        assert.equal(recebidos.filter((c) => c.startsWith('show')).length, 7); // PONs 1..6 + detalhe
      });
    } finally {
      servidor.close();
    }
  });

  test('senha errada vira erro de autenticação', async () => {
    const servidor = await iniciarOltFalsa([]);
    try {
      await comEnv({ OLT_SSH_PORT: String(servidor.address().port), OLT_SSH_USER: 'suporte' }, async () => {
        await assert.rejects(abrirSessaoOlt('127.0.0.1', { senha: 'errada', timeoutMs: 5000 }), (e) => e.level === 'client-authentication');
      });
    } finally {
      servidor.close();
    }
  });
});
