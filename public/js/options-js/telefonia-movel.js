// Telefonia Móvel (MVNO / TIP): checklist de testes do N1 e montagem do ticket
// conforme o "Manual de Suporte Técnico — Telefonia Móvel".

const APN_POR_OPERADORA = { TIM: 'surf.br', Vivo: 'isp.br' };
const MAPA_COBERTURA = {
    TIM:  'https://www.tim.com.br/para-voce/cobertura-e-roaming/mapa-de-cobertura',
    Vivo: 'https://vivo.com.br/para-voce/por-que-vivo/qualidade/cobertura'
};
const ROTULOS_FALHA = {
    semSinal:    'Sem sinal',
    naoRealiza:  'Não realiza chamadas',
    naoRecebe:   'Não recebe chamadas',
    semInternet: 'Sem internet móvel',
    parcial:     'Falha parcial',
    multiplas:   'Múltiplas linhas afetadas'
};

// ── Leitura dos campos ───────────────────────────────────────────────────────
const valorCampo = id => (document.getElementById(id)?.value || '').trim();
const valorRadio = nome => document.querySelector(`input[name="${nome}"]:checked`)?.value || '';
const falhasMarcadas = () => [...document.querySelectorAll('input[name="falha"]:checked')].map(el => el.value);

function apnAtual() {
    const op = valorRadio('operadora');
    return APN_POR_OPERADORA[op] || '';
}

function textoApn() {
    const apn = apnAtual();
    return apn || 'surf.br (TIM) ou isp.br (Vivo)';
}

// ── Atualização dinâmica da tela ─────────────────────────────────────────────
function atualizarTela() {
    const op = valorRadio('operadora');
    const so = valorRadio('so') || 'Android';
    const falhas = falhasMarcadas();

    // APN da operadora
    const apn = apnAtual();
    document.getElementById('apn-valor').textContent = apn ? `${op} = ${apn}` : 'TIM = surf.br · Vivo = isp.br';
    document.querySelectorAll('.apn-inline').forEach(el => { el.textContent = apn || 'surf.br (TIM) / isp.br (Vivo)'; });

    // Mapa de cobertura da operadora (TIM por padrão)
    document.getElementById('link-cobertura').href = MAPA_COBERTURA[op] || MAPA_COBERTURA.TIM;

    // Passo a passo do sistema do aparelho
    document.querySelectorAll('.guia-lista').forEach(el => { el.style.display = el.dataset.so === so ? '' : 'none'; });
    document.querySelectorAll('.guia-so').forEach(el => { el.textContent = `(${so === 'iOS' ? 'iPhone' : 'Android'})`; });

    // APN em destaque quando o problema é internet
    document.getElementById('passo-apn').classList.toggle('passo-destaque', falhas.includes('semInternet'));

    // Teste de chamadas só para falha de ligação
    const recebe = falhas.includes('naoRecebe');
    const realiza = falhas.includes('naoRealiza');
    document.getElementById('passo-chamadas').style.display = (recebe || realiza) ? '' : 'none';
    document.getElementById('bloco-recebe').style.display = recebe ? '' : 'none';
    document.getElementById('bloco-realiza').style.display = realiza ? '' : 'none';

    // Múltiplas linhas → possível ocorrência coletiva
    document.getElementById('bloco-multiplas').style.display = falhas.includes('multiplas') ? '' : 'none';

    // Sem cobertura prevista
    document.getElementById('aviso-sem-cobertura').style.display =
        valorRadio('cobertura') === 'Sem cobertura prevista' ? '' : 'none';
}

function preencherAgora(id) {
    const agora = new Date();
    const hh = String(agora.getHours()).padStart(2, '0');
    const mm = String(agora.getMinutes()).padStart(2, '0');
    const dd = String(agora.getDate()).padStart(2, '0');
    const mes = String(agora.getMonth() + 1).padStart(2, '0');
    document.getElementById(id).value = `${dd}/${mes} ${hh}:${mm}`;
}

