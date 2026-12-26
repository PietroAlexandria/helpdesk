// DB Elevado: agendamento para clientes com sinal da ONU em -30 dBm ou menos.

const LIMITE_DB = -30;

// Converte "-30,46", "30.46" ou "-30.46 dBm" em número (sempre negativo)
function lerDb() {
    const bruto = (document.getElementById('dbm')?.value || '').replace(',', '.').replace(/[^\d.-]/g, '');
    if (!bruto || isNaN(parseFloat(bruto))) return null;
    const valor = parseFloat(bruto);
    return valor > 0 ? -valor : valor;
}

function formatarDb(valor) {
    return valor.toFixed(2).replace(/\.00$/, '');
}

function avaliarDb() {
    const status = document.getElementById('db-status');
    const valor = lerDb();
    if (valor === null) { status.style.display = 'none'; return; }

    status.style.display = 'block';
    if (valor <= LIMITE_DB) {
        status.className = 'db-status db-alto';
        status.textContent = `🔴 ${formatarDb(valor)} dBm — DB elevado, seguir com o agendamento.`;
    } else {
        status.className = 'db-status db-ok';
        status.textContent = `🟢 ${formatarDb(valor)} dBm — sinal acima de -30, não se encaixa em DB elevado.`;
    }
}

function toggleManutencao() {
    const sim = document.querySelector('input[name="manutencao"]:checked')?.value === 'manutencaoSim';
    document.getElementById('field-dia-manutencao').style.display = sim ? 'block' : 'none';
}

function disponibilidadeDb() {
    const disp = document.querySelector('input[name="disponibilidade-agendamento"]:checked')?.value || '';
    if (disp === 'manha') return 'Manhã';
    if (disp === 'tarde') return 'Tarde';
    if (disp === 'qualquerHoraio') return 'Qualquer Horário';
    if (disp === 'horario-especifico') return document.querySelector('textarea[name="horarioEsp"]')?.value.trim() || '';
    return '';
}

function contatosDb() {
    return [...document.querySelectorAll('#lista-contatos input[name="contatoAg"]')]
        .map(el => el.value.trim())
        .filter(v => v);
}

// Monta o texto da OS no modelo de agendamento de DB Elevado
function montarOsDb() {
    const db = lerDb();
    const dbTexto = db === null ? '' : formatarDb(db);

    const tempo = document.querySelector('input[name="tempo-db"]:checked')?.value || '';
    const tempoTexto = { 'hoje': 'desde hoje', 'alguns-dias': 'há alguns dias', 'semanas': 'há algumas semanas' }[tempo];

    const manutencao = document.querySelector('input[name="manutencao"]:checked')?.value || '';
    const diaManutencao = document.getElementById('dia-manutencao')?.value.trim() || '';

    const descricao = document.getElementById('obs-db')?.value.trim() || '';

    const relato = [];
    relato.push(`Cliente com dB Elevado${tempoTexto ? ` ${tempoTexto}` : ''}.`);

    if (manutencao === 'manutencaoSim') {
        relato.push(`Manutenção realizada${diaManutencao ? ` no dia ${diaManutencao}` : ''}, e desde então, dB permanece alto (${dbTexto} atualmente).`);
    } else {
        relato.push(`dB atual: ${dbTexto}.`);
    }

    if (descricao) relato.push(descricao);

    return `Agendado por: ${document.getElementById('nomeAg')?.value.trim() || ''}
Contato: ${contatosDb().join(' / ')}
Disponibilidade: ${disponibilidadeDb()}

${relato.join('\n')}

Login PPPoE: ${document.getElementById('loginpppoe')?.value.trim() || ''}
Senha PPPoE: ${document.getElementById('senhapppoe')?.value.trim() || ''}`;
}

function atualizarPreviewDb() {
    const preview = document.getElementById('preview-db');
    if (preview) preview.textContent = montarOsDb();
}

