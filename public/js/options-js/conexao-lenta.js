function copiarColetaDados(botao) {
    const via     = document.querySelector('input[name="via"]:checked')?.value || '';
    const nome    = document.querySelector('input[name="nome"]')?.value || '';
    const contato = document.querySelector('input[name="contato"]')?.value || '';

    if (!via)     { mostrarAlerta('Selecione uma VIA de contato!'); return; }
    if (!nome)    { mostrarAlerta('Preencha o campo NOME!'); return; }
    if (!contato || contato.replace(/\D/g, '').length < 10) { mostrarAlerta('Preencha o campo CONTATO!'); return; }
    const protocoloOpa = protocoloOpaColeta();
    if (protocoloOpa === null) return;

    //REINCIDENCIA
    const reincidenciaSelec = document.querySelector('input[name="reincidencia"]:checked')?.value || '';
    let reincidencia = '';
    if (reincidenciaSelec === 'reincidenciaSim') { reincidencia = 'Reinciência'; }
    else if (reincidenciaSelec === 'reincidenciaNao') { reincidencia = 'Conexão Lenta'; }
    if(!reincidencia) { mostrarAlerta('Selecione se é reincidência ou não!'); return; }

    const texto = `Cliente entrou em contato via ${via} 
Nome: ${nome} 
Contato: ${contato}${linhaProtocoloOpa(protocoloOpa)} 
Motivo: ${reincidencia}`;

    navigator.clipboard.writeText(texto)
        .then(() => feedbackBtn(botao, '📋 Copiar Coleta'))
        .catch(() => mostrarAlerta('Erro ao copiar!'));
    try { salvarHistorico(texto, 'Coleta - Conexão Lenta'); } catch(e) {}
}

function copiarDescFibra(botao) {
    const descricao = document.querySelector('textarea[name="descricao"]')?.value || '';
    if (!descricao) { mostrarAlerta('Preencha o campo DESCRIÇÃO!'); return; }

    const texto = `${descricao}`;

    navigator.clipboard.writeText(texto)
        .then(() => feedbackBtn(botao, '📋 Copiar Descrição'))
        .catch(() => mostrarAlerta('Erro ao copiar!'));
    try { salvarHistorico(texto, 'Conexão Lenta - Descrição - FIBRA'); } catch(e) {}
}

function copiarDescRadio(botao) {
    const descricaoRadio = document.querySelector('textarea[name="descricao-radio"]')?.value || '';
    if (!descricaoRadio) { mostrarAlerta('Preencha o campo DESCRIÇÃO!'); return; }

    const texto = `${descricaoRadio}`;

    navigator.clipboard.writeText(texto)
        .then(() => feedbackBtn(botao, '📋 Copiar Descrição'))
        .catch(() => mostrarAlerta('Erro ao copiar!'));
    try { salvarHistorico(texto, 'Conexão Lenta - Descrição - RÁDIO'); } catch(e) {}
}

