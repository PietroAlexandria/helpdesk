# 🌐 CedNet Helpdesk

> Ferramenta interna de suporte para operadores de ISP — agilize atendimentos e elimine o bloco de notas.

[![Node.js](https://img.shields.io/badge/Node.js-20.19%2B-339933?style=flat-square&logo=nodedotjs)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5.x-000000?style=flat-square&logo=express)](https://expressjs.com/)
[![Deploy](https://img.shields.io/badge/Deploy-Render-46E3B7?style=flat-square&logo=render)](https://helpdesk-izcw.onrender.com)
[![License](https://img.shields.io/badge/License-Propriet%C3%A1rio-red?style=flat-square)](LICENSE)

---

## ✨ O que é isso?

O **CedNet Helpdesk** é um web service interno desenvolvido para operadores de suporte técnico de ISP. Em vez de digitar tudo num bloco de notas, o atendente preenche formulários guiados e o sistema monta automaticamente o registro estruturado — deixando o cliente esperando menos e o atendimento mais preciso.

**Acesse agora:** [https://helpdesk-izcw.onrender.com](https://helpdesk-izcw.onrender.com)

---

## 🗺️ Fluxos de Atendimento

| Módulo | Descrição |
|---|---|
| 📖 **Tutorial** | Guia interativo de uso da ferramenta para novos operadores |
| 🎧 **Coleta de Dados** | Triagem rápida (Via de Contato, Nome e Telefone) com encaminhamento automático para o módulo desejado |
| 🔗 **Guia de Ativações** | Redireciona para o portal de SVAs do Grupo CedNet |
| 📡 **Sem Conexão** | Diagnóstico de Fibra (CX, ONU, PPPoE) e Rádio (BASE, RÁDIO, PPPoE) com agendamento e integração JIRA/Zabbix |
| 🐢 **Conexão Lenta** | Fluxo de atendimento para instabilidade e lentidão, com suporte a Fibra e Rádio |
| 📦 **Mudança de Endereço** | Coleta completa (endereço, CEP auto-fill, telhado, disponibilidade, equipamentos) |
| 🧰 **Serviços** | Mudança de Cômodo, Passagem de Cabo, Verificação de Rede Interna e Configuração de Roteador |
| 🛠️ **Suporte de SVA's** | Acessos (CedNet Play, CedNet Plus), GloboPlay, Setup BOX, CedNet Play, Premiere e Outro SVA |
| 💲 **Financeiro** | Fluxos de pagamento, negociação, desbloqueio e segunda via |
| 📉 **DB Elevado** | Agendamento de visita para clientes com sinal da ONU em -30 dBm ou menos (dB atual consultado pelo login PPPoE: Ultron → VLAN → OLT Datacom, Rx Optical Power; tempo elevado, manutenção anterior, descrição), com pré-visualização da OS; também acessível pela Conexão Lenta (Fibra) quando a consulta PPPoE traz dB de -30 ou menos |
| 📱 **Telefonia Móvel** | Checklist de testes da linha móvel (cobertura, modo avião, chip, APN TIM/Vivo, busca de rede, chamadas) e ticket TIP pronto para o Movidesk |
| ❓ **Dúvidas** | Registro estruturado de dúvidas gerais e informações comerciais/técnicas |
| 🔐 **Nível 2 (Restrito)** | Área autenticada via JWT com ferramentas avançadas (ex.: **Troca de Titularidade** Fibra/Rádio) |

---

## 🛠️ Stack Técnica

```text
backend      Node.js + Express 5 + JWT (Autenticação N2)
frontend     HTML5 + CSS3 + JavaScript Vanilla
fonte        Inter (Google Fonts)
api externa  ViaCEP (autocomplete de endereço)
api interna  IXC Provedor (consulta de contratos via Webservice)
deploy       Render (porta dinâmica via process.env.PORT)
dev tool     Nodemon (hot-reload)
```

---

## 📁 Estrutura do Projeto

```text
helpdesk/
├── server.js                          # Entrada principal — Express, helmet, logins e rotas
├── auth.js                            # JWT (operador/N2), cookie N2, rate limit de login
├── audit.js                           # Log de auditoria (stdout; arquivo opcional), JSON por linha
├── mock-ixc-server.js                 # Servidor mock do IXC para testes locais (porta 4000)
├── eslint.config.js                   # Configuração do ESLint (npm run lint)
├── package.json
├── .env.example                       # Exemplo de variáveis de ambiente
├── docs/                              # Documentação (fora o README)
│   ├── TESTE-PPPOE.md                 # Roteiro de teste da consulta PPPoE no concentrador real
│   └── IMPLANTACAO-WINDOWS.md         # Implantação na rede interna (Windows + Caddy/HTTPS)
├── deploy/
│   └── Caddyfile.exemplo              # Proxy HTTPS que só aceita a rede interna/VPN
├── .gitattributes                     # Padroniza fim de linha em LF
│
├── tests/
│   └── api.test.js                    # Testes de API (npm test) com IXC falso embutido
│
├── ixcModules/
│   ├── ixcClient.js                   # Cliente HTTP (axios, timeout) da API do IXC Provedor
│   ├── ixcService.js                  # Consolida contrato, cliente, PPPoE e fibra
│   ├── ixcRoutes.js                   # Rotas /api/ixc/* (exigem login de operador)
│   └── ixcCache.js                    # Cache em memória (TTL de 3 min, máx. 500 itens)
│
├── views/
│   ├── index.html                     # Menu principal (N1)
│   ├── atendimento.html               # Coleta inicial de dados do atendimento
│   ├── tutorial.html                  # Tutorial de uso do sistema
│   ├── login-n2.html                  # Tela de login restrito do Nível 2
│   ├── nivel2.html                    # Painel principal do Nível 2
│   └── options-html/
│       ├── sem-conexao.html           # Módulo sem conexão
│       ├── conexao-lenta.html         # Módulo conexão lenta
│       ├── mudanca-endereco.html      # Módulo mudança de endereço
│       ├── servicos.html              # Módulo serviços (cômodo/cabo/rede/roteador)
│       ├── sva.html                   # Módulo SVA
│       ├── pagamento.html             # Módulo financeiro
│       ├── duvidas.html               # Módulo dúvidas
│       └── n2/
│           ├── troca-titularidade.html # Módulo N2: Troca de Titularidade (Fibra e Rádio)
│           └── suporte-hospedagem.html # Módulo N2: Anotação de Suporte Hospedagem
│
└── public/
    ├── css/
    │   ├── style.css                  # Estilos globais e do menu principal
    │   ├── atendimento.css            # Estilos da tela de coleta inicial
    │   ├── sem-conexao.css            # Estilos base de formulários e módulo sem conexão
    │   ├── conexao-lenta.css          # Estilos do módulo conexão lenta
    │   ├── mudanca-endereco.css       # Estilos do módulo mudança de endereço
    │   ├── servicos.css               # Estilos do módulo serviços
    │   ├── sva.css                    # Estilos do módulo SVA
    │   ├── pagamento.css              # Estilos do módulo financeiro
    │   ├── duvidas.css                # Estilos do módulo dúvidas
    │   ├── tutorial.css               # Estilos do tutorial
    │   ├── login-n2.css               # Estilos do login Nível 2
    │   ├── nivel2.css                 # Estilos do menu Nível 2
    │   └── sharedCss/
    │       ├── darkMode.css           # Tema escuro compartilhado
    │       ├── historicoCard.css      # Painel lateral (Histórico, Notepad e Templates)
    │       └── btnCopyAx.css          # Botões auxiliares de cópia rápida
    ├── images/
    │   └── LogoCedNet.ico
    └── js/
        ├── sharedFunctions/           # Funções reutilizadas entre módulos
        │   ├── functionCep.js         # Máscara de CEP + auto-fill via ViaCEP
        │   ├── functionContact.js     # Máscara de telefone (fixo e celular)
        │   ├── functionToggleCards.js # Exibição/ocultação de cards por mapa de valores
        │   ├── functionMostrarAlerta.js # Toast notifications (erro e sucesso)
        │   ├── functionAddContact.js  # Adição dinâmica de múltiplos contatos
        │   ├── functionCopyName.js    # Sincronização de nome entre campos (linkName)
        │   ├── functionCardHistory.js # Histórico, Notepad e Templates no localStorage
        │   ├── functionButtonsCopy.js # Textos prontos de cópia rápida e templates
        │   ├── functionDarkMode.js    # Alternância e persistência de Dark Mode
        │   └── functionPreencherColeta.js # Preenchimento automático vindo de /atendimento
        ├── options-js/                # Lógica específica de cada módulo N1
        └── n2/
            ├── troca-titularidade.js  # Lógica de Troca de Titularidade (N2)
            └── suporte-hospedagem.js  # Lógica de Suporte Hospedagem (N2)
```

---

## 🚀 Rodando Localmente

**Pré-requisitos:** Node.js 20.19+ (veja `.nvmrc`; a CI testa Node 22 e 24)

### Instalação

1. Clone o repositório
```bash
git clone https://github.com/PietroAlexandria/ai-on.git
cd ai-on
```

2. Instale as dependências
```bash
npm install
```

3. Configure as variáveis de ambiente
```bash
cp .env.example .env
```
Edite o `.env` com os valores corretos.

4. Inicie em modo desenvolvimento (com hot-reload)
```bash
npm run dev
```
ou em modo produção:
```bash
npm start
```

A aplicação sobe em [http://localhost:3000](http://localhost:3000).

### Scripts

| Comando | O que faz |
|---|---|
| `npm start` | Sobe o servidor |
| `npm run dev` | Sobe com hot-reload (nodemon) |
| `npm test` | Roda a suíte de testes de API |
| `npm run lint` | Roda o ESLint |

A CI (`.github/workflows/ci.yml`) roda `npm run lint` e `npm test` em todo PR e push na `main`.

> **Privacidade (LGPD):** o histórico de atendimentos e o bloco de notas ficam no `localStorage` do
> navegador e são apagados automaticamente após 24h.

Para testar a integração IXC localmente, rode `node mock-ixc-server.js` em outro terminal
e use `IXC_HOST=http://localhost:4000`.

> **Atenção:** a busca por ID de contrato (campo "ID Contrato", script `ixcAutoFill.js` e aba
> "Contratos" da sidebar) está **comentada** nas telas enquanto a API do IXC está em mock.
> O backend `/api/ixc/*` continua pronto; para reativar, descomente os blocos marcados com
> "ID do contrato / integração IXC desativado".

---

## 🔌 Rotas da Aplicação

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/` | Menu principal |
| `GET` | `/atendimento` | Coleta rápida de dados iniciais |
| `GET` | `/tutorial` | Guia de uso da ferramenta |
| `GET` | `/sem-conexao` | Módulo sem conexão |
| `GET` | `/conexao-lenta` | Módulo conexão lenta |
| `GET` | `/mudanca-endereco` | Módulo mudança de endereço |
| `GET` | `/servicos` | Módulo serviços (cômodo, cabo, verificação de rede, roteador) |
| `GET` | `/sva` | Módulo suporte de SVA's |
| `GET` | `/pagamento` | Módulo financeiro |
| `GET` | `/duvidas` | Módulo dúvidas |
| `GET` | `/consulta-pppoe` | Tela só de consulta da sessão PPPoE no concentrador (pede a `SENHA_PPPOE`) |
| `GET` | `/status` | Status dos serviços (Meta, YouTube, Google, Microsoft...) — "DownDetector" interno |
| `GET` | `/login-n2` | Página de login do Nível 2 |
| `GET` | `/nivel2` | Menu exclusivo do Nível 2 (exige cookie de sessão N2) |
| `GET` | `/troca-titularidade` | Módulo N2: Troca de Titularidade (exige cookie de sessão N2) |
| `GET` | `/suporte-hospedagem` | Módulo N2: Anotação de Suporte Hospedagem (exige cookie de sessão N2) |
| `GET` | `/health` | Healthcheck (`{ status: "ok", uptime }`) |
| `POST` | `/api/auth/n2` | Autentica senha do N2, emite JWT e define cookie `HttpOnly` |
| `POST` | `/api/auth/n2/verify` | Verifica validade do token JWT do Nível 2 |
| `POST` | `/api/auth/n2/logout` | Encerra sessão do Nível 2 limpando cookie `HttpOnly` |
| `POST` | `/api/auth/operador` | Autentica senha de operador (N1/N2) e emite JWT (`x-op-token`) |
| `GET` | `/api/ixc/contrato/:id` | Consulta contrato no IXC (cliente, PPPoE, fibra). Exige operador ou N2 |
| `POST` | `/api/ixc/desconectar/:idLogin` | Derruba a sessão PPPoE (body: `idContrato`). Exige operador ou N2; auditado |
| `GET` | `/api/pppoe/:login` | Sessão PPPoE ao vivo no concentrador Huawei via SSH (IP, MAC, plano/QoS, tempo online, consumo). Exige token da consulta PPPoE (`x-pppoe-token`, via `POST /api/auth/pppoe` com `SENHA_PPPOE`) ou N2; 10/min por IP, o mesmo login 1x a cada 15s e no máximo 2 sessões SSH simultâneas; auditado com id de sessão. O token PPPoE tem escopo próprio e não abre nenhuma outra rota. Nas telas Sem Conexão e Conexão Lenta há o bloco "Consulta PPPoE". Teste no equipamento real: [docs/TESTE-PPPOE.md](docs/TESTE-PPPOE.md) |
| `GET` | `/api/status` | Estado atual dos serviços monitorados (sondas HTTP + páginas de status oficiais, atualizado a cada 60s). Exige operador ou N2 |

---

## ⚙️ Variáveis de Ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3000` | Porta do servidor (configurada automaticamente no Render) |
| `IXC_HOST` | — | URL base do servidor IXC (ex: `https://ixc.suaempresa.com.br`) |
| `IXC_USER_ID` | — | ID do usuário para autenticação na API do IXC |
| `IXC_TOKEN` | — | Token de acesso à API do IXC |
| `IXC_TIMEOUT_MS` | `15000` | Tempo máximo de espera por resposta do IXC |
| `PPPOE_SSH_HOST` | — | Concentrador (BRAS Huawei) consultado por `/api/pppoe/:login` |
| `PPPOE_SSH_PORT` | `22` | Porta SSH do concentrador |
| `PPPOE_SSH_USER` / `PPPOE_SSH_PASS` | — | Usuário SSH **somente leitura** do concentrador |
| `PPPOE_SSH_HOST_FINGERPRINT` | — | Opcional: fixa a chave do host (`SHA256:...` do `ssh-keygen -lf`) |
| `PPPOE_SSH_TIMEOUT_MS` | `15000` | Tempo máximo de uma consulta PPPoE |
| `SENHA_PPPOE` | — | Senha que libera a consulta PPPoE nas telas (separada da de operador; N2 também acessa). Use 12+ caracteres; trocar a senha invalida todos os acessos já liberados |
| `PPPOE_TOKEN_EXPIRES_IN` | `8h` | Validade do acesso liberado pela `SENHA_PPPOE` |
| `PPPOE_MAX_SIMULTANEAS` | `2` | Máximo de sessões SSH simultâneas no concentrador (excedente recebe 503) |
| `SENHA_N2` | — | Senha de acesso aos módulos restritos do Nível 2 |
| `SENHA_OPERADOR` | — | Senha de operador (N1/N2) para usar as rotas `/api/ixc/*` |
| `JWT_SECRET` | — | **Obrigatório.** Segredo dos tokens JWT (o servidor não sobe sem ele) |
| `JWT_EXPIRES_IN` | `12h` | Tempo de expiração dos tokens JWT |
| `AUDIT_LOG_FILE` | — | Se definido, grava também a auditoria neste arquivo. Por padrão só sai no stdout (o disco do Render é efêmero) |
| `AUDIT_STDOUT` | `1` | `0` desliga a auditoria no stdout |
| `STATUS_MONITOR` | `1` | `0` desliga a coleta em segundo plano do status dos serviços (lista em `statusModules/statusConfig.js`) |

| `HOST` | todas as interfaces | Endereço em que o servidor escuta. Na rede interna use `127.0.0.1` (só o proxy HTTPS local chega nele) |
| `TRUST_PROXY` | `1` | Proxy confiável para obter o IP real do cliente (rate limit). `1` no Render; `loopback` com Caddy/IIS na mesma máquina; `0` sem proxy |

> **Rede interna (Windows + HTTPS):** passo a passo em [docs/IMPLANTACAO-WINDOWS.md](docs/IMPLANTACAO-WINDOWS.md) —
> necessário para a consulta PPPoE, já que o SSH do concentrador só responde de dentro da rede.

---

## 👤 Autor

Desenvolvido por **Pietro de Alexandria Picoli**

[![GitHub](https://img.shields.io/badge/GitHub-PietroAlexandria-181717?style=flat-square&logo=github)](https://github.com/PietroAlexandria)
