const visor = document.getElementById("visor");
const botoes = document.querySelector(".botoes");
const listaHist = document.getElementById("lista-hist");

const btnMarcarTodos = document.getElementById("btn-marcar-todos");
const btnApagarMarcados = document.getElementById("btn-apagar-marcados");
const btnApagarTudo = document.getElementById("btn-apagar-tudo");

const CHAVE_HIST = "calc2_historico_v2";
const CHAVE_VISOR = "calc2_visor_v1";

function carregarHistorico() {
  try {
    const raw = localStorage.getItem(CHAVE_HIST);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function salvarHistorico() {
  try {
    localStorage.setItem(CHAVE_HIST, JSON.stringify(historico));
  } catch {
    // Ignora bloqueio de armazenamento
  }
}

function carregarVisor() {
  try {
    return localStorage.getItem(CHAVE_VISOR) || "";
  } catch {
    return "";
  }
}

function salvarVisor() {
  try {
    localStorage.setItem(CHAVE_VISOR, expressao);
  } catch {
    // Ignora bloqueio de armazenamento
  }
}

let historico = carregarHistorico();
let expressao = carregarVisor();
let selecionados = new Set();

function atualizar() {
  if (visor) visor.value = expressao || "0";
  salvarVisor();
}

function setGavetaAberta(aberto) {
  const gaveta = document.getElementById("gaveta-hist");
  const backdrop = document.getElementById("backdrop-hist");
  if (!gaveta || !backdrop) return;

  gaveta.classList.toggle("fechada", !aberto);
  gaveta.setAttribute("aria-hidden", String(!aberto));
  backdrop.classList.toggle("oculto", !aberto);
  backdrop.setAttribute("aria-hidden", String(!aberto));

  if (aberto) renderHistorico();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHistorico() {
  if (!listaHist) return;
  if (!historico.length) {
    listaHist.innerHTML = '<div class="hist-vazio">Nenhum cálculo no histórico</div>';
    return;
  }

  listaHist.innerHTML = historico
    .map((item) => {
      const checked = selecionados.has(item.id) ? "checked" : "";
      return `
        <div class="hist-card" data-id="${item.id}">
          <input type="checkbox" class="hist-check" aria-label="Selecionar cálculo" ${checked} />
          <div class="hist-corpo">
            <span class="hist-expr">${escapeHtml(item.expr)}</span>
            <span class="hist-res">= ${escapeHtml(item.res)}</span>
          </div>
          <div class="hist-btns">
            <button type="button" class="hist-retornar" data-acao="retornar">Usar</button>
            <button type="button" class="hist-del" data-acao="excluir">Apagar</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function registrarConta(expr, res) {
  const item = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    expr,
    res
  };
  historico.unshift(item);
  historico = historico.slice(0, 50);
  salvarHistorico();
}

function avaliar(expr) {
  const limpa = expr.replace(/\s+/g, "").replace(/,/g, ".");
  if (!limpa) return "";
  if (!/^[0-9+\-*/().]+$/.test(limpa)) throw new Error("Inválido");

  const tokens = limpa.match(/\d+(?:\.\d+)?|[()+\-*/]/g);
  if (!tokens) throw new Error("Tokens");

  let i = 0;

  function parseExpr() {
    let valor = parseTermo();
    while (i < tokens.length && (tokens[i] === "+" || tokens[i] === "-")) {
      const op = tokens[i++];
      const prox = parseTermo();
      valor = op === "+" ? valor + prox : valor - prox;
    }
    return valor;
  }

  function parseTermo() {
    let valor = parseFator();
    while (i < tokens.length && (tokens[i] === "*" || tokens[i] === "/")) {
      const op = tokens[i++];
      const prox = parseFator();
      if (op === "/" && prox === 0) throw new Error("Divisão por zero");
      valor = op === "*" ? valor * prox : valor / prox;
    }
    return valor;
  }

  function parseFator() {
    const t = tokens[i++];
    if (t === "-") return -parseFator();
    if (t === "+") return parseFator();
    if (t === "(") {
      const v = parseExpr();
      if (tokens[i++] !== ")") throw new Error("Parêntese");
      return v;
    }
    const n = Number(t);
    if (Number.isNaN(n)) throw new Error("Número");
    return n;
  }

  const resultado = parseExpr();
  if (i !== tokens.length || !Number.isFinite(resultado)) throw new Error("Erro");
  return String(resultado);
}

function executarCalculo() {
  try {
    const contaAtual = expressao;
    const res = avaliar(contaAtual);
    if (!res) return;
    registrarConta(contaAtual, res);
    expressao = res;
    atualizar();
  } catch {
    if (visor) visor.value = "Erro";
    expressao = "";
    salvarVisor();
  }
}

document.addEventListener("click", (e) => {
  if (e.target.closest("#btn-menu")) {
    e.preventDefault();
    const estaFechada = document.getElementById("gaveta-hist")?.classList.contains("fechada");
    setGavetaAberta(Boolean(estaFechada));
    return;
  }

  if (e.target.closest("#btn-fechar-hist") || e.target.id === "backdrop-hist") {
    e.preventDefault();
    setGavetaAberta(false);
  }
});

btnMarcarTodos?.addEventListener("click", () => {
  if (!historico.length) return;
  const todosMarcados = historico.every((item) => selecionados.has(item.id));
  if (todosMarcados) {
    selecionados.clear();
  } else {
    selecionados = new Set(historico.map((item) => item.id));
  }
  renderHistorico();
});

btnApagarMarcados?.addEventListener("click", () => {
  if (!selecionados.size) return;
  historico = historico.filter((item) => !selecionados.has(item.id));
  selecionados.clear();
  salvarHistorico();
  renderHistorico();
});

btnApagarTudo?.addEventListener("click", () => {
  historico = [];
  selecionados.clear();
  salvarHistorico();
  renderHistorico();
});

listaHist?.addEventListener("change", (e) => {
  const check = e.target.closest(".hist-check");
  const card = e.target.closest(".hist-card");
  if (!check || !card) return;
  const id = card.dataset.id;
  if (check.checked) selecionados.add(id);
  else selecionados.delete(id);
});

listaHist?.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-acao]");
  const card = e.target.closest(".hist-card");
  if (!btn || !card) return;

  const id = card.dataset.id;
  const item = historico.find((h) => h.id === id);
  if (!item) return;

  if (btn.dataset.acao === "retornar") {
    expressao = item.expr;
    atualizar();
    setGavetaAberta(false);
  } else if (btn.dataset.acao === "excluir") {
    historico = historico.filter((h) => h.id !== id);
    selecionados.delete(id);
    salvarHistorico();
    renderHistorico();
  }
});

if (botoes) {
  botoes.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const acao = btn.dataset.acao;
    if (acao === "limpar") {
      expressao = "";
    } else if (acao === "apagar") {
      expressao = expressao.slice(0, -1);
    } else if (acao === "calcular") {
      executarCalculo();
      return;
    } else {
      expressao += btn.dataset.val || "";
    }
    atualizar();
  });
}

document.addEventListener("keydown", (e) => {
  const gaveta = document.getElementById("gaveta-hist");
  if (e.key === "Escape" && gaveta && !gaveta.classList.contains("fechada")) {
    setGavetaAberta(false);
    return;
  }
  if ((e.key >= "0" && e.key <= "9") || ["+", "-", "*", "/", "(", ")", "."].includes(e.key)) {
    expressao += e.key;
    atualizar();
  } else if (e.key === "Backspace") {
    expressao = expressao.slice(0, -1);
    atualizar();
  } else if (e.key === "Escape") {
    expressao = "";
    atualizar();
  } else if (e.key === "Enter" || e.key === "=") {
    e.preventDefault();
    executarCalculo();
  }
});

renderHistorico();
atualizar();
