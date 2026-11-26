import React, { useState, useEffect } from 'react';
import {
  Palette,
  Plus,
  Filter,
  Clock,
  Calendar,
  CheckCircle2,
  Send,
  Download,
  Upload,
  AlertCircle,
  Eye,
  CheckSquare,
  Sparkles,
  ArrowRight,
  Package,
  User,
  Scissors,
  Camera,
  Cake as CakeIcon,
  Maximize2,
  ExternalLink,
  X,
  Square,
  Check
} from 'lucide-react';
import { PaperworkDemand, PaperworkStatus, UserProfile } from '../../types';
import { stationeryService } from '../../services/stationeryService';

interface StationeryKanbanViewProps {
  onOpenOrder: (orderId: string) => void;
  currentUser: UserProfile | null;
}

export const KANBAN_COLUMNS: { id: PaperworkStatus; title: string; color: string }[] = [
  { id: 'aguardando_arte', title: 'Aguardando Arte', color: 'border-t-amber-400' },
  { id: 'criando_arte', title: 'Criando Arte', color: 'border-t-blue-400' },
  { id: 'aguardando_aprovacao', title: 'Aguardando Aprovação', color: 'border-t-indigo-400' },
  { id: 'arte_aprovada', title: 'Arte Aprovada', color: 'border-t-emerald-400' },
  { id: 'impressao', title: 'Impressão', color: 'border-t-purple-400' },
  { id: 'corte', title: 'Corte', color: 'border-t-rose-400' },
  { id: 'montagem', title: 'Montagem', color: 'border-t-pink-400' },
  { id: 'conferencia', title: 'Conferência', color: 'border-t-teal-400' },
  { id: 'kit_separado', title: 'Kit Separado', color: 'border-t-cyan-400' },
  { id: 'pronto_envio', title: 'Pronto p/ Envio', color: 'border-t-lime-500' },
  { id: 'enviado', title: 'Enviado', color: 'border-t-green-500' },
  { id: 'recebido_confeitaria', title: 'Recebido Confeitaria', color: 'border-t-emerald-600' },
];