// AGENDAMENTO FIBRA
function copiarAgendamentoFibra(botao) {
    const nomeAg = document.querySelector('input[name="nomeAg"]')?.value || '';
    if (!nomeAg)    { mostrarAlerta('Preencha o campo NOME!'); return; }

    const contatosAg = [...document.querySelectorAll('#lista-contatos input[name="contatoAg"]')]
        .map(el => el.value.trim())
        .filter(v => v);
        const contatosAgInvalido = contatosAg.some(c => c.replace(/\D/g, '').length < 10);
        if (contatosAg.length === 0 || contatosAgInvalido) { mostrarAlerta('Preencha o campo CONTATO com pelo menos 10 dígitos!'); return; }
    const contato = contatosAg.join(' / ');
    if (!contato) { mostrarAlerta('Preencha o campo CONTATO!'); return; }

    //DIAGNOSTICO 
    const diagnostico = document.querySelector('textarea[name="descricao"]')?.value || '';

    //REINCIDENCIA
    const reincidenciaSelec = document.querySelector('input[name="reincidencia"]:checked')?.value || '';
    let reincidencia = '';
    if (reincidenciaSelec === 'reincidenciaSim') { reincidencia = 'Reinciência'; }
    else if (reincidenciaSelec === 'reincidenciaNao') { reincidencia = 'Conexão Lenta'; }
    if(!reincidencia) { mostrarAlerta('Selecione se é reincidência ou não!'); return; }
    
    // DISPONIBILIDADE
    const dispSelecionada = document.querySelector(`input[name="disponibilidade-agendamento"]:checked`)?.value || '';
    let disponibilidade = '';
    if (dispSelecionada === 'manha')             { disponibilidade = 'Manhã'; }
    else if (dispSelecionada === 'tarde')         { disponibilidade = 'Tarde'; }
    else if (dispSelecionada === 'qualquerHoraio') { disponibilidade = 'Qualquer Horário'; }
    else if (dispSelecionada === 'horario-especifico') { disponibilidade = document.querySelector('textarea[name="horarioEsp"]')?.value || ''; }

    // EQUIPAMENTOS 
    const loginPPPOE     = document.getElementById('loginpppoe')?.value || '';
    const senhaPPPOE     = document.getElementById('senhapppoe')?.value || '';
    const olt            = document.getElementById('olt')?.value || '';
    const cxDesc         = document.getElementById('cxDesc')?.value || '';
    const pon            = document.getElementById('pon')?.value || '';
    const mac            = document.getElementById('mac')?.value || '';

    // TR069
    const trSelecionado = document.querySelector(`input[name="tr069"]:checked`)?.value || '';
    let tr069 = '';
    if (trSelecionado === 'TRativado')      { tr069 = ''; }
    else if (trSelecionado === 'ativarTR') { tr069 = `Por gentileza, ATIVAR o TR-069 no roteador do cliente e VERIFICAR com o suporte técnico se está ativo corretamente. 
Caso não seja compatível, INFORMAR na finalização da O.S.`; }

    // OS FINAL
    const texto = `Agendado por ${nomeAg}
Contato: ${contato}
Disponibilidade: ${disponibilidade} 
  
Diagnostico: ${reincidencia}

${diagnostico} 
  
Caixa: ON   
ONU: ON 
Router: ON 
  
OLT: ${olt}  
PON: ${pon} 
CAIXA: ${cxDesc} 
ONU MAC: ${mac} 
  
Favor verificar os equipamentos e cabeamento. 
  
Login PPPoE: ${loginPPPOE}  
Senha PPPoE: ${senhaPPPOE} ${tr069 ? `
    
${tr069}` : ''}`;

    navigator.clipboard.writeText(texto)
        .then(() => feedbackBtn(botao, '📋 Copiar Agendamento'))
        .catch(() => mostrarAlerta('Erro ao copiar!'));
    try { salvarHistorico(texto, 'Agendamento Fibra - Conexão Lenta'); } catch(e) {}
}

function copiarResolucaoFibra(botao) {

    //DIAGNOSTICO 
    const diagnostico = document.querySelector('textarea[name="descricao"]')?.value || '';

    const texto = `Caixa: ON  
ONU: ON  
Router: ON  

Descrição da resolução: 

${diagnostico}

Problema Solucionado!`;

    navigator.clipboard.writeText(texto)
        .then(() => feedbackBtn(botao, '📋 Copiar Agendamento'))
        .catch(() => mostrarAlerta('Erro ao copiar!'));
    try { salvarHistorico(texto, 'Resolução Fibra - Conexão Lenta'); } catch(e) {}
}