// ── Instruções para enviar ao cliente ────────────────────────────────────────
function instrucaoCliente(tipo) {
    const so = valorRadio('so') || 'Android';
    const ios = so === 'iOS';
    const apn = textoApn();

    switch (tipo) {
        case 'modoAviao':
            return `Poderia realizar um procedimento?\nAtive o *modo avião* do celular, aguarde uns *30 segundos* e desative novamente.\nDepois aguarde o sinal voltar e teste novamente, por gentileza.`;
        case 'reiniciar':
            return `Poderia *reiniciar o celular* por gentileza?\nApós ligar, aguarde o aparelho carregar por completo e verifique se aparece o sinal da operadora. Depois teste novamente as ligações e a internet.`;
        case 'chip':
            return ios
                ? `Poderia verificar uma configuração?\nVá em *Ajustes > Celular* e confira se a linha da CedNet está ativada. Em seguida, em *Dados Celulares*, confira se a linha da CedNet está selecionada, e em *Linha Padrão de Voz* também.`
                : `Poderia verificar uma configuração?\nVá em *Configurações > Conexões > Gerenciador de chip* (o nome pode variar conforme o aparelho) e confira se o chip da CedNet está ativado e selecionado para *Chamadas* e para *Dados móveis*.`;
        case 'apn':
            return ios
                ? `Poderia verificar a configuração de internet?\n1. Vá em *Ajustes > Celular* (ou Dados Móveis)\n2. Toque na linha da CedNet, se houver mais de um chip\n3. Toque em *Rede de Dados Celulares*\n4. No campo *APN* de Dados Celulares, digite: *${apn}*\n5. Volte e confira se os Dados Celulares estão ligados\n\nDepois tente navegar novamente, por gentileza.`
                : `Poderia verificar a configuração de internet?\n1. Vá em *Configurações > Conexões* (ou Rede e Internet)\n2. Toque em *Redes móveis > Nomes dos pontos de acesso (APN)*\n3. Selecione a APN existente ou toque em *Adicionar*\n4. No campo *APN*, digite: *${apn}*\n5. Salve, deixe essa APN selecionada e confira se os Dados móveis estão ligados\n\nDepois tente navegar novamente, por gentileza.`;
        case 'rede':
            return ios
                ? `Poderia fazer mais um procedimento?\n1. Vá em *Ajustes > Celular* e toque na linha da CedNet\n2. Toque em *Seleção de Rede* e desative a opção *Automática*\n3. Aguarde a busca e me informe quais redes apareceram na lista`
                : `Poderia fazer mais um procedimento?\n1. Vá em *Configurações > Conexões > Redes móveis*\n2. Toque em *Operadoras de rede* (ou Selecionar rede)\n3. Desative a opção *Selecionar automaticamente*\n4. Aguarde a busca e me informe quais redes apareceram na lista`;
        case 'chamada':
            return `Poderia fazer um teste de ligação?\nPeça para alguém ligar para o seu número e também tente ligar para outro telefone. Me informe o horário de cada tentativa e o que aconteceu (se completou, caiu, foi para a caixa postal ou apareceu alguma mensagem).`;
        default:
            return '';
    }
}

function copiarInstrucao(tipo, botao) {
    const texto = instrucaoCliente(tipo);
    if (!texto) return;
    copiarTextoTemplate(texto, botao);
}

// ── Coleta ───────────────────────────────────────────────────────────────────
function copiarColetaMovel(botao) {
    const via     = valorRadio('via');
    const nome    = valorCampo('nome');
    const contato = valorCampo('contato');

    if (!via)  { mostrarAlerta('Selecione uma VIA de contato!'); return; }
    if (!nome) { mostrarAlerta('Preencha o campo NOME!'); return; }
    if (!contato || contato.replace(/\D/g, '').length < 10) { mostrarAlerta('Preencha o campo CONTATO!'); return; }
    const protocoloOpa = protocoloOpaColeta();
    if (protocoloOpa === null) return;

    const texto = `Cliente entrou em contato via ${via}
Nome: ${nome}
Contato: ${contato}${linhaProtocoloOpa(protocoloOpa)}
Motivo: Telefonia Móvel`;

    copiarERegistrar(texto, botao, 'Coleta - Telefonia Móvel');
}

// ── Montagem dos textos ──────────────────────────────────────────────────────
function linhaChamadas() {
    const falhas = falhasMarcadas();
    const partes = [];
    if (falhas.includes('naoRecebe')) {
        const n = valorCampo('origemNumero'), h = valorCampo('origemHora'), r = valorCampo('origemResultado');
        partes.push(`Recebimento (origem ${n || '-'}, ${h || 'horário não informado'}): ${r || '-'}`);
    }
    if (falhas.includes('naoRealiza')) {
        const n = valorCampo('destinoNumero'), h = valorCampo('destinoHora'), r = valorCampo('destinoResultado');
        const destinos = valorRadio('destinos');
        partes.push(`Realização (destino ${n || '-'}, ${h || 'horário não informado'}): ${r || '-'}${destinos ? ` (${destinos})` : ''}`);
    }
    return partes.join(' | ') || 'Não aplicável';
}

function linhaCobertura() {
    const cob = valorRadio('cobertura') || 'Não consultada';
    const local = valorRadio('coberturaLocal');
    const op = valorRadio('operadora');
    return `${cob}${op && op !== 'Não identificada' ? ` (mapa ${op})` : ''}${local ? `, ${local}` : ''}`;
}

