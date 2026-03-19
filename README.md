# TaskFlow - Aplicação CRUD

Aplicação CRUD completa para gerenciamento de tarefas, construída com **Node.js**, **Express** e **SQLite**.

## Funcionalidades

- **Create** – Criar novas tarefas com título, descrição, status e prioridade
- **Read** – Listar todas as tarefas com filtros por status, prioridade e busca textual
- **Update** – Editar tarefas e alternar status (concluir/reabrir)
- **Delete** – Excluir tarefas com confirmação

## Tech Stack

| Camada    | Tecnologia                       |
|-----------|----------------------------------|
| Backend   | Node.js 22 + Express 4           |
| Banco     | SQLite (via `better-sqlite3`)    |
| Frontend  | HTML + CSS + JavaScript vanilla  |
| Deploy    | Docker / Railway / Heroku / Render |

## Rodando Localmente

```bash
# Instalar dependências
npm install

# Iniciar servidor
npm start

# Modo desenvolvimento (com hot-reload)
npm run dev
```

Acesse: http://localhost:3000

## API REST

| Método | Endpoint                        | Descrição                  |
|--------|---------------------------------|----------------------------|
| GET    | `/api/tarefas`                  | Listar tarefas (filtros)   |
| GET    | `/api/tarefas/:id`              | Buscar tarefa por ID       |
| POST   | `/api/tarefas`                  | Criar nova tarefa          |
| PUT    | `/api/tarefas/:id`              | Atualizar tarefa           |
| DELETE | `/api/tarefas/:id`              | Excluir tarefa             |
| GET    | `/api/tarefas/stats/resumo`     | Resumo estatístico         |

### Parâmetros de query (GET /api/tarefas)

- `status` – `pendente`, `em_andamento`, `concluida`
- `prioridade` – `baixa`, `media`, `alta`
- `busca` – Texto para busca no título/descrição

## Docker

```bash
docker build -t taskflow .
docker run -p 3000:3000 taskflow
```
