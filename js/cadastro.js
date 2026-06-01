/**
 * cadastro.js — Lógica da tela de cadastro
 */

const btnCad   = document.getElementById('btn-cad');
const alertaEl = document.getElementById('alerta-cad');

btnCad.addEventListener('click', async () => {
  const nome    = document.getElementById('nome').value.trim();
  const senha   = document.getElementById('senha').value;
  const senha2  = document.getElementById('senha2').value;
  const perfil  = document.querySelector('input[name="perfil"]:checked')?.value;

  // Validações
  if (!nome || !senha || !senha2) {
    return exibirAlerta(alertaEl, 'Preencha todos os campos.', 'error');
  }
  if (nome.length < 3) {
    return exibirAlerta(alertaEl, 'Nome deve ter pelo menos 3 caracteres.', 'error');
  }
  if (senha.length < 6) {
    return exibirAlerta(alertaEl, 'A senha deve ter pelo menos 6 caracteres.', 'error');
  }
  if (senha !== senha2) {
    return exibirAlerta(alertaEl, 'As senhas não coincidem.', 'error');
  }

  btnCad.disabled = true;
  btnCad.innerHTML = '<span class="spinner"></span> Criando conta…';

  const { ok, data } = await apiRequest('/api/cadastro', 'POST', {
    nome,
    senha,
    tipo_perfil: perfil
  });

  if (ok) {
    exibirAlerta(alertaEl, 'Conta criada! Redirecionando para o login…', 'success', 0);
    setTimeout(() => { window.location.href = 'index.html'; }, 1800);
  } else {
    exibirAlerta(alertaEl, data.erro || 'Erro ao criar conta.', 'error');
    btnCad.disabled = false;
    btnCad.textContent = 'Criar conta';
  }
});