function copiarColetaDb(botao) {
    const via     = document.querySelector('input[name="via"]:checked')?.value || '';
    const nome    = document.querySelector('input[name="nome"]')?.value || '';
    const contato = document.querySelector('input[name="contato"]')?.value || '';

    if (!via)  { mostrarAlerta('Selecione uma VIA de contato!'); return; }
    if (!nome) { mostrarAlerta('Preencha o campo NOME!'); return; }
    if (!contato || contato.replace(/\D/g, '').length < 10) { mostrarAlerta('Preencha o campo CONTATO!'); return; }
    const protocoloOpa = protocoloOpaColeta();
    if (protocoloOpa === null) return;

    const texto = `Cliente entrou em contato via ${via}
Nome: ${nome}
Contato: ${contato}${linhaProtocoloOpa(protocoloOpa)}
Motivo: DB Elevado`;

    navigator.clipboard.writeText(texto)
        .then(() => feedbackBtn(botao, '📋 Copiar Coleta'))
        .catch(() => mostrarAlerta('Erro ao copiar!'));
    try { salvarHistorico(texto, 'Coleta - DB Elevado'); } catch(e) {}
}

function copiarAgendamentoDb(botao) {
    if (!document.getElementById('nomeAg')?.value.trim()) { mostrarAlerta('Preencha o campo AGENDADO POR!'); return; }

    const contatos = contatosDb();
    if (contatos.length === 0 || contatos.some(c => c.replace(/\D/g, '').length < 10)) {
        mostrarAlerta('Preencha o campo CONTATO com pelo menos 10 dígitos!'); return;
    }

    const db = lerDb();
    if (db === null) { mostrarAlerta('Consulte o dB do cliente pelo LOGIN PPPoE!'); return; }
    if (db > LIMITE_DB) { mostrarAlerta(`Sinal ${formatarDb(db)} dBm não se encaixa em DB elevado (precisa ser -30 ou menos)!`); return; }

    if (!document.querySelector('input[name="tempo-db"]:checked'))   { mostrarAlerta('Informe há quanto tempo o dB está elevado!'); return; }
    if (!document.querySelector('input[name="manutencao"]:checked')) { mostrarAlerta('Informe se já houve manutenção recente!'); return; }

    const texto = montarOsDb();
    navigator.clipboard.writeText(texto)
        .then(() => feedbackBtn(botao, '📋 Copiar Agendamento'))
        .catch(() => mostrarAlerta('Erro ao copiar!'));
    try { salvarHistorico(texto, 'Agendamento - DB Elevado'); } catch(e) {}
}

function limparAgendamentoDb() {
    document.getElementById('nomeAg').value = '';
    document.querySelectorAll('#lista-contatos input').forEach(el => el.value = '');
    document.querySelectorAll('#lista-contatos .btn-remove').forEach(el => el.closest('.campo-contato').remove());
    document.querySelectorAll('input[name="disponibilidade-agendamento"], input[name="tempo-db"], input[name="manutencao"]')
        .forEach(el => el.checked = false);
    document.getElementById('horario-especifico-agendamento').style.display = 'none';
    document.getElementById('field-dia-manutencao').style.display = 'none';
    document.querySelector('textarea[name="horarioEsp"]').value = '';
    ['dbm', 'dia-manutencao', 'obs-db', 'loginpppoe', 'senhapppoe'].forEach(id => document.getElementById(id).value = '');
    const info = document.getElementById('db-consulta-info');
    info.style.display = 'none';
    info.textContent = '';
    avaliarDb();
    atualizarPreviewDb();
}

// Consulta o dB atual pelo login PPPoE: GET /api/pppoe/:login?sinal=1
// (Ultron dá a VLAN -> OLT; na OLT acha a ONU pelo número do login e lê o Rx Optical Power).
// Usa o mesmo acesso da Consulta PPPoE (SENHA_PPPOE ou sessão N2), guardado em localStorage.
function headersPPPoE() {
    const h = {};
    try {
        const t  = localStorage.getItem('pppoe-token');
        const n2 = localStorage.getItem('n2-token');
        if (t)  h['x-pppoe-token'] = t;
        if (n2) h['x-n2-token'] = n2;
    } catch(e) {}
    return h;
}

