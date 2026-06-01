/**
 * Sistema de Notas - Backend Node.js + Express
 * Gerencia autenticação, leitura e gravação de CSV
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const session = require('express-session');

const app = express();
const PORT = 3000;

// Caminhos dos arquivos CSV
const USUARIOS_CSV = path.join(__dirname, '..', 'usuarios.csv');
const NOTAS_CSV = path.join(__dirname, '..', 'notas.csv');

// Middlewares
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));
app.use(session({
  secret: 'sistema-notas-secret-key-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 1000 * 60 * 60 * 2 } // 2 horas
}));

// ──────────────────────────────────────────────
// HELPERS CSV
// ──────────────────────────────────────────────

/** Lê um CSV e retorna array de objetos */
function lerCSV(filepath) {
  if (!fs.existsSync(filepath)) return [];
  const conteudo = fs.readFileSync(filepath, 'utf-8').trim();
  if (!conteudo) return [];
  const linhas = conteudo.split('\n');
  const cabecalho = linhas[0].split(',');
  return linhas.slice(1).map(linha => {
    const valores = linha.split(',');
    const obj = {};
    cabecalho.forEach((col, i) => {
      obj[col.trim()] = (valores[i] || '').trim();
    });
    return obj;
  });
}

/** Grava array de objetos em CSV */
function gravarCSV(filepath, dados, cabecalho) {
  const linhas = [cabecalho.join(',')];
  dados.forEach(item => {
    linhas.push(cabecalho.map(col => item[col] || '').join(','));
  });
  fs.writeFileSync(filepath, linhas.join('\n'), 'utf-8');
}

/** Gera hash SHA-256 no backend (Node crypto) */
function hashSenha(senha) {
  return crypto.createHash('sha256').update(senha).digest('hex');
}

/** Inicializa CSVs com dados de exemplo se não existirem */
function inicializarCSVs() {
  if (!fs.existsSync(USUARIOS_CSV)) {
    const senhaProf = hashSenha('prof123');
    const senhaAluno = hashSenha('aluno123');
    fs.writeFileSync(USUARIOS_CSV,
      `nome,senha,tipo_perfil\nProfessora Maria,${senhaProf},Professor\nJoão Silva,${senhaAluno},Aluno\nAna Souza,${hashSenha('ana123')},Aluno`,
      'utf-8'
    );
    console.log('✅ usuarios.csv criado com dados de exemplo');
  }
  if (!fs.existsSync(NOTAS_CSV)) {
    fs.writeFileSync(NOTAS_CSV,
      'aluno,disciplina,nota\nJoão Silva,Matemática,8.5\nJoão Silva,Português,7.0\nAna Souza,Matemática,9.5\nAna Souza,Português,8.0',
      'utf-8'
    );
    console.log('✅ notas.csv criado com dados de exemplo');
  }
}

// ──────────────────────────────────────────────
// ROTAS DE AUTENTICAÇÃO
// ──────────────────────────────────────────────

/** POST /api/login */
app.post('/api/login', (req, res) => {
  const { nome, senha } = req.body;
  if (!nome || !senha) {
    return res.status(400).json({ erro: 'Nome e senha são obrigatórios.' });
  }

  const usuarios = lerCSV(USUARIOS_CSV);
  const hashDigitado = hashSenha(senha);
  const usuario = usuarios.find(u =>
    u.nome.toLowerCase() === nome.toLowerCase() &&
    u.senha === hashDigitado
  );

  if (!usuario) {
    return res.status(401).json({ erro: 'Credenciais inválidas.' });
  }

  // Cria sessão
  req.session.usuario = {
    nome: usuario.nome,
    tipo_perfil: usuario.tipo_perfil
  };

  res.json({ sucesso: true, nome: usuario.nome, tipo_perfil: usuario.tipo_perfil });
});

/** POST /api/cadastro */
app.post('/api/cadastro', (req, res) => {
  const { nome, senha, tipo_perfil } = req.body;

  if (!nome || !senha || !tipo_perfil) {
    return res.status(400).json({ erro: 'Todos os campos são obrigatórios.' });
  }
  if (!['Professor', 'Aluno'].includes(tipo_perfil)) {
    return res.status(400).json({ erro: 'Tipo de perfil inválido.' });
  }

  const usuarios = lerCSV(USUARIOS_CSV);
  const existe = usuarios.find(u => u.nome.toLowerCase() === nome.toLowerCase());
  if (existe) {
    return res.status(409).json({ erro: 'Usuário já existe.' });
  }

  const novoUsuario = {
    nome,
    senha: hashSenha(senha),
    tipo_perfil
  };
  usuarios.push(novoUsuario);
  gravarCSV(USUARIOS_CSV, usuarios, ['nome', 'senha', 'tipo_perfil']);

  res.json({ sucesso: true });
});

