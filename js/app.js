const SUPABASE_URL = "https://SEU-PROJETO.supabase.co";
const SUPABASE_ANON_KEY = "SUA_CHAVE_ANON";

const sb = window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const telaAuth = document.getElementById("tela-auth");
const authForm = document.getElementById("auth-form");
const authEmail = document.getElementById("auth-email");
const authPass = document.getElementById("auth-pass");
const btnCadastrar = document.getElementById("btn-cadastrar");
const btnSair = document.getElementById("btn-sair");
const authMsg = document.getElementById("auth-msg");

let usuarioAtual = null;

function setAuthVisivel(visivel) {
  telaAuth?.classList.toggle("oculto", !visivel);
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
    salvarHistorico();
    renderHistorico();
  }
}

async function salvarContaNaNuvem(expr, res) {
  if (!sb || !usuarioAtual) return;
  const { data, error } = await sb
    .from("historico_calculos")
    .insert({ user_id: usuarioAtual.id, expressao: expr, resultado: res })
    .select("id, expressao, resultado")
    .single();

  if (!error && data) {
    historico.unshift({ id: data.id, expr: data.expressao, res: data.resultado });
    historico = historico.slice(0, 50);
    salvarHistorico();
    renderHistorico();
  }
}

async function apagarIdsNaNuvem(ids) {
  if (!sb || !usuarioAtual || !ids.length) return;
  await sb.from("historico_calculos").delete().in("id", ids);
}

async function apagarTudoNaNuvem() {
  if (!sb || !usuarioAtual) return;
  await sb.from("historico_calculos").delete().eq("user_id", usuarioAtual.id);
}

authForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!sb) return;
  if (authMsg) authMsg.textContent = "Entrando...";

  const { error } = await sb.auth.signInWithPassword({
    email: authEmail?.value.trim() || "",
    password: authPass?.value || ""
  });

  if (authMsg) authMsg.textContent = error ? error.message : "";
});

btnCadastrar?.addEventListener("click", async () => {
  if (!sb) return;
  if (authMsg) authMsg.textContent = "Criando conta...";

  const { error } = await sb.auth.signUp({
    email: authEmail?.value.trim() || "",
    password: authPass?.value || ""
  });

  if (authMsg) {
    authMsg.textContent = error
      ? error.message
      : "Conta criada. Se pedir confirmação, veja o e-mail.";
  }
});

btnSair?.addEventListener("click", async () => {
  if (!sb) return;
  await sb.auth.signOut();
});

sb?.auth.onAuthStateChange(async (_event, session) => {
  usuarioAtual = session?.user || null;
  if (usuarioAtual) {
    setAuthVisivel(false);
    await sincronizarHistoricoNuvem();
  } else {
    setAuthVisivel(true);
  }
});
