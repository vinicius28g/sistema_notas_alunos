/**
 * professor.js — Lógica da área do professor
 */

let todosAlunos = [];
let todasNotas  = [];
const alertaEl  = document.getElementById('alerta-prof');

// ── Inicialização ──
(async () => {
  const usuario = await verificarSessao(null);
  if (!usuario) return;

  document.getElementById('boas-vindas').textContent = `Olá, ${usuario.nome}!`;
  document.getElementById('navbar-nome').textContent = usuario.nome;

  await Promise.all([carregarAlunos(), carregarNotas()]);
  configurarFiltros();
  configurarBtnLancar();
})();

// ── Carregar alunos ──
async function carregarAlunos() {
  const { ok, data } = await apiRequest('/api/professor/alunos');
  if (!ok) return;
  todosAlunos = data;

  // Popula select
  const sel = document.getElementById('sel-aluno');
  sel.innerHTML = '<option value="">Selecione o aluno…</option>';
  data.forEach(a => {
    const opt = document.createElement('option');
    opt.value = opt.textContent = a.nome;
    sel.appendChild(opt);
  });

  // Lista visual
  const listaEl = document.getElementById('lista-alunos');
  if (!data.length) {
    listaEl.innerHTML = `<div class="empty-state"><div class="empty-icon">👤</div><p>Nenhum aluno cadastrado</p></div>`;
    return;
  }

  listaEl.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Nome</th><th>Notas</th></tr></thead>
        <tbody>
          ${data.map((a, i) => {
            const qtdNotas = todasNotas.filter(n => n.aluno === a.nome).length;
            return `<tr>
              <td style="color:var(--text-muted)">${i + 1}</td>
              <td><strong>${a.nome}</strong></td>
              <td><span class="nota-badge" style="background:var(--accent-lt);color:var(--accent)">${qtdNotas}</span></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;

  document.getElementById('stat-alunos').textContent = data.length;
}

// ── Carregar notas ──
async function carregarNotas() {
  const { ok, data } = await apiRequest('/api/professor/notas');
  if (!ok) return;
  todasNotas = data;
  renderTabela(data);
  atualizarStats();
}

// ── Renderizar tabela de notas ──
function renderTabela(notas) {
  const el = document.getElementById('tabela-notas');

  if (!notas.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">📋</div><p>Nenhuma nota lançada ainda</p></div>`;
    return;
  }

  el.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Aluno</th>
            <th>Disciplina</th>
            <th>Nota</th>
            <th>Ação</th>
          </tr>
        </thead>
        <tbody>
          ${notas.map(n => `
            <tr data-aluno="${n.aluno}" data-disciplina="${n.disciplina}">
              <td>${n.aluno}</td>
              <td>${n.disciplina}</td>
              <td>${badgeNota(n.nota)}</td>
              <td>
                <button class="btn btn-danger btn-sm btn-remover"
                  data-aluno="${n.aluno}" data-disciplina="${n.disciplina}">
                  Remover
                </button>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;

  // Eventos de remoção
  document.querySelectorAll('.btn-remover').forEach(btn => {
    btn.addEventListener('click', () => removerNota(btn.dataset.aluno, btn.dataset.disciplina));
  });
}

// ── Atualizar stats ──
function atualizarStats() {
  document.getElementById('stat-notas').textContent = todasNotas.length;
  if (todasNotas.length) {
    const media = todasNotas.reduce((s, n) => s + parseFloat(n.nota), 0) / todasNotas.length;
    document.getElementById('stat-media').textContent = media.toFixed(1);
  } else {
    document.getElementById('stat-media').textContent = '—';
  }
}

// ── Filtros ──
function configurarFiltros() {
  const filtroAluno = document.getElementById('filtro-aluno');
  const filtroDisciplina = document.getElementById('filtro-disciplina');

  function aplicarFiltro() {
    const fa = filtroAluno.value.toLowerCase();
    const fd = filtroDisciplina.value.toLowerCase();
    const filtradas = todasNotas.filter(n =>
      n.aluno.toLowerCase().includes(fa) &&
      n.disciplina.toLowerCase().includes(fd)
    );
    renderTabela(filtradas);
  }

  filtroAluno.addEventListener('input', aplicarFiltro);
  filtroDisciplina.addEventListener('input', aplicarFiltro);
}

// ── Lançar nota ──
function configurarBtnLancar() {
  document.getElementById('btn-lancar').addEventListener('click', async () => {
    const aluno      = document.getElementById('sel-aluno').value;
    const disciplina = document.getElementById('inp-disciplina').value.trim();
    const nota       = document.getElementById('inp-nota').value;

    if (!aluno || !disciplina || nota === '') {
      return exibirAlerta(alertaEl, 'Preencha todos os campos.', 'error');
    }

    const btn = document.getElementById('btn-lancar');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>';

    const { ok, data } = await apiRequest('/api/professor/notas', 'POST', { aluno, disciplina, nota });

    btn.disabled = false;
    btn.textContent = 'Lançar Nota';

    if (ok) {
      exibirAlerta(alertaEl, `Nota de ${aluno} em ${disciplina} salva com sucesso!`, 'success');
      document.getElementById('sel-aluno').value = '';
      document.getElementById('inp-disciplina').value = '';
      document.getElementById('inp-nota').value = '';
      await carregarNotas();
      await carregarAlunos();
    } else {
      exibirAlerta(alertaEl, data.erro || 'Erro ao lançar nota.', 'error');
    }
  });
}

// ── Remover nota ──
async function removerNota(aluno, disciplina) {
  if (!confirm(`Remover nota de "${aluno}" em "${disciplina}"?`)) return;

  const { ok, data } = await apiRequest('/api/professor/notas', 'DELETE', { aluno, disciplina });

  if (ok) {
    exibirAlerta(alertaEl, 'Nota removida.', 'success');
    await carregarNotas();
  } else {
    exibirAlerta(alertaEl, data.erro || 'Erro ao remover nota.', 'error');
  }
}
