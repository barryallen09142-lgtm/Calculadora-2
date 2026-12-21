const visor = document.getElementById("visor");
const previa = document.getElementById("expressao-previa");
const historicoEl = document.getElementById("historico");
const btnHistorico = document.getElementById("btn-historico");
const botoes = document.querySelector(".botoes");

let expressao = "";
let historico = JSON.parse(localStorage.getItem("calc_historico") || "[]");

function atualizar() {
  if (visor) visor.value = expressao || "0";
}

function renderHistorico() {
  if (!historicoEl) return;
  historicoEl.innerHTML = historico.length
    ? historico.map((item) => `<div>${item}</div>`).join("")
    : "<div>Sem contas recentes</div>";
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

if (btnHistorico && historicoEl) {
  btnHistorico.addEventListener("click", () => {
    historicoEl.classList.toggle("oculto");
    renderHistorico();
  });
}

if (botoes) {
  botoes.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const acao = btn.dataset.acao;
    if (acao === "limpar") {
      expressao = "";
      if (previa) previa.textContent = "";
    } else if (acao === "apagar") {
      expressao = expressao.slice(0, -1);
    } else if (acao === "calcular") {
      try {
        const resultado = avaliar(expressao);
        if (!resultado) return;
        historico.unshift(`${expressao} = ${resultado}`);
        historico = historico.slice(0, 10);
        localStorage.setItem("calc_historico", JSON.stringify(historico));
        if (previa) previa.textContent = expressao;
        expressao = resultado;
      } catch {
        if (visor) visor.value = "Erro";
        expressao = "";
        return;
      }
    } else {
      expressao += btn.dataset.val || "";
    }
    atualizar();
  });
}

atualizar();
