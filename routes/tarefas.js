const express = require('express');
const router = express.Router();
const db = require('../database');

// GET all tarefas
router.get('/', (req, res) => {
  try {
    const { status, prioridade, busca } = req.query;
    let query = 'SELECT * FROM tarefas WHERE 1=1';
    const params = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    if (prioridade) {
      query += ' AND prioridade = ?';
      params.push(prioridade);
    }
    if (busca) {
      query += ' AND (titulo LIKE ? OR descricao LIKE ?)';
      params.push(`%${busca}%`, `%${busca}%`);
    }

    query += ' ORDER BY criado_em DESC';
    const tarefas = db.prepare(query).all(...params);
    res.json({ success: true, data: tarefas, total: tarefas.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET single tarefa
router.get('/:id', (req, res) => {
  try {
    const tarefa = db.prepare('SELECT * FROM tarefas WHERE id = ?').get(req.params.id);
    if (!tarefa) {
      return res.status(404).json({ success: false, message: 'Tarefa não encontrada' });
    }
    res.json({ success: true, data: tarefa });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST create tarefa
router.post('/', (req, res) => {
  try {
    const { titulo, descricao, status = 'pendente', prioridade = 'media' } = req.body;

    if (!titulo || titulo.trim() === '') {
      return res.status(400).json({ success: false, message: 'O título é obrigatório' });
    }

    const validStatus = ['pendente', 'em_andamento', 'concluida'];
    const validPrioridade = ['baixa', 'media', 'alta'];

    if (!validStatus.includes(status)) {
      return res.status(400).json({ success: false, message: 'Status inválido' });
    }
    if (!validPrioridade.includes(prioridade)) {
      return res.status(400).json({ success: false, message: 'Prioridade inválida' });
    }

    const result = db.prepare(
      'INSERT INTO tarefas (titulo, descricao, status, prioridade) VALUES (?, ?, ?, ?)'
    ).run(titulo.trim(), descricao?.trim() || null, status, prioridade);

    const novaTarefa = db.prepare('SELECT * FROM tarefas WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: novaTarefa, message: 'Tarefa criada com sucesso!' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT update tarefa
router.put('/:id', (req, res) => {
  try {
    const tarefa = db.prepare('SELECT * FROM tarefas WHERE id = ?').get(req.params.id);
    if (!tarefa) {
      return res.status(404).json({ success: false, message: 'Tarefa não encontrada' });
    }

    const { titulo, descricao, status, prioridade } = req.body;

    if (titulo !== undefined && titulo.trim() === '') {
      return res.status(400).json({ success: false, message: 'O título não pode ser vazio' });
    }

    const validStatus = ['pendente', 'em_andamento', 'concluida'];
    const validPrioridade = ['baixa', 'media', 'alta'];

    if (status && !validStatus.includes(status)) {
      return res.status(400).json({ success: false, message: 'Status inválido' });
    }
    if (prioridade && !validPrioridade.includes(prioridade)) {
      return res.status(400).json({ success: false, message: 'Prioridade inválida' });
    }

    const novoTitulo = titulo?.trim() ?? tarefa.titulo;
    const novaDescricao = descricao !== undefined ? (descricao?.trim() || null) : tarefa.descricao;
    const novoStatus = status ?? tarefa.status;
    const novaPrioridade = prioridade ?? tarefa.prioridade;

    db.prepare(
      'UPDATE tarefas SET titulo = ?, descricao = ?, status = ?, prioridade = ?, atualizado_em = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(novoTitulo, novaDescricao, novoStatus, novaPrioridade, req.params.id);

    const tarefaAtualizada = db.prepare('SELECT * FROM tarefas WHERE id = ?').get(req.params.id);
    res.json({ success: true, data: tarefaAtualizada, message: 'Tarefa atualizada com sucesso!' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE tarefa
router.delete('/:id', (req, res) => {
  try {
    const tarefa = db.prepare('SELECT * FROM tarefas WHERE id = ?').get(req.params.id);
    if (!tarefa) {
      return res.status(404).json({ success: false, message: 'Tarefa não encontrada' });
    }

    db.prepare('DELETE FROM tarefas WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Tarefa excluída com sucesso!' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET stats
router.get('/stats/resumo', (req, res) => {
  try {
    const total = db.prepare('SELECT COUNT(*) as count FROM tarefas').get().count;
    const pendentes = db.prepare("SELECT COUNT(*) as count FROM tarefas WHERE status = 'pendente'").get().count;
    const em_andamento = db.prepare("SELECT COUNT(*) as count FROM tarefas WHERE status = 'em_andamento'").get().count;
    const concluidas = db.prepare("SELECT COUNT(*) as count FROM tarefas WHERE status = 'concluida'").get().count;
    const alta_prioridade = db.prepare("SELECT COUNT(*) as count FROM tarefas WHERE prioridade = 'alta' AND status != 'concluida'").get().count;

    res.json({
      success: true,
      data: { total, pendentes, em_andamento, concluidas, alta_prioridade }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
