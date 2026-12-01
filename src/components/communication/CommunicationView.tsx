import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  CheckSquare,
  Square,
  Plus,
  Clock,
  User,
  AlertCircle,
  CheckCircle2,
  Calendar
} from 'lucide-react';
import { ProductionTask, UserProfile } from '../../types';
import { communicationService } from '../../services/communicationService';
import { useSync } from '../../contexts/SyncContext';

interface CommunicationViewProps {
  currentUser: UserProfile | null;
}

export const CommunicationView: React.FC<CommunicationViewProps> = ({ currentUser }) => {
  const { syncTick, triggerSync } = useSync();
  const [tasks, setTasks] = useState<ProductionTask[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal new task
  const [modalOpen, setModalOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskPriority, setTaskPriority] = useState<'baixa' | 'normal' | 'alta' | 'urgente'>('normal');
  const [taskSector, setTaskSector] = useState<'confeitaria' | 'papelaria' | 'ambos'>('ambos');
  const [taskDeadline, setTaskDeadline] = useState('');

  const loadTasks = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await communicationService.getTasks();
      setTasks(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks(syncTick > 0);
  }, [syncTick]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    await communicationService.saveTask({
      title: taskTitle.trim(),
      description: taskDesc.trim(),
      assigned_to: taskAssignee.trim() || undefined,
      priority: taskPriority,
      sector: taskSector,
      deadline: taskDeadline || undefined,
      status: 'pendente',
      created_by: currentUser?.id,
    });

    setModalOpen(false);
    setTaskTitle('');
    setTaskDesc('');
    setTaskAssignee('');
    triggerSync();
    loadTasks(true);
  };

  const handleToggleTaskStatus = async (task: ProductionTask) => {
    const newStatus = task.status === 'concluida' ? 'pendente' : 'concluida';
    await communicationService.saveTask({
      id: task.id,
      status: newStatus,
    });
    triggerSync();
    loadTasks(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-grafite tracking-tight flex items-center space-x-2">
            <MessageSquare className="w-6 h-6 text-lavanda" />
            <span>Tarefas & Comunicação Geral</span>
          </h2>
          <p className="text-xs text-grafite-muted">
            Quadro de tarefas operacionais avulsas, compras, manutenções e recados entre setores.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-lavanda hover:bg-lavanda-dark text-white text-xs font-semibold shadow-card"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Tarefa</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs text-grafite-muted">Carregando tarefas...</div>
      ) : tasks.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-creme-dark shadow-soft">
          <p className="text-sm font-bold text-grafite">Nenhuma tarefa avulsa pendente</p>
          <p className="text-xs text-grafite-muted mt-1">Crie tarefas internas da equipe quando necessário.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tasks.map((task) => {
            const isCompleted = task.status === 'concluida';

            return (
              <div
                key={task.id}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                  isCompleted
                    ? 'bg-creme-light/50 border-creme-dark opacity-75'
                    : 'bg-white border-creme-dark shadow-soft hover:shadow-card'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between mb-2">
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        task.priority === 'urgente'
                          ? 'bg-rose-faint text-rose-dark'
                          : 'bg-creme text-grafite-muted'
                      }`}
                    >
                      {task.priority}
                    </span>
                    <span className="text-[10px] text-grafite-muted capitalize">{task.sector}</span>
                  </div>

                  <h3 className={`font-bold text-sm text-grafite ${isCompleted ? 'line-through' : ''}`}>
                    {task.title}
                  </h3>

                  {task.description && (
                    <p className="text-xs text-grafite-light mt-1.5 whitespace-pre-wrap">{task.description}</p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-creme-dark flex items-center justify-between text-xs">
                  <span className="text-[11px] text-grafite-muted">
                    {task.assigned_to ? `Resp: ${task.assigned_to}` : 'Equipe'}
                  </span>

                  <button
                    onClick={() => handleToggleTaskStatus(task)}
                    className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg font-semibold text-xs transition-all ${
                      isCompleted
                        ? 'bg-verde-faint text-verde-dark'
                        : 'bg-creme text-grafite hover:bg-creme-dark'
                    }`}
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>{isCompleted ? 'Concluída' : 'Marcar Concluída'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Nova Tarefa */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-grafite/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-dropdown border border-creme-dark animate-in fade-in">
            <h3 className="font-serif text-lg font-bold text-grafite mb-1">Nova Tarefa Operacional</h3>
            <p className="text-xs text-grafite-muted mb-4">Cadastre uma tarefa avulsa para a confeitaria ou papelaria</p>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">Título da Tarefa *</label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Ex: Comprar papel fotográfico glossy 230g"
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">Descrição Detalhada</label>
                <textarea
                  rows={2}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Instruções ou observações adicionais..."
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Responsável</label>
                  <input
                    type="text"
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                    placeholder="Nome do colaborador"
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Prioridade</label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
                  >
                    <option value="normal">Normal</option>
                    <option value="baixa">Baixa</option>
                    <option value="alta">Alta</option>
                    <option value="urgente">Urgente</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-2 text-xs font-semibold text-grafite-muted"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-lavanda hover:bg-lavanda-dark text-white text-xs font-semibold shadow-card"
                >
                  Salvar Tarefa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