// AGENDAMENTO RÁDIO
function copiarAgendamentoRadio(botao) {
    const nomeAgRadio = document.querySelector('input[name="nomeAg-radio"]')?.value || '';
    if (!nomeAgRadio) { mostrarAlerta('Preencha o campo NOME!'); return; }

    const contatosAgRadio = [...document.querySelectorAll('#lista-contatos-radio input[name="contatoAg-radio"]')]
        .map(el => el.value.trim())
        .filter(v => v);
        const contatosAgInvalidoRadio = contatosAgRadio.some(c => c.replace(/\D/g, '').length < 10);
        if (contatosAgRadio.length === 0 || contatosAgInvalidoRadio) { mostrarAlerta('Preencha o campo CONTATO com pelo menos 10 dígitos!'); return; }
    const contatosRadio = contatosAgRadio.join(' / ');
    if (!contatosRadio) { mostrarAlerta('Preencha o campo CONTATO!'); return; }

    //REINCIDENCIA
    const reincidenciaSelec = document.querySelector('input[name="reincidencia"]:checked')?.value || '';
    let reincidencia = '';
    if (reincidenciaSelec === 'reincidenciaSim') { reincidencia = 'Reinciência'; }
    else if (reincidenciaSelec === 'reincidenciaNao') { reincidencia = 'Conexão Lenta'; }
    if(!reincidencia) { mostrarAlerta('Selecione se é reincidência ou não!'); return; }

    const diagnostico = document.querySelector('textarea[name="descricao-radio"]')?.value || '';

    const dispSelecionada = document.querySelector('input[name="disponibilidade-agendamento-radio"]:checked')?.value || '';
    let disponibilidade = '';
    if (dispSelecionada === 'manha')                { disponibilidade = 'Manhã'; }
    else if (dispSelecionada === 'tarde')            { disponibilidade = 'Tarde'; }
    else if (dispSelecionada === 'qualquerHoraio')   { disponibilidade = 'Qualquer Horário'; }
    else if (dispSelecionada === 'horario-especifico') { disponibilidade = document.querySelector('textarea[name="horarioEsp-Radio"]')?.value || ''; }

    const loginPPPOE_Radio  = document.getElementById('loginpppoe-radio')?.value || '';
    const senhaPPPOE_Radio  = document.getElementById('senhapppoe-radio')?.value || '';
    const ipRadio           = document.getElementById('ipRadio')?.value || '';
    const ipBase            = document.getElementById('ipBase')?.value || '';
    const encryptBase       = document.getElementById('encryptBase')?.value || '';
    const loc               = document.getElementById('loc')?.value || '';

    const trSelecionado_Radio = document.querySelector('input[name="tr069-radio"]:checked')?.value || '';
    let tr069_Radio = '';
    if (trSelecionado_Radio === 'ativarTR-radio') {
        tr069_Radio = `Por gentileza, ATIVAR o TR-069 no roteador do cliente e VERIFICAR com o suporte técnico se está ativo corretamente. 
Caso não seja compatível, INFORMAR na finalização da O.S.`;
    }

    const texto = `Agendado por ${nomeAgRadio} 
Contato: ${contatosRadio} 
Disponibilidade: ${disponibilidade} 

Diagnostico: ${reincidencia} 

${diagnostico} 

IP Rádio: ${ipRadio} 
IP Base: ${ipBase} 
Encrypt BASE: ${encryptBase} 

Login PPPoE: ${loginPPPOE_Radio} 
Senha PPPoE: ${senhaPPPOE_Radio} 

Localização: ${loc} ${tr069_Radio ? `
    
${tr069_Radio}` : ''}`;

    navigator.clipboard.writeText(texto)
        .then(() => feedbackBtn(botao, '📋 Copiar Agendamento'))
        .catch(() => mostrarAlerta('Erro ao copiar!'));
    try { salvarHistorico(texto, 'Agendamento Rádio - Conexão Lenta'); } catch(e) {}
}

function copiarResolucaoRadio(botao) {

    const diagnostico = document.querySelector('textarea[name="descricao-radio"]')?.value || '';

    const texto = `BASE: ON 
Rádio: ON 
PPPoE: ON 

Descrição da resolução: 

${diagnostico}

Problema Solucionado!`;

    navigator.clipboard.writeText(texto)
        .then(() => feedbackBtn(botao, '📋 Copiar Agendamento'))
        .catch(() => mostrarAlerta('Erro ao copiar!'));
    try { salvarHistorico(texto, 'Resolução Rádio - Conexão Lenta'); } catch(e) {}
}