export const StationeryKanbanView: React.FC<StationeryKanbanViewProps> = ({
  onOpenOrder,
  currentUser,
}) => {
  const [demands, setDemands] = useState<PaperworkDemand[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedDemandId, setDraggedDemandId] = useState<string | null>(null);
  const [selectedDemandForQuantity, setSelectedDemandForQuantity] = useState<PaperworkDemand | null>(null);
  const [producedInput, setProducedInput] = useState<number>(0);
  const [separatedInput, setSeparatedInput] = useState<number>(0);
  const [selectedResponsibleFilter, setSelectedResponsibleFilter] = useState<'todos' | 'Lívia' | 'outros'>('todos');
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // Manual Demand Modal State
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualQty, setManualQty] = useState(1);
  const [manualPaper, setManualPaper] = useState('Offset 180g');
  const [manualNotes, setManualNotes] = useState('');
  const [manualResponsible, setManualResponsible] = useState('Lívia');

  const loadDemands = async () => {
    setLoading(true);
    const res = await stationeryService.getDemands();
    setDemands(res.data);
    setLoading(false);
  };

  useEffect(() => {
    loadDemands();
  }, []);

  // HTML5 Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    setDraggedDemandId(id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: PaperworkStatus) => {
    e.preventDefault();
    const demandId = e.dataTransfer.getData('text/plain') || draggedDemandId;
    if (!demandId) return;

    // Optimistic update
    setDemands((prev) =>
      prev.map((d) => (d.id === demandId ? { ...d, status: targetStatus } : d))
    );

    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
    await stationeryService.updateStatus(demandId, targetStatus, userProfile);
    setDraggedDemandId(null);
    loadDemands();
  };

  // Mobile Select Status Handler
  const handleStatusChange = async (demandId: string, newStatus: PaperworkStatus) => {
    setDemands((prev) =>
      prev.map((d) => (d.id === demandId ? { ...d, status: newStatus } : d))
    );
    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
    await stationeryService.updateStatus(demandId, newStatus, userProfile);
    loadDemands();
  };

  // Save Partial Quantity Progress
  const handleSaveQuantity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDemandForQuantity) return;

    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
    await stationeryService.updateQuantities(
      selectedDemandForQuantity.id,
      producedInput,
      separatedInput,
      userProfile
    );

    setSelectedDemandForQuantity(null);
    loadDemands();
  };

  // Toggle individual task in paperwork demand checklist
  const handleToggleDemandTask = async (demandId: string, taskIndex: number) => {
    const demand = demands.find((d) => d.id === demandId);
    if (!demand || !demand.checklist) return;

    const updatedChecklist = [...demand.checklist];
    updatedChecklist[taskIndex].done = !updatedChecklist[taskIndex].done;

    // Optimistic update
    setDemands((prev) =>
      prev.map((d) => (d.id === demandId ? { ...d, checklist: updatedChecklist } : d))
    );

    // If all tasks done, advance status to pronto_envio
    const allDone = updatedChecklist.every((t) => t.done);
    if (allDone && demand.status !== 'pronto_envio' && demand.status !== 'recebido_confeitaria') {
      handleStatusChange(demandId, 'pronto_envio');
    }

    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
    await stationeryService.updateChecklist(demandId, updatedChecklist, userProfile);
  };

  // Complete all tasks and mark theme as done
  const handleCompleteAllTasks = async (demandId: string) => {
    const demand = demands.find((d) => d.id === demandId);
    if (!demand || !demand.checklist) return;

    const updatedChecklist = demand.checklist.map((t) => ({ ...t, done: true }));

    // Optimistic update
    setDemands((prev) =>
      prev.map((d) =>
        d.id === demandId ? { ...d, checklist: updatedChecklist, status: 'pronto_envio' } : d
      )
    );

    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
    await stationeryService.updateChecklist(demandId, updatedChecklist, userProfile);
    await stationeryService.updateStatus(demandId, 'pronto_envio', userProfile);
    loadDemands();
  };

  // Save Manual Demand
  const handleSaveManualDemand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;

    const firstOrderId = demands[0]?.order_id || '00000000-0000-0000-0000-000000000000';
    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;

    await stationeryService.createManualDemand(
      {
        order_id: firstOrderId,
        title: manualTitle.trim(),
        element_type: 'manual',
        quantity: manualQty,
        paper_type: manualPaper,
        notes: manualNotes,
        assigned_to: manualResponsible,
      },
      userProfile
    );

    setManualModalOpen(false);
    setManualTitle('');
    setManualQty(1);
    setManualNotes('');
    loadDemands();
  };

  const isLiviaDemand = (d: PaperworkDemand) => {
    const assigned = (d.assigned_to || 'Lívia').toLowerCase();
    return assigned.includes('livia') || assigned.includes('lívia');
  };

  const liviaCount = demands.filter(isLiviaDemand).length;
  const outrosCount = demands.filter((d) => !isLiviaDemand(d)).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-grafite tracking-tight flex items-center space-x-2">
            <Palette className="w-6 h-6 text-lavanda" />
            <span>Painel da Papelaria & Quadro de Produção</span>
          </h2>
          <p className="text-xs text-grafite-muted">
            Demandas geradas automaticamente a partir dos bolos e encomendas para a equipe de papelaria.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setManualModalOpen(true)}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-lavanda hover:bg-lavanda-dark text-white text-xs font-semibold shadow-card transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Demanda Avulsa</span>
          </button>
        </div>
      </div>

      {/* Filter by Responsible */}
      <div className="flex flex-wrap items-center gap-2 p-3 bg-white rounded-2xl border border-creme-dark shadow-soft">
        <span className="text-xs font-bold text-grafite flex items-center space-x-1 mr-2">
          <Filter className="w-3.5 h-3.5 text-lavanda" />
          <span>Responsável:</span>
        </span>
        <button
          onClick={() => setSelectedResponsibleFilter('todos')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
            selectedResponsibleFilter === 'todos'
              ? 'bg-grafite text-white shadow-xs'
              : 'bg-creme text-grafite hover:bg-creme-dark'
          }`}
        >
          Todos ({demands.length})
        </button>
        <button
          onClick={() => setSelectedResponsibleFilter('Lívia')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
            selectedResponsibleFilter === 'Lívia'
              ? 'bg-lavanda text-white shadow-card'
              : 'bg-lavanda-faint text-lavanda-dark hover:bg-lavanda-faint/80 border border-lavanda/30'
          }`}
        >
          <span>🌸 Apenas Lívia ({liviaCount})</span>
        </button>
        <button
          onClick={() => setSelectedResponsibleFilter('outros')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
            selectedResponsibleFilter === 'outros'
              ? 'bg-grafite text-white shadow-xs'
              : 'bg-creme text-grafite hover:bg-creme-dark'
          }`}
        >
          Outros ({outrosCount})
        </button>
      </div>

      {/* Kanban Board Container */}
      {loading ? (
        <div className="py-20 text-center text-xs text-grafite-muted">Carregando quadro da papelaria...</div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-6 select-none min-h-[600px]">
          {KANBAN_COLUMNS.map((col) => {
            let columnDemands = demands.filter((d) => d.status === col.id);

            if (selectedResponsibleFilter === 'Lívia') {
              columnDemands = columnDemands.filter(isLiviaDemand);
            } else if (selectedResponsibleFilter === 'outros') {
              columnDemands = columnDemands.filter((d) => !isLiviaDemand(d));
            }

            return (
              <div
                key={col.id}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, col.id)}
                className={`w-80 shrink-0 bg-white rounded-2xl border border-creme-dark flex flex-col border-t-4 ${col.color} shadow-soft`}
              >
                {/* Column Header */}
                <div className="p-3 border-b border-creme-dark flex items-center justify-between bg-creme-light/40">
                  <h3 className="font-bold text-xs text-grafite">{col.title}</h3>
                  <span className="w-5 h-5 rounded-full bg-creme-dark text-grafite text-[10px] font-bold flex items-center justify-center">
                    {columnDemands.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="p-2 space-y-2.5 flex-1 overflow-y-auto max-h-[72vh]">
                  {columnDemands.length === 0 ? (
                    <div className="h-28 flex items-center justify-center border border-dashed border-creme-dark/60 rounded-xl text-[11px] text-grafite-muted/60">
                      Solte aqui
                    </div>
                  ) : (
                    columnDemands.map((demand) => {
                      const isComplete = demand.produced_quantity >= demand.quantity;
                      const modelPhoto =
                        demand.cake_info?.model_photo ||
                        demand.art_urls?.[0] ||
                        demand.order?.reference_images?.[0] ||
                        'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80';

                      return (
                        <div
                          key={demand.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, demand.id)}
                          className="p-3.5 bg-creme-light rounded-2xl border border-creme-dark hover:border-lavanda shadow-sm hover:shadow-card transition-all cursor-grab active:cursor-grabbing space-y-2.5 group"
                        >
                          {/* Order Ref, Responsible & Priority */}
                          <div className="flex items-center justify-between text-[10px]">
                            <div className="flex items-center space-x-1.5">
                              <button
                                onClick={() => demand.order_id && onOpenOrder(demand.order_id)}
                                className="font-mono font-bold text-rose hover:underline"
                              >
                                #{demand.order?.order_number || 'Pedido'}
                              </button>
                              <span className="px-2 py-0.5 rounded-full font-bold text-[9px] bg-lavanda-faint text-lavanda-dark border border-lavanda/30 flex items-center space-x-1">
                                <span>🌸 {demand.assigned_to || 'Lívia'}</span>
                              </span>
                            </div>
                            <span
                              className={`px-1.5 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                                demand.priority === 'urgente'
                                  ? 'bg-rose-faint text-rose-dark'
                                  : 'bg-white text-grafite-muted'
                              }`}
                            >
                              {demand.priority}
                            </span>
                          </div>

                          {/* Foto do Modelo do Bolo */}
                          {modelPhoto && (
                            <div
                              onClick={() => setZoomedImage(modelPhoto)}
                              className="relative aspect-video rounded-xl overflow-hidden border border-lavanda/30 bg-creme cursor-pointer group shadow-xs"
                              title="Clique para ampliar o modelo do bolo"
                            >
                              <img
                                src={modelPhoto}
                                alt="Modelo do Bolo"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src =
                                    'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80';
                                }}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                              <div className="absolute inset-0 bg-grafite/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="p-1.5 bg-white text-grafite rounded-lg text-[10px] font-bold flex items-center space-x-1">
                                  <Maximize2 className="w-3 h-3 text-rose" />
                                  <span>Ver Modelo</span>
                                </span>
                              </div>
                              <span className="absolute bottom-1 left-1 bg-grafite/80 text-white text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center space-x-1">
                                <Camera className="w-2.5 h-2.5 text-rose" />
                                <span>Modelo do Bolo</span>
                              </span>
                            </div>
                          )}

                          {/* Demand Title */}
                          <h4 className="text-xs font-bold text-grafite line-clamp-2 leading-tight">
                            {demand.title}
                          </h4>

                          {/* Customer & Theme info */}
                          {demand.order && (
                            <p className="text-[11px] text-grafite-muted line-clamp-1">
                              {demand.order.customer_name} • <b>{demand.order.theme}</b>
                            </p>
                          )}

                          {/* Detalhes do Bolo */}
                          <div className="p-2 bg-white/90 rounded-xl border border-creme-dark text-[10px] space-y-0.5">
                            <p className="font-bold text-grafite flex items-center space-x-1">
                              <CakeIcon className="w-3 h-3 text-rose" />
                              <span>
                                {demand.cake_info?.cake_type || 'Bolo Decorado em Chantininho'} ({demand.cake_info?.weight_kg || '3.5'}kg)
                              </span>
                            </p>
                            <p className="text-lavanda-dark font-semibold">
                              Inscrição: "{demand.cake_info?.name_and_age || demand.order?.birthday_person || 'Clara 5 Anos'}"
                            </p>
                          </div>

                          {/* O que a Lívia precisa fazer */}
                          <div className="p-2.5 bg-lavanda-faint/60 rounded-xl border border-lavanda/30 text-xs">
                            <span className="font-bold text-lavanda-dark text-[10px] uppercase block mb-1 flex items-center space-x-1">
                              <Scissors className="w-3 h-3 text-lavanda" />
                              <span>O que a {demand.assigned_to || 'Lívia'} precisa fazer:</span>
                            </span>
                            <p className="text-grafite text-[11px] leading-relaxed whitespace-pre-wrap">
                              {demand.notes ||
                                demand.cake_info?.instructions ||
                                'Fazer topo em 3 camadas com borboletas 3D vazadas e nome Clara em lamicote dourado. Cores rosé e lavanda para combinar com o bolo.'}
                            </p>
                          </div>

                          {/* CHECKLIST DE TAREFAS DA PAPELARIA (ORGANIZAÇÃO PASSO A PASSO) */}
                          <div className="p-2.5 bg-white rounded-xl border border-creme-dark space-y-2 shadow-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-grafite uppercase tracking-wider flex items-center space-x-1">
                                <CheckSquare className="w-3.5 h-3.5 text-lavanda" />
                                <span>
                                  Tarefas ({demand.checklist?.filter((t) => t.done).length || 0}/
                                  {demand.checklist?.length || 0})
                                </span>
                              </span>
                              <span className="text-[9px] font-bold text-lavanda-dark">
                                {Math.round(
                                  ((demand.checklist?.filter((t) => t.done).length || 0) /
                                    (demand.checklist?.length || 1)) *
                                    100
                                )}
                                % feito
                              </span>
                            </div>

                            {/* Barra de Progresso */}
                            <div className="w-full bg-creme-dark/60 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-lavanda h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${Math.round(
                                    ((demand.checklist?.filter((t) => t.done).length || 0) /
                                      (demand.checklist?.length || 1)) *
                                      100
                                  )}%`,
                                }}
                              />
                            </div>

                            {/* Lista de Tarefas Interativas */}
                            <div className="space-y-1 pt-1 max-h-48 overflow-y-auto">
                              {demand.checklist?.map((task, tIdx) => (
                                <button
                                  key={task.id || tIdx}
                                  type="button"
                                  onClick={() => handleToggleDemandTask(demand.id, tIdx)}
                                  className={`w-full flex items-start space-x-2 p-1.5 rounded-lg text-left text-[11px] transition-all ${
                                    task.done
                                      ? 'bg-verde-faint/60 text-verde-dark'
                                      : 'bg-creme-light/60 hover:bg-creme text-grafite'
                                  }`}
                                >
                                  <span className="mt-0.5 shrink-0">
                                    {task.done ? (
                                      <CheckSquare className="w-3.5 h-3.5 text-verde" />
                                    ) : (
                                      <Square className="w-3.5 h-3.5 text-grafite-muted" />
                                    )}
                                  </span>
                                  <span
                                    className={`leading-tight ${
                                      task.done ? 'line-through opacity-75' : 'font-medium'
                                    }`}
                                  >
                                    {task.title}
                                  </span>
                                </button>
                              ))}
                            </div>

                            {/* Botão de Ação / Conclusão de Tema */}
                            {demand.checklist && demand.checklist.every((t) => t.done) ? (
                              <div className="pt-1 flex items-center justify-center space-x-1 text-verde-dark bg-verde-faint py-1 px-2 rounded-lg font-bold text-[10px] border border-verde/30">
                                <CheckCircle2 className="w-3.5 h-3.5 text-verde" />
                                <span>✓ Tema e Demanda Concluídos!</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleCompleteAllTasks(demand.id)}
                                className="w-full mt-1 py-1.5 px-2 rounded-xl bg-lavanda-faint hover:bg-lavanda text-lavanda-dark hover:text-white font-bold text-[10px] flex items-center justify-center space-x-1.5 transition-all shadow-xs"
                              >
                                <Check className="w-3 h-3" />
                                <span>Marcar Tema como Feito / Concluído</span>
                              </button>
                            )}
                          </div>

                          {/* Tags de Prazo e Papel */}
                          <div className="text-[10px] text-grafite-light space-y-0.5">
                            {demand.paper_type && (
                              <p className="truncate">
                                <b>Papel:</b> {demand.paper_type}
                              </p>
                            )}
                            <p className="text-rose-dark font-medium flex items-center space-x-1">
                              <Clock className="w-3 h-3" />
                              <span>Entrega Confeitaria: {demand.delivery_to_kitchen_time || '12:00'}</span>
                            </p>
                          </div>

                          {/* Quantities & Partial Production Button */}
                          <div className="pt-2 border-t border-creme-dark flex items-center justify-between">
                            <button
                              onClick={() => {
                                setSelectedDemandForQuantity(demand);
                                setProducedInput(demand.produced_quantity || 0);
                                setSeparatedInput(demand.separated_quantity || 0);
                              }}
                              className="text-[10px] font-bold text-lavanda-dark hover:underline flex items-center space-x-1"
                              title="Registrar Produção Parcial"
                            >
                              <Package className="w-3 h-3" />
                              <span>
                                {demand.produced_quantity}/{demand.quantity} produzidos
                              </span>
                            </button>

                            {isComplete && (
                              <span className="text-verde font-bold text-[10px] flex items-center space-x-0.5">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Pronto</span>
                              </span>
                            )}
                          </div>

                          {/* Mobile status select */}
                          <div className="lg:hidden pt-2 border-t border-creme-dark">
                            <label className="text-[9px] text-grafite-muted block mb-0.5">Mover etapa:</label>
                            <select
                              value={demand.status}
                              onChange={(e) => handleStatusChange(demand.id, e.target.value as PaperworkStatus)}
                              className="w-full text-[10px] p-1 rounded-lg border border-creme-dark bg-white font-medium"
                            >
                              {KANBAN_COLUMNS.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.title}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Atualizar Quantidades Produzidas / Separadas */}
      {selectedDemandForQuantity && (
        <div className="fixed inset-0 z-50 bg-grafite/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-dropdown border border-creme-dark animate-in fade-in">
            <h3 className="font-serif text-base font-bold text-grafite mb-1">
              Registro de Produção Parcial
            </h3>
            <p className="text-xs text-grafite-muted mb-4">{selectedDemandForQuantity.title}</p>

            <form onSubmit={handleSaveQuantity} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">
                  Quantidade Produzida (Total: {selectedDemandForQuantity.quantity})
                </label>
                <input
                  type="number"
                  min="0"
                  max={selectedDemandForQuantity.quantity}
                  value={producedInput}
                  onChange={(e) => setProducedInput(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">
                  Quantidade Separada p/ Confeitaria
                </label>
                <input
                  type="number"
                  min="0"
                  max={selectedDemandForQuantity.quantity}
                  value={separatedInput}
                  onChange={(e) => setSeparatedInput(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark text-xs font-bold"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedDemandForQuantity(null)}
                  className="px-4 py-2 rounded-xl border border-creme-dark text-xs font-semibold hover:bg-creme"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-lavanda text-white text-xs font-semibold hover:bg-lavanda-dark"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Demanda Avulsa */}
      {manualModalOpen && (
        <div className="fixed inset-0 z-50 bg-grafite/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-dropdown border border-creme-dark animate-in fade-in">
            <h3 className="font-serif text-base font-bold text-grafite mb-1">
              Cadastrar Demanda Avulsa de Papelaria
            </h3>
            <p className="text-xs text-grafite-muted mb-4">
              Crie demandas de itens de papelaria sob demanda não vinculadas a produtos tabelados.
            </p>

            <form onSubmit={handleSaveManualDemand} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">Título do Elemento</label>
                <input
                  type="text"
                  required
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="Ex: Topo de Bolo Especial, Caixinhas Milk, Tags Extras..."
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Quantidade</label>
                  <input
                    type="number"
                    min="1"
                    value={manualQty}
                    onChange={(e) => setManualQty(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Responsável</label>
                  <input
                    type="text"
                    value={manualResponsible}
                    onChange={(e) => setManualResponsible(e.target.value)}
                    placeholder="Lívia"
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">Tipo de Papel</label>
                <input
                  type="text"
                  value={manualPaper}
                  onChange={(e) => setManualPaper(e.target.value)}
                  placeholder="Offset 180g, Color Plus 180g, Lamicote..."
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">O que precisa ser feito (Instruções)</label>
                <textarea
                  rows={3}
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  placeholder="Instruções de corte, cores, camadas, acabamentos..."
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark text-xs"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setManualModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-creme-dark text-xs font-semibold hover:bg-creme"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-lavanda text-white text-xs font-semibold hover:bg-lavanda-dark"
                >
                  Criar Demanda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox / Zoom Modal for Cake Model Photo */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-60 bg-grafite/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setZoomedImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-transparent flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={zoomedImage}
              alt="Modelo do Bolo Ampliado"
              className="max-w-full max-h-[82vh] object-contain rounded-2xl shadow-2xl border-2 border-white/20"
            />
            <div className="mt-3 flex items-center space-x-3">
              <a
                href={zoomedImage}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-white/20 text-white text-xs font-semibold hover:bg-white/30 backdrop-blur-sm flex items-center space-x-1.5 transition-all"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Abrir em Nova Aba</span>
              </a>
              <button
                onClick={() => setZoomedImage(null)}
                className="px-4 py-2 rounded-xl bg-lavanda text-white text-xs font-semibold hover:bg-lavanda-dark transition-all shadow-md"
              >
                Fechar Visualização
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
