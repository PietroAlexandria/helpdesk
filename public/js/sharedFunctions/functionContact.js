function mascaraContato(el) {
    let valor = el.value.replace(/\D/g, ''); 

    //Remove o +55 caso estiver quando colado
    if (valor.length === 12) valor = valor.slice(-10); //Telefone Fixo 
    if (valor.length === 13) valor = valor.slice(-11); //Telefone Celular

    if (valor.length <= 10) {
        valor = valor
        .replace(/^(\d{2})(\d)/g, '($1) $2') //Remove tudo que não for número antes de formatar, começando sempre do início (^) e terminando no final (d$)
        .replace(/(\d{4})(\d)/, '$1-$2');
    } 
    else {
        valor = valor
        .replace(/^(\d{2})(\d)/g, '($1) $2')
        .replace(/(\d{5})(\d)/, '$1-$2');
    }

    el.value = valor; //Valor recebe texto atual dentro do input 
}

//Ao colar, o maxlength do campo corta o texto ANTES do oninput rodar:
//"+55 14 99600-0812" (17 caracteres) virava "+55 14 99600-08" e o DDI não era reconhecido.
//Por isso o número completo é lido direto da área de transferência, só com os dígitos.
//O listener fica no document para valer também nos contatos adicionados dinamicamente.
document.addEventListener('paste', (e) => {
    const el = e.target;
    if (!el.matches?.('input[oninput*="mascaraContato"]')) return;

    const digitos = (e.clipboardData?.getData('text') || '').replace(/\D/g, '');
    if (digitos.length < 10 || digitos.length > 13) return; //Não é um número completo: cola normal

    e.preventDefault();
    el.value = digitos;
    el.dispatchEvent(new Event('input', { bubbles: true })); //Dispara a máscara
});
