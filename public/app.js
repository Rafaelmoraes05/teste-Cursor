const API = '/api/tarefas';

let currentFilter = 'all';
let currentPrioridade = '';
let searchTimeout = null;
let deleteTargetId = null;

// ===== API Helpers =====
async function fetchJSON(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  return res.json();
}

// ===== Toast =====
function showToast(message, type = 'success') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type]}</span> <span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ===== Stats =====
async function loadStats() {
  const res = await fetchJSON(`${API}/stats/resumo`);
  if (!res.success) return;
  const d = res.data;
  document.getElementById('stat-urgente').textContent = d.alta_prioridade;
  document.getElementById('stat-concluidas').textContent = d.concluidas;
  document.getElementById('stat-total').textContent = d.total;
  document.getElementById('badge-all').textContent = d.total;
  document.getElementById('badge-pendente').textContent = d.pendentes;
  document.getElementById('badge-em_andamento').textContent = d.em_andamento;
  document.getElementById('badge-concluida').textContent = d.concluidas;
}

// ===== Load Tasks =====
async function loadTasks() {
  const loading = document.getElementById('loading');
  const emptyState = document.getElementById('empty-state');
  const taskList = document.getElementById('task-list');

  loading.style.display = 'flex';
  emptyState.style.display = 'none';
  taskList.innerHTML = '';

  const busca = document.getElementById('search-input').value.trim();
  const params = new URLSearchParams();
  if (currentFilter !== 'all') params.set('status', currentFilter);
  if (currentPrioridade)       params.set('prioridade', currentPrioridade);
  if (busca)                   params.set('busca', busca);

  const res = await fetchJSON(`${API}?${params}`);
  loading.style.display = 'none';

  if (!res.success) {
    showToast('Erro ao carregar tarefas', 'error');
    return;
  }

  if (res.data.length === 0) {
    emptyState.style.display = 'flex';
    return;
  }

  res.data.forEach(task => {
    taskList.appendChild(createTaskCard(task));
  });

  await loadStats();
}

// ===== Create Card =====
const statusLabels    = { pendente: '⏳ Pendente', em_andamento: '🔄 Em Andamento', concluida: '✅ Concluída' };
const prioridadeLabel = { alta: '🔴 Alta', media: '🟡 Média', baixa: '🟢 Baixa' };

