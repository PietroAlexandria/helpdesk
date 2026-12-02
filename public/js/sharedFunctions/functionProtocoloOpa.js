// Protocolo OPA na Coleta de Dados: o campo só aparece (e é obrigatório) quando a via é "OPA! Suite".

function atualizarCampoProtocoloOpa() {
    const campo = document.getElementById('campo-protocolo-opa');
    if (!campo) return;
    const via = document.querySelector('input[name="via"]:checked')?.value || '';
    campo.style.display = via === 'OPA' ? 'block' : 'none';
}

// Retorna o protocolo digitado ('' se a via não for OPA) ou null se faltar quando obrigatório
function protocoloOpaColeta() {
    const via = document.querySelector('input[name="via"]:checked')?.value || '';
    if (via !== 'OPA') return '';
    const protocolo = document.querySelector('input[name="protocolo-opa"]')?.value.trim() || '';
    if (!protocolo) { mostrarAlerta('Preencha o PROTOCOLO OPA!'); return null; }
    return protocolo;
}

function linhaProtocoloOpa(protocolo) {
    return protocolo ? `\nProtocolo OPA: ${protocolo}` : '';
}

function limparProtocoloOpa() {
    const campo = document.querySelector('input[name="protocolo-opa"]');
    if (campo) campo.value = '';
    atualizarCampoProtocoloOpa();
}

document.addEventListener('change', e => {
    if (e.target.matches?.('input[name="via"]')) atualizarCampoProtocoloOpa();
});
document.addEventListener('DOMContentLoaded', atualizarCampoProtocoloOpa);
