// 1. Substitui pelos dados reais do teu projeto Supabase (sem barra "/" no final)
const SUPABASE_URL = "https://lsnslcdbrocwjvgxrekt.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_DR1jwS33xY3JwsDqVtTxXw_87QTi687";

const CHAVE_HIST_LOCAL = "calc2_historico_cache_v1";

// Listener de contingência no topo: garante resposta visual ao clicar em "Criar conta"
document.addEventListener("click", (ev) => {
  const btn = ev.target?.closest?.("#btn-cadastrar, [data-acao='cadastrar']");
  if (!btn) return;
  const msg = document.getElementById("auth-msg");
  if (msg && (!msg.textContent || msg.textContent.includes("Falha:"))) {
    msg.textContent = "DOM clicou em Criar conta...";
  }
});

const visor = document.getElementById("visor");
const listaHist = document.getElementById("lista-hist");
const gavetaHist = document.getElementById("gaveta-hist");
const backdropHist = document.getElementById("backdrop-hist");

const btnMenu = document.getElementById("btn-menu");
const btnFecharHist = document.getElementById("btn-fechar-hist");
const btnMarcarTodos = document.getElementById("btn-marcar-todos");
const btnApagarMarcados = document.getElementById("btn-apagar-marcados");
const btnApagarTudo = document.getElementById("btn-apagar-tudo");

const telaAuth = document.getElementById("tela-auth");
const authForm = document.getElementById("auth-form");
const authEmail = document.getElementById("auth-email");
const authPass = document.getElementById("auth-pass");
const btnCadastrar =
  document.getElementById("btn-cadastrar") ||
  document.querySelector("#tela-auth [data-acao='cadastrar']");
const btnSair = document.getElementById("btn-sair");
const authMsg = document.getElementById("auth-msg");

let expressao = "";
let historico = [];
let selecionados = new Set();
let usuarioAtual = null;

const sdkOk = Boolean(window.supabase && typeof window.supabase.createClient === "function");
const urlLimpa = typeof SUPABASE_URL === "string" ? SUPABASE_URL.trim().replace(/\/+$/, "") : "";
const keyLimpa = typeof SUPABASE_ANON_KEY === "string" ? SUPABASE_ANON_KEY.trim() : "";

const urlOk = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(urlLimpa);
const keyOk = keyLimpa.length > 20 && !keyLimpa.includes("SUA_CHAVE_ANON");

let sb = null;
let erroInitSb = "";

if (sdkOk && urlOk && keyOk) {
  try {
    sb = window.supabase.createClient(urlLimpa, keyLimpa);
  } catch (err) {
    erroInitSb = err?.message || "Falha ao iniciar o cliente Supabase.";
  }
}

function mensagemDiagnosticoConfig() {
  if (erroInitSb) return `Erro Supabase: ${erroInitSb}`;
  return `Falha: sdk=${sdkOk} url=${urlOk} key=${keyOk}`;
}

function formatarErroAuth(err) {
  const msg = String(err?.message || err || "");
  if (msg.toLowerCase().includes("failed to fetch")) {
    return "Sem ligação ao Supabase. Confere a URL, se o projeto não está em Pause e testa em aba anónima ou 4G/5G.";
  }
  return msg || "Erro inesperado.";
}

function setAuthVisivel(visivel) {
  telaAuth?.classList.toggle("oculto", !visivel);
}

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
      if (visor) visor.value = expressao;
      fecharGaveta();
    });

    linha.append(check, texto);
    listaHist.appendChild(linha);
  });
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

async function sincronizarHistoricoNuvem() {
  if (!sb || !usuarioAtual) return;
  const { data, error } = await sb
    .from("historico_calculos")
    .select("id, expressao, resultado, criado_em")
    .order("criado_em", { ascending: false })
    .limit(50);

  if (!error && Array.isArray(data)) {
    historico = data.map((row) => ({
      id: row.id,
      expr: row.expressao,
      res: row.resultado
    }));
    selecionados.clear();
    salvarHistoricoLocal();
    renderHistorico();
  }
}

