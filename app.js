/* ============================================================
   P.I.A.P — Assistente Virtual
   ============================================================ */

const $ = (sel) => document.querySelector(sel);

/* ---------- Elementos ---------- */
const botaoRobo         = $('.robo');
const campoPergunta     = $('.pergunta');
const botaoEnviar       = $('.enviar');
const chatLog           = $('.chat-log');

const botaoBiblioteca   = $('.biblioteca');
const botaoInicio       = $('.inicio');
const botaoMais         = $('.mais');
const areaExtra         = $('.Area-extra');

const modalBiblioteca   = $('.retangulo-cinza');
const backdropBib       = $('#backdrop-biblioteca');
const botaoFecharBib    = $('.fechar-modal');
const inputNovaPergunta = $('.nova-pergunta');
const inputNovaResposta = $('.nova-resposta');
const botaoSalvar       = $('.salvar-conhecimento');

const botaoDados        = $('.project');
const modalDados        = $('.tela-dados');
const backdropDados     = $('#backdrop-dados');
const listaDados        = $('.lista-dados');
const botaoApagar       = $('.apagar-tudo');
const botaoFecharDados  = $('.fechar-dados');

/* ---------- Respostas padrão ---------- */
const RESPOSTAS_PADRAO = {
  "quem e voce":  "Sou o P.I.A.P, seu assistente virtual neste projeto.",
  "obrigado":     "De nada! Estou aqui sempre que precisar. 😊",
  "obrigada":     "De nada! Estou aqui sempre que precisar. 😊",
  "tchau":        "Até logo! Foi um prazer conversar com você. 👋",
  "ajuda":        "Claro! Posso responder sobre HTML, CSS, JavaScript, projetos e biblioteca. Pergunte algo!",
  "horas":        "Não tenho relógio interno, mas posso te ajudar com outras coisas!",
  "nome":         "Meu nome é P.I.A.P — Programa Inteligente de Assistência Pessoal.",
  "biblioteca":   "A Biblioteca fica no menu lateral. Clique em 'Biblioteca' para acessar.",
  "projeto":      "Você pode acessar seus dados no menu lateral, em 'Dados'.",
  "inicio":       "Para voltar ao início, clique em 'Início' no menu lateral.",
  "oi":           "Olá! Eu sou o P.I.A.P. Como posso ajudar?",
  "ola":          "Olá! Em que posso ser útil hoje?",
  "javascript":   "JavaScript é a linguagem de programação que dá vida às páginas.",
  "html":         "HTML é a linguagem de marcação que estrutura o conteúdo das páginas web.",
  "css":          "CSS é a linguagem de estilos que define a aparência das páginas web."
};

/* ---------- Estado ---------- */
const STORAGE_KEY = 'respostas_customizadas';
let respostasCustom = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
let respostas = { ...RESPOSTAS_PADRAO, ...respostasCustom };

let audioContext = null;

/* ---------- Utilitários ---------- */
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function normalizar(texto) {
  return String(texto)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/* ---------- Som de teclado ---------- */

/**
 * Gera um único "clique" de tecla usando ruído branco filtrado.
 * Tom, volume e duração variam levemente para soar orgânico.
 */
function tocarClique(ctx, quando, volume = 0.15) {
  const duracao  = 0.03 + Math.random() * 0.025; // 30–55ms
  const amostras = Math.floor(ctx.sampleRate * duracao);

  // Buffer de ruído branco com decay
  const buffer = ctx.createBuffer(1, amostras, ctx.sampleRate);
  const dados  = buffer.getChannelData(0);
  for (let i = 0; i < amostras; i++) {
    dados[i] = (Math.random() * 2 - 1) * (1 - i / amostras);
  }

  const fonte = ctx.createBufferSource();
  fonte.buffer = buffer;

  // Filtro band-pass: dá o "clack" característico da tecla
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = 1800 + Math.random() * 1200; // 1800–3000 Hz
  filtro.Q.value = 1.2;

  // Envelope de volume (ataque rápido + decay)
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, quando);
  gain.gain.linearRampToValueAtTime(volume, quando + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.001, quando + duracao);

  fonte.connect(filtro);
  filtro.connect(gain);
  gain.connect(ctx.destination);

  fonte.start(quando);
  fonte.stop(quando + duracao);
}

/**
 * Toca uma sequência de cliques de teclado, como se alguém
 * estivesse digitando. Retorna a duração total em ms.
 */
function tocarTeclado() {
  try {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioContext.state === 'suspended') audioContext.resume();

    const ctx    = audioContext;
    const inicio = ctx.currentTime;

    // Quantidade de teclas: 8 a 14 cliques
    const totalCliques = 8 + Math.floor(Math.random() * 7);

    let t = inicio;
    for (let i = 0; i < totalCliques; i++) {
      const vol = 0.08 + Math.random() * 0.1; // volume varia por tecla
      tocarClique(ctx, t, vol);
      // Intervalo irregular entre teclas: 70–160ms
      t += 0.07 + Math.random() * 0.09;
    }

    return (t - inicio) * 1000 + 100; // duração total em ms
  } catch (e) {
    return 1200; // fallback se Web Audio não funcionar
  }
}

/**
 * Faz o robô "falar" (na verdade, digitar):
 * anima o ícone enquanto toca os cliques de teclado.
 */
function fazerRoboFalar() {
  botaoRobo.classList.add('falando');

  const duracao = tocarTeclado();

  setTimeout(() => {
    botaoRobo.classList.remove('falando');
  }, duracao);
}