function formatDate(str) {
  if (!str) return '';
  const d = new Date(str);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function createTaskCard(task) {
  const div = document.createElement('div');
  div.className = `task-card ${task.status}`;
  div.dataset.id = task.id;

  div.innerHTML = `
    <div class="task-check ${task.status === 'concluida' ? 'checked' : ''}" title="Marcar como concluída">
      ${task.status === 'concluida' ? '✓' : ''}
    </div>
    <div class="task-content">
      <div class="task-titulo">${escapeHtml(task.titulo)}</div>
      ${task.descricao ? `<div class="task-descricao">${escapeHtml(task.descricao)}</div>` : ''}
      <div class="task-meta">
        <span class="tag tag-status-${task.status}">${statusLabels[task.status]}</span>
        <span class="tag tag-prio-${task.prioridade}">${prioridadeLabel[task.prioridade]}</span>
        <span class="task-date">${formatDate(task.criado_em)}</span>
      </div>
    </div>
    <div class="task-actions">
      <button class="btn-icon edit" title="Editar" data-action="edit">✏️</button>
      <button class="btn-icon delete" title="Excluir" data-action="delete">🗑️</button>
    </div>
  `;

  div.querySelector('.task-check').addEventListener('click', () => toggleStatus(task));
  div.querySelector('[data-action="edit"]').addEventListener('click', () => openEditModal(task));
  div.querySelector('[data-action="delete"]').addEventListener('click', () => confirmDelete(task.id));

  return div;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

// ===== Toggle Status =====
async function toggleStatus(task) {
  const newStatus = task.status === 'concluida' ? 'pendente' : 'concluida';
  const res = await fetchJSON(`${API}/${task.id}`, {
    method: 'PUT',
    body: JSON.stringify({ status: newStatus })
  });
  if (res.success) {
    showToast(newStatus === 'concluida' ? 'Tarefa concluída!' : 'Tarefa reaberta!');
    loadTasks();
  } else {
    showToast(res.message || 'Erro ao atualizar', 'error');
  }
}

// ===== Modal =====
function openModal(title = 'Nova Tarefa') {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-overlay').style.display = 'flex';
  document.getElementById('input-titulo').focus();
}

function closeModal() {
  document.getElementById('modal-overlay').style.display = 'none';
  document.getElementById('task-form').reset();
  document.getElementById('task-id').value = '';
  document.getElementById('btn-salvar').textContent = 'Salvar Tarefa';
}

function openEditModal(task) {
  document.getElementById('task-id').value = task.id;
  document.getElementById('input-titulo').value = task.titulo;
  document.getElementById('input-descricao').value = task.descricao || '';
  document.getElementById('input-status').value = task.status;
  document.getElementById('input-prioridade').value = task.prioridade;
  document.getElementById('btn-salvar').textContent = 'Atualizar Tarefa';
  openModal('Editar Tarefa');
}

// ===== Submit Form =====
document.getElementById('task-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('task-id').value;
  const body = {
    titulo:     document.getElementById('input-titulo').value,
    descricao:  document.getElementById('input-descricao').value,
    status:     document.getElementById('input-status').value,
    prioridade: document.getElementById('input-prioridade').value
  };

  const btn = document.getElementById('btn-salvar');
  btn.disabled = true;
  btn.textContent = 'Salvando...';

  const res = id
    ? await fetchJSON(`${API}/${id}`, { method: 'PUT',  body: JSON.stringify(body) })
    : await fetchJSON(API,            { method: 'POST', body: JSON.stringify(body) });

  btn.disabled = false;
  btn.textContent = id ? 'Atualizar Tarefa' : 'Salvar Tarefa';

  if (res.success) {
    showToast(res.message);
    closeModal();
    loadTasks();
  } else {
    showToast(res.message || 'Erro ao salvar', 'error');
  }
});

// ===== Delete =====
function confirmDelete(id) {
  deleteTargetId = id;
  document.getElementById('confirm-overlay').style.display = 'flex';
}

document.getElementById('btn-confirm-delete').addEventListener('click', async () => {
  if (!deleteTargetId) return;
  const res = await fetchJSON(`${API}/${deleteTargetId}`, { method: 'DELETE' });
  document.getElementById('confirm-overlay').style.display = 'none';
  deleteTargetId = null;
  if (res.success) {
    showToast(res.message);
    loadTasks();
  } else {
    showToast(res.message || 'Erro ao excluir', 'error');
  }
});

document.getElementById('btn-confirm-cancel').addEventListener('click', () => {
  document.getElementById('confirm-overlay').style.display = 'none';
  deleteTargetId = null;
});

// ===== Navigation / Filters =====
document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    const titles = {
      all: 'Todas as Tarefas',
      pendente: 'Tarefas Pendentes',
      em_andamento: 'Em Andamento',
      concluida: 'Concluídas'
    };
    document.getElementById('page-title').textContent = titles[currentFilter];
    loadTasks();
  });
});

document.querySelectorAll('.filter-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    currentPrioridade = chip.dataset.prioridade;
    loadTasks();
  });
});

document.getElementById('search-input').addEventListener('input', () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(loadTasks, 350);
});

// ===== Buttons =====
document.getElementById('btn-nova-tarefa').addEventListener('click', () => openModal());
document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('btn-cancelar').addEventListener('click', closeModal);

document.getElementById('modal-overlay').addEventListener('click', (e) => {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
});

// ===== Init =====
loadTasks();
