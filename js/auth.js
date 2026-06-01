/**
 * auth.js — Funções compartilhadas de autenticação e sessão
 */

const API = '';

/** Faz requisição à API com JSON */
async function apiRequest(url, metodo = 'GET', corpo = null) {
  const opcoes = {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
  };
  if (corpo) opcoes.body = JSON.stringify(corpo);
  const resp = await fetch(API + url, opcoes);
  const data = await resp.json();
  return { ok: resp.ok, status: resp.status, data };
}

/** Gera hash SHA-256 via Web Crypto API (browser) */
async function hashSenha(senha) {
  const encoder = new TextEncoder();
  const buffer = await crypto.subtle.digest('SHA-256', encoder.encode(senha));
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Verifica sessão e redireciona conforme perfil */
async function verificarSessao(perfilEsperado) {
  const { ok, data } = await apiRequest('/api/sessao');
  if (!ok || !data.autenticado) {
    window.location.href = 'index.html';
    return null;
  }
  if (perfilEsperado && data.tipo_perfil !== perfilEsperado) {
    // Redireciona para área correta
    if (data.tipo_perfil === 'Professor') window.location.href = 'professor.html';
    else window.location.href = 'aluno.html';
    return null;
  }
  return data;
}

/** Logout e redirect para login */
async function fazerLogout() {
  await apiRequest('/api/logout', 'POST');
  window.location.href = 'index.html';
}

/** Exibe uma mensagem de alerta temporária */
function exibirAlerta(containerEl, mensagem, tipo = 'error', autoDismiss = 5000) {
  const icons = { error: '✕', success: '✓', info: 'ℹ' };
  containerEl.innerHTML = `
    <div class="alert alert-${tipo}">
      <span>${icons[tipo]}</span> ${mensagem}
    </div>`;
  if (autoDismiss) {
    setTimeout(() => { containerEl.innerHTML = ''; }, autoDismiss);
  }
}

/** Formata nota com badge colorido */
function badgeNota(nota) {
  const n = parseFloat(nota);
  let cls = 'nota-baixa';
  if (n >= 7) cls = 'nota-alta';
  else if (n >= 5) cls = 'nota-media';
  return `<span class="nota-badge ${cls}">${n.toFixed(1)}</span>`;
}