function linhaChip() {
    const partes = [];
    const sel = valorRadio('linhaSelecionada');
    const outro = valorRadio('outroAparelho');
    if (sel) partes.push(`linha selecionada: ${sel.toLowerCase()}`);
    if (outro && outro !== 'Não realizado') partes.push(outro.toLowerCase());
    return partes.length ? ` (${partes.join('; ')})` : '';
}

function linhaApn() {
    const res = valorRadio('apn');
    if (!res) return 'Não conferida';
    if (res === 'Não aplicável') return res;
    return `${textoApn()} - ${res}`;
}

function linhaBuscaRede() {
    const res = valorRadio('buscaRede');
    if (!res) return 'Não realizada';
    const rede = valorRadio('redeSelecionada');
    return rede && res !== 'Não realizado' ? `Rede ${rede} - ${res}` : res;
}

function linhaOutrasLinhas() {
    if (!falhasMarcadas().includes('multiplas')) return 'Não';
    const qtd = valorCampo('qtdLinhas') || '?';
    const regiao = valorCampo('regiaoLinhas');
    return `${qtd} linha(s)${regiao ? ` - ${regiao}` : ''} (possível ocorrência coletiva)`;
}

function descricaoFalhas() {
    return falhasMarcadas().filter(f => f !== 'multiplas').map(f => ROTULOS_FALHA[f].toLowerCase()).join(', ') || 'falha na linha';
}

function montarChamado() {
    const linha = valorCampo('linha');
    const falhas = falhasMarcadas();
    const aparelho = [valorCampo('modelo'), valorRadio('so')].filter(Boolean).join(' - ');
    const caixas = Object.entries(ROTULOS_FALHA)
        .map(([chave, rotulo]) => `[${falhas.includes(chave) ? 'X' : ' '}] ${rotulo}`)
        .join('\n');

    return `Assunto: Falha em linha móvel — ${linha}

Descrição da ocorrência:
Cliente relata ${descricaoFalhas()} desde ${valorCampo('inicio')}, na localidade de ${valorCampo('localidade')}.
Cliente: ${valorCampo('nome')}${valorCampo('contato') ? ` - Contato: ${valorCampo('contato')}` : ''}
Operadora do chip: ${valorRadio('operadora') || 'Não informada'}
Aparelho: ${aparelho || 'Não informado'}

Serviço afetado:
${caixas}

Diagnóstico inicial:
- Cobertura consultada: ${linhaCobertura()}
- Modo avião: ${valorRadio('modoAviao') || 'Não realizado'}
- Reinicialização: ${valorRadio('reinicio') || 'Não realizado'}
- Chip reconhecido pelo aparelho: ${valorRadio('chipReconhecido') || 'Não verificado'}${linhaChip()}
- APN: ${linhaApn()}
- Busca manual de rede: ${linhaBuscaRede()}
- Teste de chamada: ${linhaChamadas()}
- Outras linhas afetadas: ${linhaOutrasLinhas()}
- Mensagens de erro: ${valorCampo('mensagensErro') || 'Nenhuma informada'}
- Evidências: ${valorCampo('evidencias') || 'Nenhuma'}

Conclusão do Nível I:
${valorCampo('conclusao')}

Encaminhamento:
${valorCampo('equipe')} - ${valorCampo('motivoEscalonamento')}`;
}

// Regra do manual: nada de ticket genérico. Retorna a primeira pendência ou ''.
function pendenciaChamado() {
    const falhas = falhasMarcadas();
    if (valorCampo('linha').replace(/\D/g, '').length < 10) return 'Preencha a LINHA AFETADA!';
    if (!valorCampo('nome'))       return 'Preencha o NOME do cliente na Coleta!';
    if (!valorRadio('operadora'))  return 'Selecione a OPERADORA do chip!';
    if (!valorCampo('localidade')) return 'Preencha a LOCALIDADE!';
    if (!valorCampo('inicio'))     return 'Preencha o INÍCIO DA FALHA!';
    if (!falhas.length)            return 'Marque o SERVIÇO AFETADO!';
    if (!valorRadio('cobertura'))  return 'Registre a consulta de COBERTURA!';
    if (!valorRadio('modoAviao'))  return 'Registre o teste de MODO AVIÃO!';
    if (!valorRadio('reinicio'))   return 'Registre o teste de REINICIALIZAÇÃO!';
    if (!valorRadio('chipReconhecido')) return 'Informe se o CHIP é reconhecido!';
    if (falhas.includes('semInternet') && !valorRadio('apn')) return 'Registre a conferência da APN!';
    if (falhas.includes('naoRecebe') && (!valorCampo('origemNumero') || !valorCampo('origemResultado')))
        return 'Preencha o teste de RECEBIMENTO (origem e resultado)!';
    if (falhas.includes('naoRealiza') && (!valorCampo('destinoNumero') || !valorCampo('destinoResultado')))
        return 'Preencha o teste de REALIZAÇÃO (destino e resultado)!';
    if (falhas.includes('multiplas') && !valorCampo('qtdLinhas')) return 'Informe a QUANTIDADE de linhas afetadas!';
    if (!valorCampo('conclusao'))  return 'Preencha a CONCLUSÃO DO NÍVEL I!';
    if (!valorCampo('equipe') || !valorCampo('motivoEscalonamento')) return 'Preencha o ENCAMINHAMENTO (equipe e motivo)!';
    return '';
}

