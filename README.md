# 🎓 Sistema de Notas

Sistema web de gerenciamento de notas acadêmicas com autenticação, dois perfis (Professor e Aluno) e persistência em CSV.

---

## 📁 Estrutura de Arquivos

```
sistema-notas/
├── index.html          ← Tela de login
├── cadastro.html       ← Cadastro de usuários
├── professor.html      ← Área do professor
├── aluno.html          ← Área do aluno
├── package.json
├── usuarios.csv        ← Criado automaticamente no primeiro start
├── notas.csv           ← Criado automaticamente no primeiro start
├── css/
│   └── style.css
├── js/
│   ├── auth.js         ← Funções compartilhadas
│   ├── cadastro.js
│   ├── professor.js
│   └── aluno.js
└── backend/
    └── server.js       ← Node.js + Express
```

---

## 🚀 Como Rodar

### Pré-requisitos
- Node.js 18+ instalado

### Instalação e execução

```bash
# 1. Entre na pasta do projeto
cd sistema-notas

# 2. Instale as dependências
npm install

# 3. Inicie o servidor
npm start
```

### Acesse no navegador
```
http://localhost:3000
```

---

## 🔑 Credenciais de Exemplo

Os arquivos CSV são criados automaticamente com as seguintes contas:

| Usuário            | Senha     | Perfil     |
|--------------------|-----------|------------|
| Professora Maria   | prof123   | Professor  |
| João Silva         | aluno123  | Aluno      |
| Ana Souza          | ana123    | Aluno      |

---

## ✨ Funcionalidades

### 🔐 Autenticação
- Login com validação de credenciais via CSV
- Senha armazenada como hash SHA-256
- Sessão server-side com express-session
- Controle de acesso por perfil

### 👩‍🏫 Área do Professor
- Dashboard com estatísticas (nº de alunos, notas lançadas, média geral)
- Lista de alunos cadastrados
- Formulário para lançar/atualizar notas
- Tabela de notas com filtros por aluno e disciplina
- Remoção de notas

### 👨‍🎓 Área do Aluno
- Visualização das próprias notas em cards visuais
- Barra de progresso por nota
- Situação (Aprovado / Recuperação / Reprovado)
- Tabela detalhada por disciplina
- Média geral e estatísticas pessoais

---

## 🗂 Estrutura dos CSVs

### usuarios.csv
```csv
nome,senha,tipo_perfil
Professora Maria,<hash_sha256>,Professor
João Silva,<hash_sha256>,Aluno
```

### notas.csv
```csv
aluno,disciplina,nota
João Silva,Matemática,8.5
João Silva,Português,7.0
```

---

## 🔒 Segurança
- Senhas nunca armazenadas em texto puro (SHA-256)
- Sessões server-side (não manipuláveis pelo cliente)
- Endpoints protegidos por middleware de autenticação e autorização
- Validação de dados em todas as rotas da API
