const visor = document.getElementById("visor");
let expressao = "";

function atualizar() {
  visor.value = expressao || "0";
}

function avaliar(expr) {
  const limpa = expr.replace(/\s+/g, "");
  if (!/^[0-9+\-*/().]+$/.test(limpa)) throw new Error("Inválido");
  const tokens = limpa.match(/\d+(?:\.\d+)?|[()+\-*/]/g);
  if (!tokens) return "";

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

document.querySelector(".botoes").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const acao = btn.dataset.acao;
  if (acao === "limpar") {
    expressao = "";
  } else if (acao === "apagar") {
    expressao = expressao.slice(0, -1);
  } else if (acao === "calcular") {
    try {
      expressao = avaliar(expressao);
    } catch {
      visor.value = "Erro";
      expressao = "";
      return;
    }
  } else {
    expressao += btn.dataset.val;
  }
  atualizar();
});

