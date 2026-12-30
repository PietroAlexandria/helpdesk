// Solicitar prioridade: bloco opcional no fim do card de agendamento. Monta a mensagem que vai para o
// grupo do apoio técnico/agendamento. Na view basta: <div class="prioridade" data-assunto="Sem Conexão"></div>

function montarPrioridade(bloco) {
    bloco.innerHTML = `
        <hr class="sep">
        <label class="radio-btn prioridade-check">
            <input type="checkbox" data-prioridade="ativar"><span>🚨 Solicitar prioridade</span>
        </label>
        <div class="prioridade-form" style="display:none">
            <div class="field">
                <label class="radio-btn prioridade-check">
                    <input type="checkbox" data-prioridade="corp"><span>🏢 Cliente CORP</span>
                </label>
            </div>
            <div class="field">
                <label>Protocolo do Atendimento</label>
                <input type="text" data-prioridade="protocolo" aria-label="Protocolo do atendimento" autocomplete="off" placeholder="Ex: 20261227142200886773">
            </div>
            <div class="field">
                <label>ID do Contrato</label>
                <input type="text" data-prioridade="id" aria-label="ID do contrato" autocomplete="off" placeholder="Ex: 12345">
            </div>
            <div class="field">
                <label>Nome do Titular</label>
                <input type="text" data-prioridade="titular" aria-label="Nome do titular" autocomplete="off" placeholder="Ex: Pietro de Alexandria Picoli">
            </div>
            <div class="field">
                <label>Motivo (opcional)</label>
                <textarea data-prioridade="motivo" aria-label="Motivo" placeholder="Ex: Cliente precisa da conexão para estudar."></textarea>
            </div>
            <div class="btn-group">
                <button type="button" class="btn-copy" onclick="copiarPrioridade(this)">📋 Copiar Solicitação</button>
            </div>
        </div>`;
    campoPrioridade(bloco, 'ativar').addEventListener('change', e => abrirPrioridade(bloco, e.target.checked));
}

function campoPrioridade(bloco, nome) {
    return bloco.querySelector(`[data-prioridade="${nome}"]`);
}

function abrirPrioridade(bloco, aberto) {
    bloco.querySelector('.prioridade-form').style.display = aberto ? 'block' : 'none';
    if (!aberto) return;
    // Via OPA: aproveita o protocolo já digitado na coleta (dá para trocar)
    const via = document.querySelector('input[name="via"]:checked')?.value || '';
    const protocoloOpa = document.querySelector('input[name="protocolo-opa"]')?.value.trim() || '';
    const protocolo = campoPrioridade(bloco, 'protocolo');
    if (via === 'OPA' && protocoloOpa && !protocolo.value) protocolo.value = protocoloOpa;
}

function saudacaoPrioridade(hora = new Date().getHours()) {
    if (hora < 12) return 'Bom dia';
    return hora < 18 ? 'Boa tarde' : 'Boa noite';
}

function copiarPrioridade(botao) {
    const bloco = botao.closest('.prioridade');
    const valor = nome => campoPrioridade(bloco, nome).value.trim();
    const protocolo = valor('protocolo');
    const id        = valor('id');
    const titular   = valor('titular');
    const motivo    = valor('motivo');

    if (!protocolo) { mostrarAlerta('Preencha o PROTOCOLO do atendimento!'); return; }
    if (!id)        { mostrarAlerta('Preencha o ID do contrato!'); return; }
    if (!titular)   { mostrarAlerta('Preencha o NOME DO TITULAR!'); return; }

    const corp = campoPrioridade(bloco, 'corp').checked ? 'CORP - ' : '';
    const texto = `${saudacaoPrioridade()}! *${corp}${bloco.dataset.assunto}*
${protocolo}
${id} - ${titular}
${motivo ? `\n${motivo}\n` : ''}
Poderiam verificar prioridade?
Obrigado!`;

    navigator.clipboard.writeText(texto)
        .then(() => feedbackBtn(botao, '📋 Copiar Solicitação'))
        .catch(() => mostrarAlerta('Erro ao copiar!'));
    try { salvarHistorico(texto, `Prioridade - ${bloco.dataset.assunto}`); } catch(e) {}
}

// Limpa e fecha os blocos dentro de `raiz` (o card do agendamento ou a página toda)
function limparPrioridade(raiz = document) {
    raiz.querySelectorAll('.prioridade').forEach(bloco => {
        bloco.querySelectorAll('input[type="checkbox"]').forEach(el => el.checked = false);
        bloco.querySelectorAll('input[type="text"], textarea').forEach(el => el.value = '');
        abrirPrioridade(bloco, false);
    });
}

document.querySelectorAll('.prioridade').forEach(montarPrioridade);