function copiarAssuntoMovel(botao) {
    const linha = valorCampo('linha');
    if (linha.replace(/\D/g, '').length < 10) { mostrarAlerta('Preencha a LINHA AFETADA!'); return; }
    copiarTextoTemplate(`Falha em linha móvel — ${linha}`, botao);
}

function copiarChamadoMovel(botao) {
    const pendencia = pendenciaChamado();
    if (pendencia) { mostrarAlerta(pendencia); return; }
    copiarERegistrar(montarChamado(), botao, `Telefonia Móvel - Ticket TIP - ${valorCampo('linha')}`);
}

function etapaQueResolveu() {
    const etapas = [
        ['modoAviao', 'modo avião', v => v === 'Resolveu'],
        ['reinicio', 'reinicialização do aparelho', v => v === 'Resolveu'],
        ['linhaSelecionada', 'seleção da linha CedNet no aparelho', v => v === 'Corrigida e resolveu'],
        ['apn', `ajuste da APN (${textoApn()})`, v => v === 'Ajustada e resolveu'],
        ['buscaRede', 'seleção manual de rede', v => v === 'Registrou e resolveu']
    ];
    const achou = etapas.find(([nome, , ok]) => ok(valorRadio(nome)));
    return achou ? achou[1] : '';
}

function copiarResolucaoMovel(botao) {
    const linha = valorCampo('linha');
    if (linha.replace(/\D/g, '').length < 10) { mostrarAlerta('Preencha a LINHA AFETADA!'); return; }
    if (!falhasMarcadas().length) { mostrarAlerta('Marque o SERVIÇO AFETADO!'); return; }

    const testes = [
        `Cobertura: ${linhaCobertura()}`,
        `Modo avião: ${valorRadio('modoAviao') || 'Não realizado'}`,
        `Reinicialização: ${valorRadio('reinicio') || 'Não realizado'}`,
        valorRadio('chipReconhecido') ? `Chip reconhecido: ${valorRadio('chipReconhecido')}${linhaChip()}` : '',
        valorRadio('apn') ? `APN: ${linhaApn()}` : '',
        valorRadio('buscaRede') ? `Busca manual de rede: ${linhaBuscaRede()}` : ''
    ].filter(Boolean).map(t => `- ${t}`).join('\n');

    const resolveu = etapaQueResolveu();
    const obs = valorCampo('obsResolucao');

    const texto = `Telefonia Móvel — Linha ${linha}${valorRadio('operadora') ? ` (${valorRadio('operadora')})` : ''}
Falha relatada: ${descricaoFalhas()}${valorCampo('inicio') ? ` desde ${valorCampo('inicio')}` : ''}
Testes realizados:
${testes}
Serviço normalizado${resolveu ? ` após ${resolveu}` : ''}, validado com novo teste junto ao cliente. Atendimento concluído no Nível I.${obs ? `\nObs: ${obs}` : ''}`;

    copiarERegistrar(texto, botao, `Telefonia Móvel - Resolução N1 - ${linha}`);
}

function copiarERegistrar(texto, botao, titulo) {
    navigator.clipboard.writeText(texto)
        .then(() => feedbackBtn(botao))
        .catch(() => mostrarAlerta('Erro ao copiar!'));
    try { salvarHistorico(texto, titulo); } catch (e) {}
}

// ── Limpar ───────────────────────────────────────────────────────────────────
function limparTelefoniaMovel() {
    const container = document.querySelector('.container');
    container.querySelectorAll('input[type="radio"], input[type="checkbox"]').forEach(el => { el.checked = false; });
    container.querySelectorAll('input[type="text"], textarea, select').forEach(el => {
        if (el.id === 'equipe') el.value = 'TIP (Movidesk)';
        else el.value = '';
    });
    container.querySelectorAll('details.guia').forEach(el => { el.open = false; });
    toggleCards('', { sim: 'bloco-resolvido', nao: 'bloco-escalar' });
    if (typeof limparProtocoloOpa === 'function') limparProtocoloOpa();
    atualizarTela();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.addEventListener('DOMContentLoaded', atualizarTela);
