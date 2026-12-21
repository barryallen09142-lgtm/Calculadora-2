const visor = document.getElementById("visor");
const botoes = document.querySelector(".botoes");
const historicoEl = document.getElementById("historico");
const btnHistorico = document.getElementById("btn-historico");
const btnLimparHist = document.getElementById("btn-limpar-hist");

const CHAVE_HIST = "calc2_historico_v1";
let expressao = "";
let historico = JSON.parse(localStorage.getItem(CHAVE_HIST) || "[]");

function atualizar() {
  if (visor) visor.value = expressao || "0";
}

function salvarHistorico() {
  localStorage.setItem(CHAVE_HIST, JSON.stringify(historico));
}

function renderHistorico() {
  if (!historicoEl) return;
  if (!historico.length) {
    historicoEl.innerHTML = '<div class="hist-vazio">Nenhuma conta salva</div>';
    return;
  }

  historicoEl.innerHTML = historico
    .map(
      (item, idx) =>
        `<button type="button" class="hist-item" data-idx="${idx}">${item.expr} = ${item.res}</button>`
    )
    .join("");
}

function registrarConta(expr, res) {
  historico.unshift({ expr, res });
  historico = historico.slice(0, 20);
  salvarHistorico();
  renderHistorico();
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
  }
}

if (btnHistorico && historicoEl) {
  btnHistorico.addEventListener("click", () => {
    historicoEl.classList.toggle("oculto");
    renderHistorico();
  });
}

if (btnLimparHist) {
  btnLimparHist.addEventListener("click", () => {
    historico = [];
    salvarHistorico();
    renderHistorico();
  });
}

if (historicoEl) {
  historicoEl.addEventListener("click", (e) => {
    const itemBtn = e.target.closest(".hist-item");
    if (!itemBtn) return;
    const entry = historico[Number(itemBtn.dataset.idx)];
    if (!entry) return;
    expressao = entry.res;
    atualizar();
  });
}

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