async function registarConta(expr, res) {
  const itemLocal = { id: `local-${Date.now()}`, expr, res };
  historico.unshift(itemLocal);
  historico = historico.slice(0, 50);
  salvarHistoricoLocal();
  renderHistorico();

  if (!sb || !usuarioAtual) return;
  const { data, error } = await sb
    .from("historico_calculos")
    .insert({ user_id: usuarioAtual.id, expressao: expr, resultado: res })
    .select("id, expressao, resultado")
    .single();

  if (!error && data) {
    historico[0] = { id: data.id, expr: data.expressao, res: data.resultado };
    salvarHistoricoLocal();
    renderHistorico();
  }
}

document.querySelectorAll(".botoes button").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const val = btn.dataset.val;
    const acao = btn.dataset.acao;

    if (acao === "limpar") {
      expressao = "";
      if (visor) visor.value = "0";
      return;
    }

    if (acao === "apagar") {
      expressao = expressao.slice(0, -1);
      if (visor) visor.value = expressao || "0";
      return;
    }

    if (acao === "calcular") {
      if (!expressao) return;
      try {
        const res = avaliarExpressao(expressao);
        const contaFeita = expressao;
        expressao = res;
        if (visor) visor.value = res;
        await registarConta(contaFeita, res);
      } catch {
        if (visor) visor.value = "Erro";
        expressao = "";
      }
      return;
    }

    if (val) {
      expressao += val;
      if (visor) visor.value = expressao;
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

btnApagarMarcados?.addEventListener("click", async () => {
  if (!selecionados.size) return;
  const idsSupabase = [...selecionados].filter((id) => !String(id).startsWith("local-"));

  historico = historico.filter((item, idx) => !selecionados.has(item.id ?? `local-${idx}`));
  selecionados.clear();
  salvarHistoricoLocal();
  renderHistorico();

  if (sb && usuarioAtual && idsSupabase.length) {
    await sb.from("historico_calculos").delete().in("id", idsSupabase);
  }
});

btnApagarTudo?.addEventListener("click", async () => {
  historico = [];
  selecionados.clear();
  salvarHistoricoLocal();
  renderHistorico();

  if (sb && usuarioAtual) {
    await sb.from("historico_calculos").delete().eq("user_id", usuarioAtual.id);
  }
});

authForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!sb) {
    if (authMsg) authMsg.textContent = mensagemDiagnosticoConfig();
    return;
  }

  const email = (authEmail?.value || "").trim();
  const password = authPass?.value || "";
  if (!email || !password) {
    if (authMsg) authMsg.textContent = "Preenche e-mail e senha.";
    return;
  }

  if (authMsg) authMsg.textContent = "A entrar...";
  try {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (authMsg) authMsg.textContent = error ? formatarErroAuth(error) : "";
  } catch (err) {
    if (authMsg) authMsg.textContent = formatarErroAuth(err);
  }
});

async function acaoCriarConta() {
  if (!sb) {
    if (authMsg) authMsg.textContent = mensagemDiagnosticoConfig();
    return;
  }

  const email = (authEmail?.value || "").trim();
  const password = authPass?.value || "";

  if (!email || password.length < 6) {
    if (authMsg) authMsg.textContent = "Preenche um e-mail válido e senha (mín. 6 caracteres).";
    return;
  }

  if (authMsg) authMsg.textContent = "A criar conta...";
  try {
    const { data, error } = await sb.auth.signUp({ email, password });
    if (error) {
      if (authMsg) authMsg.textContent = formatarErroAuth(error);
      return;
    }
    if (authMsg) {
      authMsg.textContent = data?.session
        ? "Conta criada e conectada!"
        : "Conta criada. Confirma o e-mail (ou desativa Confirm email no Supabase).";
    }
  } catch (err) {
    if (authMsg) authMsg.textContent = formatarErroAuth(err);
  }
}

btnCadastrar?.addEventListener("click", acaoCriarConta);

btnSair?.addEventListener("click", async () => {
  if (!sb) return;
  await sb.auth.signOut();
});

fecharGaveta();
carregarHistoricoLocal();
renderHistorico();

if (!sb) {
  setAuthVisivel(true);
  if (authMsg) authMsg.textContent = mensagemDiagnosticoConfig();
} else {
  sb.auth.onAuthStateChange(async (_event, session) => {
    usuarioAtual = session?.user || null;
    if (usuarioAtual) {
      setAuthVisivel(false);
      await sincronizarHistoricoNuvem();
    } else {
      setAuthVisivel(true);
    }
  });
}