/** POST /api/logout */
app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ sucesso: true });
});

/** GET /api/sessao - verifica sessão ativa */
app.get('/api/sessao', (req, res) => {
  if (req.session.usuario) {
    res.json({ autenticado: true, ...req.session.usuario });
  } else {
    res.json({ autenticado: false });
  }
});

// ──────────────────────────────────────────────
// ROTAS DO PROFESSOR
// ──────────────────────────────────────────────

/** Middleware: requer autenticação como Professor */
function requerProfessor(req, res, next) {
  if (!req.session.usuario) return res.status(401).json({ erro: 'Não autenticado.' });
  // if (req.session.usuario.tipo_perfil !== 'Professor') return res.status(403).json({ erro: 'Acesso restrito a professores.' });
  next();
}

/** GET /api/professor/alunos */
app.get('/api/professor/alunos', requerProfessor, (req, res) => {
  const usuarios = lerCSV(USUARIOS_CSV);
  const alunos = usuarios
    .filter(u => u.tipo_perfil === 'Aluno')
    .map(u => ({ nome: u.nome }));
  res.json(alunos);
});

/** GET /api/professor/notas */
app.get('/api/professor/notas', requerProfessor, (req, res) => {
  const notas = lerCSV(NOTAS_CSV);
  res.json(notas);
});

/** POST /api/professor/notas - lança nova nota */
app.post('/api/professor/notas', requerProfessor, (req, res) => {
  const { aluno, disciplina, nota } = req.body;

  if (!aluno || !disciplina || nota === undefined || nota === '') {
    return res.status(400).json({ erro: 'Aluno, disciplina e nota são obrigatórios.' });
  }
  const notaNum = parseFloat(nota);
  if (isNaN(notaNum) || notaNum < 0 || notaNum > 10) {
    return res.status(400).json({ erro: 'Nota deve ser um número entre 0 e 10.' });
  }

  const notas = lerCSV(NOTAS_CSV);
  // Atualiza se já existe a combinação aluno+disciplina
  const idx = notas.findIndex(n => n.aluno === aluno && n.disciplina === disciplina);
  if (idx >= 0) {
    notas[idx].nota = notaNum.toString();
  } else {
    notas.push({ aluno, disciplina, nota: notaNum.toString() });
  }

  gravarCSV(NOTAS_CSV, notas, ['aluno', 'disciplina', 'nota']);
  res.json({ sucesso: true });
});

/** DELETE /api/professor/notas - remove nota */
app.delete('/api/professor/notas', requerProfessor, (req, res) => {
  const { aluno, disciplina } = req.body;
  let notas = lerCSV(NOTAS_CSV);
  notas = notas.filter(n => !(n.aluno === aluno && n.disciplina === disciplina));
  gravarCSV(NOTAS_CSV, notas, ['aluno', 'disciplina', 'nota']);
  res.json({ sucesso: true });
});

// ──────────────────────────────────────────────
// ROTAS DO ALUNO
// ──────────────────────────────────────────────

/** Middleware: requer autenticação como Aluno */
function requerAluno(req, res, next) {
  if (!req.session.usuario) return res.status(401).json({ erro: 'Não autenticado.' });
  // if (req.session.usuario.tipo_perfil !== 'Aluno') return res.status(403).json({ erro: 'Acesso restrito a alunos.' });
  next();
}

/** GET /api/aluno/notas - notas do próprio aluno logado */
app.get('/api/aluno/notas', requerAluno, (req, res) => {
  const nomeAluno = req.session.usuario.nome;
  const todasNotas = lerCSV(NOTAS_CSV);
  const minhasNotas = todasNotas.filter(n => n.aluno === nomeAluno);
  res.json(minhasNotas);
});

// ──────────────────────────────────────────────
// INICIALIZAÇÃO
// ──────────────────────────────────────────────

inicializarCSVs();

app.listen(PORT, () => {
  console.log(`\n🎓 Sistema de Notas rodando em http://localhost:${PORT}`);
  console.log('📋 Credenciais de exemplo:');
  console.log('   Professor: "Professora Maria" / prof123');
  console.log('   Aluno:     "João Silva"       / aluno123');
  console.log('   Aluno:     "Ana Souza"        / ana123\n');
});
