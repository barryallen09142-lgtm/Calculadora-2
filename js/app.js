const CHAVE_HIST_LOCAL = "calc2_historico_cache_v1";

const visor = document.getElementById("visor");
const previaResultado = document.getElementById("previa-resultado");
const listaHist = document.getElementById("lista-hist");
const gavetaHist = document.getElementById("gaveta-hist");
const backdropHist = document.getElementById("backdrop-hist");

const btnMenu = document.getElementById("btn-menu");
const btnFecharHist = document.getElementById("btn-fechar-hist");
const btnMarcarTodos = document.getElementById("btn-marcar-todos");
const btnApagarMarcados = document.getElementById("btn-apagar-marcados");
const btnApagarTudo = document.getElementById("btn-apagar-tudo");
const btnSair = document.getElementById("btn-sair");

let expressao = "";
let historico = [];
let selecionados = new Set();

function abrirGaveta() {
  gavetaHist?.classList.remove("fechada");
  gavetaHist?.setAttribute("aria-hidden", "false");
  backdropHist?.classList.remove("oculto");
}

function fecharGaveta() {
  gavetaHist?.classList.add("fechada");
  gavetaHist?.setAttribute("aria-hidden", "true");
  backdropHist?.classList.add("oculto");
}

function salvarHistoricoLocal() {
  try {
    localStorage.setItem(CHAVE_HIST_LOCAL, JSON.stringify(historico.slice(0, 50)));
  } catch {}
}

function carregarHistoricoLocal() {
  try {
    const raw = localStorage.getItem(CHAVE_HIST_LOCAL);
    const parsed = raw ? JSON.parse(raw) : [];
    historico = Array.isArray(parsed) ? parsed : [];
  } catch {
    historico = [];
  }
}

function renderHistorico() {
  if (!listaHist) return;
  listaHist.innerHTML = "";

  if (!historico.length) {
    listaHist.innerHTML = '<p class="hist-vazio">Sem cálculos guardados.</p>';
    return;
  }

  historico.forEach((item, idx) => {
    const key = item.id ?? `local-${idx}`;
    const linha = document.createElement("div");
    linha.className = "hist-item";

    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = selecionados.has(key);
    check.addEventListener("change", () => {
      if (check.checked) selecionados.add(key);
      else selecionados.delete(key);
    });

    const texto = document.createElement("button");
    texto.type = "button";
    texto.className = "hist-texto";
    texto.innerHTML = `<span>${item.expr}</span><strong>= ${item.res}</strong>`;
    texto.addEventListener("click", () => {
      expressao = String(item.res);
      if (visor) visor.value = formatarExpressaoVisor(expressao);
      atualizarPrevia();
      fecharGaveta();
    });

    linha.append(check, texto);
    listaHist.appendChild(linha);
  });
}

function formatarExpressaoVisor(expr) {
  return expr.replace(/\//g, "÷").replace(/\*/g, "×");
}

function avaliarExpressao(expr) {
  const limpa = expr.replace(/\s+/g, "");
  if (!limpa || !/^[0-9+\-*/().]+$/.test(limpa)) {
    throw new Error("Expressão inválida");
  }
  const valor = Function(`"use strict"; return (${limpa});`)();
  if (typeof valor !== "number" || !Number.isFinite(valor)) {
    throw new Error("Resultado inválido");
  }
  return String(Number(valor.toFixed(10)));
}

function atualizarPrevia() {
  if (!previaResultado) return;

  const temOperador = /[+\-*/]/.test(expressao.slice(1));
  const terminaEmOperador = /[+\-*/.(]$/.test(expressao);

  if (!expressao || !temOperador || terminaEmOperador) {
    previaResultado.textContent = "";
    return;
  }

  try {
    const res = avaliarExpressao(expressao);
    previaResultado.textContent = res !== expressao ? `= ${res}` : "";
  } catch {
    previaResultado.textContent = "";
  }
}

function registarConta(expr, res) {
  const itemLocal = { id: `local-${Date.now()}`, expr, res };
  historico.unshift(itemLocal);
  historico = historico.slice(0, 50);
  salvarHistoricoLocal();
  renderHistorico();
}

document.querySelectorAll(".botoes button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const val = btn.dataset.val;
    const acao = btn.dataset.acao;

    if (acao === "limpar") {
      expressao = "";
      if (visor) visor.value = "0";
      if (previaResultado) previaResultado.textContent = "";
      return;
    }

    if (acao === "apagar") {
      expressao = expressao.slice(0, -1);
      if (visor) visor.value = expressao ? formatarExpressaoVisor(expressao) : "0";
      atualizarPrevia();
      return;
    }

    if (acao === "calcular") {
      if (!expressao) return;
      try {
        const res = avaliarExpressao(expressao);
        const contaFeita = formatarExpressaoVisor(expressao);
        expressao = res;
        if (visor) visor.value = res;
        if (previaResultado) previaResultado.textContent = "";
        registarConta(contaFeita, res);
      } catch {
        if (visor) visor.value = "Erro";
        if (previaResultado) previaResultado.textContent = "";
        expressao = "";
      }
      return;
    }

    if (val) {
      expressao += val;
      if (visor) visor.value = formatarExpressaoVisor(expressao);
      atualizarPrevia();
    }
  });
});

btnMenu?.addEventListener("click", abrirGaveta);
btnFecharHist?.addEventListener("click", fecharGaveta);
backdropHist?.addEventListener("click", fecharGaveta);

btnMarcarTodos?.addEventListener("click", () => {
  if (selecionados.size === historico.length) {
    selecionados.clear();
  } else {
    selecionados = new Set(historico.map((item, idx) => item.id ?? `local-${idx}`));
  }
  renderHistorico();
});

btnApagarMarcados?.addEventListener("click", () => {
  if (!selecionados.size) return;
  historico = historico.filter((item, idx) => !selecionados.has(item.id ?? `local-${idx}`));
  selecionados.clear();
  salvarHistoricoLocal();
  renderHistorico();
});

btnApagarTudo?.addEventListener("click", () => {
  historico = [];
  selecionados.clear();
  salvarHistoricoLocal();
  renderHistorico();
});

btnSair?.addEventListener("click", () => {
  fecharGaveta();
  expressao = "";
  if (visor) visor.value = "0";
  if (previaResultado) previaResultado.textContent = "";
});

fecharGaveta();
carregarHistoricoLocal();
renderHistorico();
