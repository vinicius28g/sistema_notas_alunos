/**
 * aluno.js — Lógica da área do aluno
 */

(async () => {
  const usuario = await verificarSessao(null);
  if (!usuario) return;

  document.getElementById('boas-vindas').textContent = `Olá, ${usuario.nome}!`;
  document.getElementById('navbar-nome').textContent = usuario.nome;

  await carregarNotas();
})();

async function carregarNotas() {
  const { ok, data } = await apiRequest('/api/aluno/notas');
  const areaEl = document.getElementById('area-notas');

  if (!ok) {
    areaEl.innerHTML = `<div class="empty-state"><p>Erro ao carregar notas.</p></div>`;
    return;
  }

  if (!data.length) {
    areaEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📭</div>
        <p>Nenhuma nota lançada ainda.<br>Aguarde seu professor.</p>
      </div>`;
    document.getElementById('stat-disciplinas').textContent = '0';
    document.getElementById('stat-media').textContent = '—';
    document.getElementById('stat-aprovadas').textContent = '0';
    return;
  }

  // Stats
  const media = data.reduce((s, n) => s + parseFloat(n.nota), 0) / data.length;
  const aprovadas = data.filter(n => parseFloat(n.nota) >= 7).length;
  document.getElementById('stat-disciplinas').textContent = data.length;
  document.getElementById('stat-media').textContent = media.toFixed(1);
  document.getElementById('stat-aprovadas').textContent = aprovadas;

  // Cards de nota
  areaEl.innerHTML = `<div class="notas-grid">${data.map(n => {
    const nota = parseFloat(n.nota);
    let statusCls, statusTxt, fillClr;
    if (nota >= 7)      { statusCls = 'nota-aprovado';  statusTxt = 'Aprovado(a)';   fillClr = 'var(--success)'; }
    else if (nota >= 5) { statusCls = 'nota-recuper';   statusTxt = 'Recuperação';   fillClr = 'var(--warn)'; }
    else                { statusCls = 'nota-reprovado'; statusTxt = 'Reprovado(a)';  fillClr = 'var(--danger)'; }

    const pct = Math.min((nota / 10) * 100, 100);

    return `
      <div class="nota-card">
        <div class="disciplina-name">📖 ${n.disciplina}</div>
        <div class="nota-valor ${statusCls}">${nota.toFixed(1)}</div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${pct}%;background:${fillClr}"></div>
        </div>
        <div class="nota-status ${statusCls}">${statusTxt}</div>
      </div>`;
  }).join('')}</div>`;

  // Tabela detalhada
  document.getElementById('card-tabela').style.display = '';
  document.getElementById('tabela-notas').innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>Disciplina</th><th>Nota</th><th>Situação</th></tr>
        </thead>
        <tbody>
          ${data.map(n => {
            const nota = parseFloat(n.nota);
            let sit, sitCls;
            if (nota >= 7)      { sit = 'Aprovado(a)'; sitCls = 'nota-aprovado'; }
            else if (nota >= 5) { sit = 'Recuperação'; sitCls = 'nota-recuper'; }
            else                { sit = 'Reprovado(a)'; sitCls = 'nota-reprovado'; }
            return `<tr>
              <td>${n.disciplina}</td>
              <td>${badgeNota(n.nota)}</td>
              <td><span class="${sitCls}" style="font-weight:600">${sit}</span></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;
}