/* ---------- Motor de respostas ---------- */
function obterResposta(texto) {
  const pergunta = normalizar(texto);
  const chaves = Object.keys(respostas).sort((a, b) => b.length - a.length);

  for (const chave of chaves) {
    if (pergunta.includes(normalizar(chave))) {
      return respostas[chave];
    }
  }
  return "Desculpe, ainda não sei responder isso. Vá em 'Biblioteca' e me ensine! 📚";
}

/* ---------- Chat ---------- */
function adicionarMensagem(texto, tipo = 'bot') {
  const empty = chatLog.querySelector('.empty-state');
  if (empty) empty.remove();

  const msg = document.createElement('div');
  msg.className = `msg ${tipo}`;
  msg.textContent = texto;
  chatLog.appendChild(msg);
  chatLog.scrollTop = chatLog.scrollHeight;
  return msg;
}

function mostrarEmptyState() {
  chatLog.innerHTML = `
    <div class="empty-state">
      <p>👋 Olá! Eu sou o <strong>P.I.A.P</strong>.</p>
      <p>Digite uma pergunta abaixo para começar.</p>
    </div>`;
}

function enviarPergunta() {
  const texto = campoPergunta.value.trim();
  if (!texto) return;

  adicionarMensagem(texto, 'user');
  campoPergunta.value = '';
  campoPergunta.focus();

  fazerRoboFalar();

  const typing = adicionarMensagem('P.I.A.P está digitando...', 'bot typing');

  const resposta = obterResposta(texto);

  setTimeout(() => {
    typing.remove();
    adicionarMensagem(resposta, 'bot');
  }, 550);
}

/* ---------- Biblioteca ---------- */
function abrirBiblioteca() {
  modalBiblioteca.classList.remove('escondido');
  backdropBib.classList.remove('escondido');
  setTimeout(() => inputNovaPergunta.focus(), 50);
}

function fecharBiblioteca() {
  modalBiblioteca.classList.add('escondido');
  backdropBib.classList.add('escondido');
}

/* ---------- Dados ---------- */
function renderizarDados() {
  listaDados.innerHTML = '';

  const dados = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  const chaves = Object.keys(dados);

  if (chaves.length === 0) {
    listaDados.innerHTML =
      `<div class="lista-vazia">📭 Nenhum dado salvo ainda.<br>Use a Biblioteca para ensinar algo novo.</div>`;
    return;
  }

  chaves.forEach((chave) => {
    const item = document.createElement('div');
    item.className = 'item-dado';
    item.innerHTML = `
      <div class="conteudo">
        <strong>${escapeHtml(chave)}</strong>
        ${escapeHtml(dados[chave])}
      </div>
      <button class="del" type="button" aria-label="Excluir ${escapeHtml(chave)}">🗑️</button>
    `;

    item.querySelector('.del').addEventListener('click', () => {
      if (!confirm(`Excluir "${chave}"?`)) return;
      delete respostasCustom[chave];
      delete respostas[chave];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(respostasCustom));
      renderizarDados();
    });

    listaDados.appendChild(item);
  });
}

function abrirDados() {
  renderizarDados();
  modalDados.classList.remove('escondido');
  backdropDados.classList.remove('escondido');
}

function fecharDados() {
  modalDados.classList.add('escondido');
  backdropDados.classList.add('escondido');
}

/* ---------- Eventos ---------- */
botaoRobo.addEventListener('click', fazerRoboFalar);

botaoEnviar.addEventListener('click', enviarPergunta);

campoPergunta.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    enviarPergunta();
  }
});

botaoBiblioteca.addEventListener('click', abrirBiblioteca);
botaoFecharBib.addEventListener('click', fecharBiblioteca);
backdropBib.addEventListener('click', fecharBiblioteca);

botaoMais.addEventListener('click', () => areaExtra.classList.toggle('escondido'));

botaoInicio.addEventListener('click', () => {
  if (confirm('Voltar ao início? A conversa será limpa.')) {
    chatLog.innerHTML = '';
    mostrarEmptyState();
  }
});

botaoDados.addEventListener('click', abrirDados);
botaoFecharDados.addEventListener('click', fecharDados);
backdropDados.addEventListener('click', fecharDados);

botaoApagar.addEventListener('click', () => {
  if (!confirm('Tem certeza que deseja apagar TODOS os dados salvos?')) return;
  localStorage.removeItem(STORAGE_KEY);
  respostasCustom = {};
  respostas = { ...RESPOSTAS_PADRAO };
  renderizarDados();
  alert('Todos os dados foram apagados.');
});

botaoSalvar.addEventListener('click', () => {
  const chave    = normalizar(inputNovaPergunta.value);
  const resposta = inputNovaResposta.value.trim();

  if (!chave || !resposta) {
    alert('Por favor, preencha a palavra-chave e a resposta!');
    return;
  }

  respostas[chave] = resposta;
  respostasCustom[chave] = resposta;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(respostasCustom));

  inputNovaPergunta.value = '';
  inputNovaResposta.value = '';

  fecharBiblioteca();
  adicionarMensagem(`✅ Aprendi algo novo sobre "${chave}"!`, 'bot');
});

/* ---------- Fechar modais com ESC ---------- */
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;

  if (!modalBiblioteca.classList.contains('escondido')) fecharBiblioteca();
  if (!modalDados.classList.contains('escondido'))      fecharDados();
  if (!areaExtra.classList.contains('escondido'))       areaExtra.classList.add('escondido');
});

/* ---------- Inicialização ---------- */
mostrarEmptyState();