async function liberarConsultaPPPoE() {
    const senha = window.prompt('Senha da consulta PPPoE:');
    if (!senha) return false;
    const r = await fetch('/api/auth/pppoe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senha })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.erro || 'Falha ao liberar a consulta PPPoE.');
    try { localStorage.setItem('pppoe-token', data.token); } catch(e) {}
    return true;
}

async function consultarDbPorLogin() {
    const login = document.getElementById('loginpppoe').value.trim();
    const info  = document.getElementById('db-consulta-info');
    const botao = document.getElementById('btn-consultar-db');
    if (!login) { mostrarAlerta('Informe o LOGIN PPPoE para consultar!'); return; }
    if (!/^[A-Za-z0-9._@-]{1,64}$/.test(login)) { mostrarAlerta('Login inválido: use só letras, números e . _ @ -'); return; }

    botao.disabled = true;
    botao.textContent = '⏳ Consultando...';
    try {
        const url = `/api/pppoe/${encodeURIComponent(login)}?sinal=1`;
        let res = await fetch(url, { headers: headersPPPoE() });
        if (res.status === 401) {
            try { localStorage.removeItem('pppoe-token'); } catch(e) {}
            if (!(await liberarConsultaPPPoE())) return;
            res = await fetch(url, { headers: headersPPPoE() });
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.erro || `Erro ${res.status} na consulta.`);

        document.getElementById('dbm').value = Number.isFinite(data.sinalDb) ? formatarDb(data.sinalDb) : '';
        const partes = [data.online ? '🟢 Online no Ultron' : `🔴 Offline no Ultron${data.mensagem ? ` (${data.mensagem})` : ''}`];
        const onu = data.sinal || {};
        if (onu.olt)   partes.push(onu.olt);
        if (onu.pon)   partes.push(`PON ${onu.pon} · ONU ${onu.onuId}`);
        if (onu.nome)  partes.push(onu.nome);
        partes.push(`consultado às ${new Date().toLocaleTimeString('pt-BR')}`);
        info.textContent = partes.join(' · ');
        info.style.display = 'block';

        if (!Number.isFinite(data.sinalDb)) {
            mostrarAlerta(onu.erro || 'A OLT não retornou o dB para esse login.');
        }
        avaliarDb();
        atualizarPreviewDb();
    } catch (err) {
        mostrarAlerta(err.message || 'Erro ao consultar o Ultron.');
    } finally {
        botao.disabled = false;
        botao.textContent = '🔍 Consultar dB';
    }
}

function feedbackBtn(botao, textoOriginal) {
    mostrarAlerta('Copiado com sucesso!', 'sucesso');
    botao.textContent = '✅ Copiado!';
    botao.disabled = true;
    setTimeout(() => {
        botao.textContent = textoOriginal;
        botao.disabled = false;
    }, 1000);
}

// Dados vindos da Conexão Lenta (botão "Agendar DB Elevado")
function preencherDoConexaoLenta() {
    const raw = sessionStorage.getItem('dbElevado');
    if (!raw) return;
    sessionStorage.removeItem('dbElevado');
    try {
        const { dbm, login, senha, obs } = JSON.parse(raw);
        if (dbm)   document.getElementById('dbm').value = dbm;
        if (login) document.getElementById('loginpppoe').value = login;
        if (senha) document.getElementById('senhapppoe').value = senha;
        if (obs)   document.getElementById('obs-db').value = obs;
    } catch(e) {}
}

document.addEventListener('DOMContentLoaded', () => {
    preencherDoConexaoLenta();

    // Contato da coleta já entra como contato do agendamento
    const contatoColeta = document.querySelector('input[name="contato"]');
    const contatoAg = document.getElementById('contatoAg');
    const copiarContato = () => { if (contatoAg && !contatoAg.dataset.editado) contatoAg.value = contatoColeta.value; };
    contatoColeta?.addEventListener('input', copiarContato);
    contatoAg?.addEventListener('input', () => { contatoAg.dataset.editado = '1'; });

    avaliarDb();
    // Aguarda o preenchimento da coleta (functionPreencherColeta) antes do primeiro preview
    setTimeout(() => { copiarContato(); atualizarPreviewDb(); }, 0);

    document.querySelector('.container').addEventListener('input', atualizarPreviewDb);
    document.querySelector('.container').addEventListener('change', atualizarPreviewDb);
    document.querySelector('.container').addEventListener('click', () => setTimeout(atualizarPreviewDb, 0));
});