function limparColeta() {
    document.querySelectorAll('input[name="via"], input[name="type"]').forEach(el => el.checked = false);
    document.querySelector('input[name="nome"]').value = '';
    document.querySelector('input[name="contato"]').value = '';
    limparProtocoloOpa();
    document.querySelectorAll('input[name="reincidencia"]').forEach(el => el.checked = false);
    document.querySelectorAll('input[name="agendamento"], input[name="agendamento-radio"]').forEach(el => el.checked = false);
    ['card-fibra', 'card-radio', 'field-agendamentoSim', 'field-agendamentoNao', 'field-agendamentoSim-radio', 'field-agendamentoNao-radio']
        .forEach(id => document.getElementById(id).style.display = 'none');
}

function limparDescCardFibra() {
    document.querySelector('textarea[name="descricao"]').value = '';
}

function limparDescCardRadio() {
    document.querySelector('textarea[name="descricao-radio"]').value = '';
}

function limparAgendamentoFibra() {
    document.querySelector('input[name="nomeAg"]').value = '';
    document.querySelectorAll('#lista-contatos input').forEach(el => el.value = '');
    document.querySelectorAll('#lista-contatos .btn-remove').forEach(el => el.closest('.campo-contato').remove());
    document.querySelectorAll('input[name="disponibilidade-agendamento"], input[name="tr069"]').forEach(el => el.checked = false);
    document.getElementById('horario-especifico-agendamento').style.display = 'none';
    document.querySelector('textarea[name="horarioEsp"]').value = '';
    ['loginpppoe','senhapppoe','olt','pon','cxDesc','mac'].forEach(id => document.getElementById(id).value = '');
}

function limparAgendamentoRadio() {
    document.querySelector('input[name="nomeAg-radio"]').value = '';
    document.querySelectorAll('#lista-contatos-radio input').forEach(el => el.value = '');
    document.querySelectorAll('#lista-contatos-radio .btn-remove').forEach(el => el.closest('.campo-contato-radio').remove());
    document.querySelectorAll('input[name="disponibilidade-agendamento-radio"], input[name="tr069-radio"]').forEach(el => el.checked = false);
    document.getElementById('horario-especifico-agendamento-radio').style.display = 'none';
    document.querySelector('textarea[name="horarioEsp-Radio"]').value = '';
    ['loginpppoe-radio','senhapppoe-radio','ipRadio','ipBase','encryptBase','loc'].forEach(id => document.getElementById(id).value = '');
}

// DB ELEVADO: a consulta PPPoE do card Fibra traz o dB do Ultron; em -30 dBm ou menos
// aparece o alerta que leva ao agendamento de DB Elevado
let dbConsultadoCl = null;

function verificarDbConexaoLenta(sinalDb) {
    const alerta = document.getElementById('db-alerta-cl');
    dbConsultadoCl = Number.isFinite(sinalDb) ? sinalDb : null;
    if (dbConsultadoCl === null || dbConsultadoCl > -30) { alerta.style.display = 'none'; return; }
    document.getElementById('db-alerta-cl-texto').textContent =
        `🔴 ${dbConsultadoCl.toFixed(2).replace(/\.00$/, '')} dBm — cliente com DB elevado. Seguir com o agendamento de DB Elevado.`;
    alerta.style.display = 'block';
}

document.addEventListener('pppoe:resultado', (ev) => {
    if (ev.target.id === 'pppoe-consulta-fibra') verificarDbConexaoLenta(ev.detail?.sinalDb);
});

function irParaDbElevado() {
    const via      = document.querySelector('input[name="via"]:checked')?.value || '';
    const nome     = document.querySelector('input[name="nome"]')?.value || '';
    const telefone = document.querySelector('input[name="contato"]')?.value || '';
    const protocoloOpa = document.querySelector('input[name="protocolo-opa"]')?.value || '';
    sessionStorage.setItem('coleta', JSON.stringify({ via, nome, telefone, protocoloOpa }));
    sessionStorage.setItem('dbElevado', JSON.stringify({
        dbm:   dbConsultadoCl === null ? '' : String(dbConsultadoCl),
        login: document.getElementById('loginpppoe')?.value || '',
        senha: document.getElementById('senhapppoe')?.value || '',
        obs:   document.getElementById('descricao')?.value || ''
    }));
    window.location.href = '/db-elevado';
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