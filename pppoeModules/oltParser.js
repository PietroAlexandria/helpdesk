/* global require, module */
// oltParser.js — interpreta saídas da OLT Datacom (DmOS). Funções puras.
//   show interface gpon 1/1/<PON> onu          -> lista de ONUs da PON
//   show interface gpon 1/1/<PON> onu <ID>     -> detalhe da ONU (Rx Optical Power = dB)
const { limparSaida } = require('./huaweiParser');

// Linha da lista: "1/1/6     6        ZTEGD42B1C47    Up           None        CX_49-7257-Nome"
// As colunas são separadas por 2+ espaços; o nome pode faltar.
const LINHA_ONU = /^\s*(\d+\/\d+\/\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s{2,}(.+?)(?:\s{2,}(.*?))?\s*$/;

function listarOnus(bruto) {
  const onus = [];
  for (const linha of limparSaida(bruto).split('\n')) {
    const m = linha.match(LINHA_ONU);
    if (!m) continue;
    onus.push({
      pon: m[1],
      id: Number(m[2]),
      serial: m[3],
      estado: m[4],
      nome: (m[6] || '').trim(),
    });
  }
  return onus;
}

// Número do login PPPoE ("50915pietro" -> "50915"); o nome da ONU segue CAIXA-<número>-Nome
function numeroDoLogin(login) {
  return String(login || '').match(/^\d+/)?.[0] || null;
}

// ONUs cujo nome contém o número do login como "palavra" (CX_49-7257-Nome, Cx_50_24199_nome,
// 6589-Nome). Não confunde 7257 com 172571. As que estão Up vêm primeiro.
function onusDoLogin(onus, login) {
  const numero = numeroDoLogin(login);
  if (!numero) return [];
  const re = new RegExp(`(^|[^0-9])${numero}([^0-9]|$)`);
  return onus
    .filter((o) => re.test(o.nome))
    .sort((a, b) => (b.estado === 'Up') - (a.estado === 'Up'));
}

// "Rx Optical Power [dBm]  : -25.85" -> -25.85 (null se não houver leitura)
function lerCampoNumero(texto, rotulo) {
  const m = texto.match(new RegExp(`^\\s*${rotulo}\\s*:\\s*(-?\\d+(?:[.,]\\d+)?)`, 'mi'));
  return m ? Number(m[1].replace(',', '.')) : null;
}

function lerCampoTexto(texto, rotulo) {
  const m = texto.match(new RegExp(`^\\s*${rotulo}\\s*:[ \\t]*(.*?)\\s*$`, 'mi'));
  return m && m[1] ? m[1] : null;
}

function interpretarDetalheOnu(bruto) {
  const texto = limparSaida(bruto);
  return {
    nome: lerCampoTexto(texto, 'Name'),
    estado: lerCampoTexto(texto, 'Operational state'),
    uptime: lerCampoTexto(texto, 'Uptime'),
    distancia: lerCampoTexto(texto, 'Distance'),
    lineProfile: lerCampoTexto(texto, 'Line Profile'),
    atualizadoEm: lerCampoTexto(texto, 'Last updated'),
    rxDbm: lerCampoNumero(texto, 'Rx Optical Power \\[dBm\\]'),
    txDbm: lerCampoNumero(texto, 'Tx Optical Power \\[dBm\\]'),
  };
}

module.exports = { listarOnus, numeroDoLogin, onusDoLogin, interpretarDetalheOnu };
