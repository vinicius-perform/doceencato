import React, { useState, useEffect, useMemo } from 'react';
import {
  Palette,
  Plus,
  Filter,
  Clock,
  Calendar,
  CheckCircle2,
  Send,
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
  Check,
  Search,
  Trash2,
  Edit2,
  Layers,
  FileText,
  AlertTriangle,
  Upload,
  Image as ImageIcon
} from 'lucide-react';
import { PaperworkDemand, PaperworkStatus, PaperworkChecklistItem, UserProfile, Order } from '../../types';
import { stationeryService } from '../../services/stationeryService';
import { orderService } from '../../services/orderService';
import { storageService } from '../../services/storageService';
import { useSync } from '../../contexts/SyncContext';
import { StationeryMaterialsPanel } from './StationeryMaterialsPanel';

interface StationeryKanbanViewProps {
  onOpenOrder: (orderId: string) => void;
  currentUser: UserProfile | null;
}

export const PAPERWORK_STATUS_CONFIG: Record<
  PaperworkStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  aguardando_arte: { label: 'Aguardando Arte', bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
  criando_arte: { label: 'Criando Arte', bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200' },
  aguardando_aprovacao: { label: 'Aguardando Aprovação', bg: 'bg-indigo-50', text: 'text-indigo-800', border: 'border-indigo-200' },
  arte_aprovada: { label: 'Arte Aprovada', bg: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-200' },
  impressao: { label: 'Impressão', bg: 'bg-purple-50', text: 'text-purple-800', border: 'border-purple-200' },
  corte: { label: 'Corte e Vinco', bg: 'bg-rose-50', text: 'text-rose-800', border: 'border-rose-200' },
  montagem: { label: 'Montagem 3D', bg: 'bg-pink-50', text: 'text-pink-800', border: 'border-pink-200' },
  conferencia: { label: 'Conferência', bg: 'bg-teal-50', text: 'text-teal-800', border: 'border-teal-200' },
  kit_separado: { label: 'Kit Separado', bg: 'bg-cyan-50', text: 'text-cyan-800', border: 'border-cyan-200' },
  pronto_envio: { label: 'Pronto p/ Envio', bg: 'bg-lime-50', text: 'text-lime-800', border: 'border-lime-200' },
  enviado: { label: 'Enviado', bg: 'bg-green-50', text: 'text-green-800', border: 'border-green-200' },
  recebido_confeitaria: { label: 'Entregue à Confeitaria', bg: 'bg-emerald-100', text: 'text-emerald-900', border: 'border-emerald-300' },
};

export const StationeryKanbanView: React.FC<StationeryKanbanViewProps> = ({
  onOpenOrder,
  currentUser,
}) => {
  const { syncTick, triggerSync } = useSync();
  const [activeSection, setActiveSection] = useState<'demandas' | 'materiais'>('demandas');
  const [demands, setDemands] = useState<PaperworkDemand[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [periodFilter, setPeriodFilter] = useState<'todos' | 'hoje' | 'semana' | 'pendentes' | 'concluidas'>('pendentes');
  const [responsibleFilter, setResponsibleFilter] = useState<'todos' | 'Lívia' | 'Nathalia' | 'outros'>('todos');
  const [sortOrder, setSortOrder] = useState<'oldest' | 'newest' | 'last_updated'>('oldest');
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // Demand Modal State (Create or Edit)
  const [demandModalOpen, setDemandModalOpen] = useState(false);
  const [editingDemandId, setEditingDemandId] = useState<string | null>(null);
  const [formIsStandalone, setFormIsStandalone] = useState(true);
  const [formOrderId, setFormOrderId] = useState('');
  const [formClient, setFormClient] = useState('');
  const [formTheme, setFormTheme] = useState('');
  const [formDeliveryDate, setFormDeliveryDate] = useState(new Date().toISOString().split('T')[0]);
  const [formDeliveryTime, setFormDeliveryTime] = useState('12:00');
  const [formTitle, setFormTitle] = useState('');
  const [formElementType, setFormElementType] = useState<'topo_bolo' | 'aplique' | 'adesivo' | 'caixinha' | 'manual'>('topo_bolo');
  const [formQty, setFormQty] = useState(1);
  const [formPaper, setFormPaper] = useState('Color Plus 180g + Lamicote');
  const [formPriority, setFormPriority] = useState<'baixa' | 'normal' | 'alta' | 'urgente'>('normal');
  const [formNotes, setFormNotes] = useState('');
  const [formModelPhoto, setFormModelPhoto] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoDragOver, setPhotoDragOver] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null);
  const [showPhotoUrlInput, setShowPhotoUrlInput] = useState(false);
  const [formResponsible, setFormResponsible] = useState('Lívia');
  const [formTasks, setFormTasks] = useState<{ id: string; title: string; done: boolean }[]>([]);
  const [newTaskInput, setNewTaskInput] = useState('');
  const [savingDemand, setSavingDemand] = useState(false);

  // Inline Task Editing State per Demand
  const [inlineNewTask, setInlineNewTask] = useState<{ [demandId: string]: string }>({});
  const [editingTask, setEditingTask] = useState<{ demandId: string; taskId: string; title: string } | null>(null);

  // Partial quantities modal
  const [selectedDemandForQuantity, setSelectedDemandForQuantity] = useState<PaperworkDemand | null>(null);
  const [producedInput, setProducedInput] = useState<number>(0);
  const [separatedInput, setSeparatedInput] = useState<number>(0);

  const loadData = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const [demandsRes, ordersRes] = await Promise.all([
        stationeryService.getDemands(),
        orderService.getOrders({ includeArchived: false }),
      ]);
      if (demandsRes.error) {
        setLoadError(demandsRes.error);
      } else {
        setLoadError(null);
      }
      setDemands(demandsRes.data || []);
      setOrders(ordersRes.data || []);
    } catch (err: any) {
      console.error('Erro ao carregar dados da papelaria:', err);
      setLoadError(err?.message || 'Erro de conexão com o banco.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(syncTick > 0);
  }, [syncTick]);

  // Filter and sort demands
  const filteredDemands = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const nextWeekDate = new Date();
    nextWeekDate.setDate(nextWeekDate.getDate() + 7);
    const nextWeekStr = nextWeekDate.toISOString().split('T')[0];

    return demands.filter((demand) => {
      // 1. Search term filter
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const client = (demand.order?.customer_name || demand.standalone_client || '').toLowerCase();
        const birthdayPerson = (demand.order?.birthday_person || '').toLowerCase();
        const theme = (demand.order?.theme || demand.standalone_theme || '').toLowerCase();
        const title = (demand.title || '').toLowerCase();
        const orderNum = (demand.order?.order_number || '').toLowerCase();
        const notes = (demand.notes || '').toLowerCase();

        const match =
          client.includes(term) ||
          birthdayPerson.includes(term) ||
          theme.includes(term) ||
          title.includes(term) ||
          orderNum.includes(term) ||
          notes.includes(term);

        if (!match) return false;
      }

      // 2. Responsible filter
      if (responsibleFilter !== 'todos') {
        const assigned = (demand.assigned_to || 'Lívia').toLowerCase();
        if (responsibleFilter === 'Lívia' && !assigned.includes('lívia') && !assigned.includes('livia')) {
          return false;
        }
        if (responsibleFilter === 'Nathalia' && !assigned.includes('nathalia')) {
          return false;
        }
        if (
          responsibleFilter === 'outros' &&
          (assigned.includes('lívia') || assigned.includes('livia') || assigned.includes('nathalia'))
        ) {
          return false;
        }
      }

      // 3. Period / Status filter
      const eventDate =
        demand.order?.event_date ||
        (demand as any).event_date ||
        (demand as any).delivery_date ||
        todayStr;
      const orderStatus = (demand.order as any)?.status;
      const isConcluded =
        ['enviado', 'recebido_confeitaria'].includes(demand.status) ||
        orderStatus === 'entregue' ||
        orderStatus === 'cancelado';

      if (periodFilter === 'hoje') {
        return !isConcluded && eventDate === todayStr;
      }
      if (periodFilter === 'semana') {
        return !isConcluded && eventDate >= todayStr && eventDate <= nextWeekStr;
      }
      if (periodFilter === 'pendentes') {
        return !isConcluded;
      }
      if (periodFilter === 'concluidas') {
        return isConcluded;
      }

      return true;
    }).sort((a, b) => {
      if (sortOrder === 'last_updated') {
        const updA = a.updated_at || a.created_at || '';
        const updB = b.updated_at || b.created_at || '';
        return updB.localeCompare(updA);
      }

      const dateA = a.order?.event_date || (a as any).event_date || (a as any).delivery_date || '9999-12-31';
      const dateB = b.order?.event_date || (b as any).event_date || (b as any).delivery_date || '9999-12-31';
      const timeA = a.delivery_to_kitchen_time || '12:00';
      const timeB = b.delivery_to_kitchen_time || '12:00';
      const createdA = a.created_at || '';
      const createdB = b.created_at || '';

      if (sortOrder === 'newest') {
        if (createdA !== createdB) return createdB.localeCompare(createdA);
        if (dateA !== dateB) return dateB.localeCompare(dateA);
        return timeB.localeCompare(timeA);
      }

      // 'oldest': mais antigo ao mais recente
      if (dateA !== dateB) return dateA.localeCompare(dateB);
      if (timeA !== timeB) return timeA.localeCompare(timeB);
      return createdA.localeCompare(createdB);
    });
  }, [demands, searchTerm, periodFilter, responsibleFilter, sortOrder]);

  const { pendingCount, concludedCount } = useMemo(() => {
    let pending = 0;
    let concluded = 0;
    demands.forEach((d) => {
      const ordStatus = (d.order as any)?.status;
      const done =
        ['enviado', 'recebido_confeitaria'].includes(d.status) ||
        ordStatus === 'entregue' ||
        ordStatus === 'cancelado';
      if (done) concluded++;
      else pending++;
    });
    return { pendingCount: pending, concludedCount: concluded };
  }, [demands]);

  // Status Change Handler
  const handleStatusChange = async (demandId: string, newStatus: PaperworkStatus) => {
    setDemands((prev) =>
      prev.map((d) =>
        d.id === demandId ? { ...d, status: newStatus, updated_at: new Date().toISOString() } : d
      )
    );
    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
    await stationeryService.updateStatus(demandId, newStatus, userProfile);
    triggerSync();
  };

  // Toggle individual task in checklist
  const handleToggleTask = async (demandId: string, taskId: string) => {
    const demand = demands.find((d) => d.id === demandId);
    if (!demand || !demand.checklist) return;

    const updatedChecklist = demand.checklist.map((t) =>
      t.id === taskId ? { ...t, done: !t.done } : t
    );

    setDemands((prev) =>
      prev.map((d) =>
        d.id === demandId ? { ...d, checklist: updatedChecklist, updated_at: new Date().toISOString() } : d
      )
    );

    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
    await stationeryService.updateChecklist(demandId, updatedChecklist, userProfile);
    triggerSync();
  };

  // Add inline manual task to demand
  const handleAddInlineTask = async (demandId: string) => {
    const text = (inlineNewTask[demandId] || '').trim();
    if (!text) return;

    const demand = demands.find((d) => d.id === demandId);
    if (!demand) return;

    const newTask: PaperworkChecklistItem = {
      id: `task-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      title: text,
      done: false,
    };

    const updatedChecklist = [...(demand.checklist || []), newTask];

    setDemands((prev) =>
      prev.map((d) =>
        d.id === demandId ? { ...d, checklist: updatedChecklist, updated_at: new Date().toISOString() } : d
      )
    );

    setInlineNewTask((prev) => ({ ...prev, [demandId]: '' }));

    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
    await stationeryService.updateChecklist(demandId, updatedChecklist, userProfile);
    triggerSync();
  };

  // Delete manual task from demand
  const handleDeleteTask = async (demandId: string, taskId: string) => {
    const demand = demands.find((d) => d.id === demandId);
    if (!demand || !demand.checklist) return;

    const updatedChecklist = demand.checklist.filter((t) => t.id !== taskId);

    setDemands((prev) =>
      prev.map((d) =>
        d.id === demandId ? { ...d, checklist: updatedChecklist, updated_at: new Date().toISOString() } : d
      )
    );

    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
    await stationeryService.updateChecklist(demandId, updatedChecklist, userProfile);
    triggerSync();
  };

  // Save edited task title
  const handleSaveEditedTask = async () => {
    if (!editingTask || !editingTask.title.trim()) {
      setEditingTask(null);
      return;
    }

    const { demandId, taskId, title } = editingTask;
    const demand = demands.find((d) => d.id === demandId);
    if (!demand || !demand.checklist) return;

    const updatedChecklist = demand.checklist.map((t) =>
      t.id === taskId ? { ...t, title: title.trim() } : t
    );

    setDemands((prev) =>
      prev.map((d) =>
        d.id === demandId ? { ...d, checklist: updatedChecklist, updated_at: new Date().toISOString() } : d
      )
    );

    setEditingTask(null);

    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
    await stationeryService.updateChecklist(demandId, updatedChecklist, userProfile);
    triggerSync();
  };

  // Open modal to create a new demand
  const handleOpenCreateModal = () => {
    setEditingDemandId(null);
    setFormIsStandalone(true);
    setFormOrderId(orders[0]?.id || '');
    setFormClient('');
    setFormTheme('');
    setFormDeliveryDate(new Date().toISOString().split('T')[0]);
    setFormDeliveryTime('12:00');
    setFormTitle('');
    setFormElementType('topo_bolo');
    setFormQty(1);
    setFormPaper('Color Plus 180g + Lamicote Dourado');
    setFormPriority('normal');
    setFormNotes('');
    setFormModelPhoto('');
    setPhotoUploadError(null);
    setShowPhotoUrlInput(false);
    setFormResponsible(currentUser?.role === 'papelaria' ? 'Lívia' : 'Lívia');
    setFormTasks([
      { id: 't1', title: 'Vetorizar arte no Illustrator / Studio', done: false },
      { id: 't2', title: 'Impressão Color Plus / Fotográfico', done: false },
      { id: 't3', title: 'Corte e vinco das camadas 3D na plotter', done: false },
      { id: 't4', title: 'Montagem com fita banana e palitos acrílicos', done: false },
      { id: 't5', title: 'Conferência do nome, idade e acabamento', done: false },
      { id: 't6', title: 'Entrega à bancada da confeitaria', done: false },
    ]);
    setNewTaskInput('');
    setDemandModalOpen(true);
  };

  // Open modal to edit existing demand
  const handleOpenEditModal = (demand: PaperworkDemand) => {
    setEditingDemandId(demand.id);
    setFormIsStandalone(!demand.order_id);
    setFormOrderId(demand.order_id || orders[0]?.id || '');
    setFormClient(demand.standalone_client || demand.order?.customer_name || '');
    setFormTheme(demand.standalone_theme || demand.order?.theme || '');
    const rawDate =
      demand.order?.event_date ||
      (demand as any).event_date ||
      (demand as any).delivery_date ||
      new Date().toISOString().split('T')[0];
    setFormDeliveryDate(String(rawDate).slice(0, 10));
    setFormDeliveryTime((demand.delivery_to_kitchen_time || '12:00').slice(0, 5));
    setFormTitle(demand.title);
    setFormElementType((demand.element_type as any) || 'topo_bolo');
    setFormQty(demand.quantity || 1);
    setFormPaper(demand.paper_type || 'Color Plus 180g + Lamicote');
    setFormPriority(demand.priority || 'normal');
    setFormNotes(demand.notes || '');
    setFormModelPhoto(
      demand.cake_info?.model_photo || demand.art_urls?.[0] || ''
    );
    setPhotoUploadError(null);
    setShowPhotoUrlInput(false);
    setFormResponsible(demand.assigned_to || 'Lívia');
    setFormTasks(demand.checklist || []);
    setNewTaskInput('');
    setDemandModalOpen(true);
  };

  // Upload de foto do modelo/arte (galeria, câmera, arquivos ou arrastar e soltar)
  const handleModelPhotoFile = async (file: File) => {
    setPhotoUploadError(null);
    setUploadingPhoto(true);
    try {
      const res = await storageService.uploadFile('paperwork-arts', 'modelos', file);
      if (res.error || !res.url) {
        setPhotoUploadError(res.error || 'Não foi possível carregar a imagem selecionada.');
      } else {
        setFormModelPhoto(res.url);
      }
    } catch (err: any) {
      setPhotoUploadError(err?.message || 'Falha ao enviar a imagem.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleModelPhotoInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await handleModelPhotoFile(file);
    }
    e.target.value = '';
  };

  const handleModelPhotoDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setPhotoDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await handleModelPhotoFile(file);
    }
  };

  // Delete demand with confirmation
  const handleDeleteDemand = async (demandId: string, demandTitle: string) => {
    if (confirm(`Tem certeza que deseja excluir permanentemente a demanda "${demandTitle}"?`)) {
      setDemands((prev) => prev.filter((d) => d.id !== demandId));
      const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
      await stationeryService.deleteDemand(demandId, userProfile);
      triggerSync();
      if (demandModalOpen && editingDemandId === demandId) {
        setDemandModalOpen(false);
      }
    }
  };

  // Add task to modal form
  const handleModalAddTask = () => {
    if (!newTaskInput.trim()) return;
    setFormTasks((prev) => [
      ...prev,
      { id: `t-${Date.now()}`, title: newTaskInput.trim(), done: false },
    ]);
    setNewTaskInput('');
  };

  // Remove task from modal form
  const handleModalRemoveTask = (taskId: string) => {
    setFormTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  // Save Demand (Create or Edit)
  const handleSaveDemand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      alert('Por favor, informe o título da demanda.');
      return;
    }

    if (!formIsStandalone && !formOrderId) {
      alert('Nenhum pedido selecionado para vincular. Escolha um pedido ou selecione "Demanda Avulsa".');
      return;
    }

    setSavingDemand(true);
    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
    const normalizedTime = (formDeliveryTime || '12:00').trim().slice(0, 5);
    const normalizedDate = formDeliveryDate ? formDeliveryDate.slice(0, 10) : '';

    const payload: Partial<PaperworkDemand> = {
      title: formTitle.trim(),
      element_type: formElementType,
      quantity: Number(formQty) || 1,
      paper_type: formPaper,
      priority: formPriority,
      notes: formNotes.trim(),
      assigned_to: formResponsible,
      delivery_to_kitchen_time: normalizedTime,
      art_urls: formModelPhoto.trim() ? [formModelPhoto.trim()] : [],
      cake_info: {
        model_photo: formModelPhoto.trim(),
        instructions: formNotes.trim(),
      },
      checklist: formTasks,
    };

    if (formIsStandalone) {
      payload.order_id = undefined;
      payload.standalone_client = formClient.trim() || 'Cliente Papelaria';
      payload.standalone_theme = formTheme.trim() || formTitle.trim();
      (payload as any).event_date = normalizedDate || undefined;
      payload.internal_deadline = normalizedDate
        ? `${normalizedDate}T${normalizedTime}:00`
        : undefined;
    } else {
      payload.order_id = formOrderId;
    }

    try {
      const res = editingDemandId
        ? await stationeryService.updateDemand(editingDemandId, payload, userProfile)
        : await stationeryService.createManualDemand(payload, userProfile);

      if (res.error) {
        alert('Erro ao salvar demanda: ' + res.error);
        return;
      }

      setDemandModalOpen(false);
      triggerSync();
      await loadData(true);
    } catch (err: any) {
      alert('Erro ao salvar demanda: ' + (err.message || 'Falha inesperada.'));
    } finally {
      setSavingDemand(false);
    }
  };

  // Save Partial Quantities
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
    triggerSync();
    loadData(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Fast Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-creme-dark shadow-soft">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 bg-rose/10 text-rose-dark rounded-xl">
              <Palette className="w-5 h-5" />
            </span>
            <h1 className="font-serif text-2xl font-bold text-grafite tracking-tight">
              Agenda de Produção — Papelaria & Topos
            </h1>
          </div>
          <p className="text-xs text-grafite-muted mt-1">
            Organização cronológica por data de entrega, topos 3D, modelo do bolo e tarefas 100% editáveis pela Lívia e Nathalia.
          </p>
        </div>

        {/* Big Action Button: + Nova Demanda */}
        {activeSection === 'demandas' && (
          <div className="flex items-center space-x-3">
            <button
              onClick={handleOpenCreateModal}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-2xl bg-rose-dark hover:bg-rose text-white text-xs font-semibold shadow-soft hover:shadow transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>+ Nova Demanda (Avulsa ou Pedido)</span>
            </button>
          </div>
        )}
      </div>

      {/* Section Switcher inside Papelaria */}
      <div className="flex flex-wrap items-center gap-2 border-b border-creme-dark pb-2">
        <button
          type="button"
          onClick={() => setActiveSection('demandas')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-2xl text-xs font-semibold transition-all ${
            activeSection === 'demandas'
              ? 'bg-rose-dark text-white shadow-soft'
              : 'bg-white text-grafite-muted border border-creme-dark hover:bg-creme hover:text-grafite'
          }`}
        >
          <Palette className="w-4 h-4" />
          <span>Demandas & Produção</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('materiais')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-2xl text-xs font-semibold transition-all ${
            activeSection === 'materiais'
              ? 'bg-rose-dark text-white shadow-soft'
              : 'bg-white text-grafite-muted border border-creme-dark hover:bg-creme hover:text-grafite'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Catálogo, Estoque & Reposição</span>
        </button>
      </div>

      {activeSection === 'materiais' ? (
        <StationeryMaterialsPanel currentUser={currentUser} defaultSubTab="estoque" />
      ) : (
        <>
      {/* Filter and Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-creme-dark shadow-soft">
        {/* Quick Period Filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setPeriodFilter('pendentes')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              periodFilter === 'pendentes'
                ? 'bg-amber-600 text-white shadow-soft'
                : 'bg-creme/60 text-grafite-muted hover:bg-creme hover:text-grafite'
            }`}
          >
            Pendentes ({pendingCount})
          </button>
          <button
            onClick={() => setPeriodFilter('hoje')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              periodFilter === 'hoje'
                ? 'bg-rose-dark text-white shadow-soft'
                : 'bg-creme/60 text-grafite-muted hover:bg-creme hover:text-grafite'
            }`}
          >
            Hoje
          </button>
          <button
            onClick={() => setPeriodFilter('semana')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              periodFilter === 'semana'
                ? 'bg-blue-600 text-white shadow-soft'
                : 'bg-creme/60 text-grafite-muted hover:bg-creme hover:text-grafite'
            }`}
          >
            Esta Semana
          </button>
          <button
            onClick={() => setPeriodFilter('concluidas')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              periodFilter === 'concluidas'
                ? 'bg-emerald-600 text-white shadow-soft'
                : 'bg-creme/60 text-grafite-muted hover:bg-creme hover:text-grafite'
            }`}
          >
            Concluídas ({concludedCount})
          </button>
          <button
            onClick={() => setPeriodFilter('todos')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              periodFilter === 'todos'
                ? 'bg-grafite text-white shadow-soft'
                : 'bg-creme/60 text-grafite-muted hover:bg-creme hover:text-grafite'
            }`}
          >
            Todas ({demands.length})
          </button>
        </div>

        {/* Responsible, Sort Order & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center flex-wrap gap-2">
          {/* Sort Order selector */}
          <div className="flex items-center space-x-1 bg-creme/50 p-1 rounded-xl border border-creme-dark">
            <span className="text-[11px] text-grafite-muted px-2 font-medium">Ordem:</span>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'oldest' | 'newest' | 'last_updated')}
              className="bg-white border-0 text-xs font-medium text-grafite rounded-lg px-2 py-1 focus:ring-1 focus:ring-rose"
            >
              <option value="oldest">Mais antigo → Mais recente</option>
              <option value="last_updated">Último editado</option>
              <option value="newest">Mais recente → Mais antigo</option>
            </select>
          </div>

          {/* Responsible selector */}
          <div className="flex items-center space-x-1 bg-creme/50 p-1 rounded-xl border border-creme-dark">
            <span className="text-[11px] text-grafite-muted px-2 font-medium">Resp:</span>
            <select
              value={responsibleFilter}
              onChange={(e) => setResponsibleFilter(e.target.value as any)}
              className="bg-white border-0 text-xs font-medium text-grafite rounded-lg px-2 py-1 focus:ring-1 focus:ring-rose"
            >
              <option value="todos">Todos</option>
              <option value="Lívia">Lívia</option>
              <option value="Nathalia">Nathalia</option>
              <option value="outros">Outros</option>
            </select>
          </div>

          {/* Search Input */}
          <div className="relative min-w-[200px]">
            <Search className="w-4 h-4 text-grafite-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar cliente, tema, pedido..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-creme/40 border border-creme-dark rounded-xl text-xs text-grafite placeholder:text-grafite-muted focus:bg-white focus:outline-none focus:ring-1 focus:ring-rose"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-grafite-muted hover:text-grafite"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {loadError && (
        <div className="p-4 rounded-2xl bg-rose-faint border border-rose/30 text-rose-dark text-xs flex items-center justify-between">
          <span>
            <b>Erro ao sincronizar com o Supabase:</b> {loadError}
          </span>
          <button
            type="button"
            onClick={() => loadData(false)}
            className="px-3 py-1 rounded-xl bg-rose text-white font-semibold hover:bg-rose-dark shrink-0 ml-3"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* Main Agenda List */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-rose-dark mb-2"></div>
          <p className="text-xs text-grafite-muted">Carregando agenda de demandas da papelaria...</p>
        </div>
      ) : filteredDemands.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-creme-dark shadow-soft">
          <Palette className="w-12 h-12 text-creme-dark mx-auto mb-3" />
          <h3 className="font-serif text-lg font-bold text-grafite">Nenhuma demanda encontrada</h3>
          <p className="text-xs text-grafite-muted max-w-sm mx-auto mt-1 mb-4">
            {searchTerm || periodFilter !== 'todos' || responsibleFilter !== 'todos'
              ? 'Nenhum resultado corresponde aos filtros selecionados. Tente ajustar os filtros acima.'
              : 'Não há demandas cadastradas na papelaria no momento.'}
          </p>
          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-rose-dark text-white text-xs font-semibold hover:bg-rose shadow-soft"
          >
            <Plus className="w-4 h-4" />
            <span>Criar Primeira Demanda</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDemands.map((demand) => {
            const cakePhoto =
              demand.cake_info?.model_photo ||
              demand.art_urls?.[0] ||
              demand.order?.reference_images?.[0] ||
              '';

            const statusConfig = PAPERWORK_STATUS_CONFIG[demand.status] || {
              label: demand.status,
              bg: 'bg-creme',
              text: 'text-grafite',
              border: 'border-creme-dark',
            };

            const completedTasksCount = (demand.checklist || []).filter((t) => t.done).length;
            const totalTasksCount = (demand.checklist || []).length;
            const progressPercent = totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

            const isStandalone = !demand.order_id || demand.order?.order_number === 'AVULSO';

            return (
              <div
                key={demand.id}
                className="bg-white rounded-3xl border border-creme-dark p-5 shadow-soft hover:shadow-md transition-all space-y-4"
              >
                {/* Header Row: Date & Time, Order / Standalone Badge, Title & Status Selector */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-creme-dark pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Date Badge */}
                    <span className="flex items-center space-x-1 px-3 py-1 rounded-xl bg-creme font-mono text-xs font-bold text-grafite border border-creme-dark">
                      <Calendar className="w-3.5 h-3.5 text-rose-dark" />
                      <span>{demand.order?.event_date || (demand as any).delivery_date || 'Data não definida'}</span>
                    </span>

                    {/* Delivery Time Badge */}
                    <span className="flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs font-semibold">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Entregar até {demand.delivery_to_kitchen_time || '12:00'}</span>
                    </span>

                    {/* Order or Standalone Pill */}
                    {isStandalone ? (
                      <span className="px-2.5 py-1 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold">
                        Demanda Avulsa
                      </span>
                    ) : (
                      <button
                        onClick={() => demand.order_id && onOpenOrder(demand.order_id)}
                        className="flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold transition-all"
                      >
                        <span>Pedido #{demand.order?.order_number}</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}

                    {/* Priority Badge */}
                    {demand.priority === 'urgente' && (
                      <span className="px-2 py-0.5 rounded-lg bg-red-100 text-red-700 font-bold text-[10px] animate-pulse">
                        URGENTE
                      </span>
                    )}
                  </div>

                  {/* Right Actions: Status Dropdown, Edit & Delete */}
                  <div className="flex items-center space-x-2">
                    {/* Status Dropdown */}
                    <div className="relative">
                      <select
                        value={demand.status}
                        onChange={(e) => handleStatusChange(demand.id, e.target.value as PaperworkStatus)}
                        className={`text-xs font-bold px-3 py-1.5 rounded-xl border appearance-none pr-7 cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}
                      >
                        {Object.entries(PAPERWORK_STATUS_CONFIG).map(([stKey, stCfg]) => (
                          <option key={stKey} value={stKey}>
                            {stCfg.label}
                          </option>
                        ))}
                      </select>
                      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs">
                        ▼
                      </span>
                    </div>

                    {/* Edit Demand */}
                    <button
                      onClick={() => handleOpenEditModal(demand)}
                      title="Editar informações da demanda"
                      className="p-1.5 text-grafite-muted hover:text-grafite hover:bg-creme rounded-xl border border-creme-dark transition-all"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    {/* Delete Demand */}
                    <button
                      onClick={() => handleDeleteDemand(demand.id, demand.title)}
                      title="Excluir demanda permanentemente"
                      className="p-1.5 text-grafite-muted hover:text-red-600 hover:bg-red-50 rounded-xl border border-creme-dark transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Middle Row: Cake / Art Photo Thumbnail + Details + Instructions */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  {/* Photo Column */}
                  <div className="md:col-span-3 lg:col-span-2">
                    {cakePhoto ? (
                      <div
                        onClick={() => setZoomedImage(cakePhoto)}
                        className="group relative cursor-pointer overflow-hidden rounded-2xl border border-creme-dark bg-creme aspect-square flex items-center justify-center shadow-soft"
                      >
                        <img
                          src={cakePhoto}
                          alt="Modelo do Bolo"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[11px] font-semibold space-x-1">
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Ampliar</span>
                        </div>
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-medium backdrop-blur-sm">
                          Modelo
                        </span>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-creme-dark bg-creme/50 aspect-square flex flex-col items-center justify-center text-grafite-muted p-2 text-center">
                        <CakeIcon className="w-7 h-7 text-creme-dark mb-1" />
                        <span className="text-[10px] leading-tight">Sem foto do modelo</span>
                      </div>
                    )}
                  </div>

                  {/* Demand & Order Details */}
                  <div className="md:col-span-9 lg:col-span-10 space-y-2">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-serif text-lg font-bold text-grafite">
                          {demand.title}
                        </h3>
                        <span className="text-xs font-semibold text-rose-dark px-2.5 py-0.5 rounded-lg bg-rose/10">
                          Responsável: {demand.assigned_to || 'Lívia'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-grafite-muted mt-0.5">
                        <span className="font-bold text-grafite">
                          Cliente: {demand.order?.customer_name || demand.standalone_client || 'Cliente Papelaria'}
                        </span>
                        {demand.order?.birthday_person && (
                          <span>
                            • Aniversariante: <strong className="text-grafite">{demand.order.birthday_person}</strong>{' '}
                            {demand.order.age ? `(${demand.order.age} anos)` : ''}
                          </span>
                        )}
                        <span>
                          • Tema: <strong className="text-grafite">{demand.order?.theme || demand.standalone_theme || 'Geral'}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Specs Pills: Paper, Element, Quantity */}
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                      <span className="px-2.5 py-1 rounded-xl bg-creme/70 text-grafite font-medium border border-creme-dark flex items-center space-x-1.5">
                        <Layers className="w-3.5 h-3.5 text-rose-dark" />
                        <span>Papel: {demand.paper_type || 'Color Plus 180g'}</span>
                      </span>

                      <span className="px-2.5 py-1 rounded-xl bg-creme/70 text-grafite font-medium border border-creme-dark flex items-center space-x-1.5">
                        <Scissors className="w-3.5 h-3.5 text-rose-dark" />
                        <span>Qtd Solicitada: {demand.quantity} un</span>
                      </span>

                      {/* Partial progress trigger */}
                      <button
                        onClick={() => {
                          setSelectedDemandForQuantity(demand);
                          setProducedInput(demand.produced_quantity || 0);
                          setSeparatedInput(demand.separated_quantity || 0);
                        }}
                        className="px-2.5 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 font-medium border border-blue-200 flex items-center space-x-1.5 transition-all"
                      >
                        <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                        <span>
                          Produção: {demand.produced_quantity || 0}/{demand.quantity} un (
                          {demand.separated_quantity || 0} separados)
                        </span>
                      </button>
                    </div>

                    {/* Notes & Instructions */}
                    {(demand.notes || demand.cake_info?.instructions) && (
                      <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 mt-2">
                        <p className="font-semibold flex items-center space-x-1 mb-0.5">
                          <FileText className="w-3.5 h-3.5 text-amber-700" />
                          <span>Instruções da Confeitaria / Observações:</span>
                        </p>
                        <p className="whitespace-pre-line text-[11px] text-amber-950">
                          {demand.notes || demand.cake_info?.instructions}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Row: Manual Tasks Checklist (100% Editable) */}
                <div className="pt-3 border-t border-creme-dark">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span className="text-xs font-bold text-grafite">
                        Tarefas de Produção ({completedTasksCount}/{totalTasksCount} concluídas)
                      </span>
                    </div>

                    {/* Progress indicator */}
                    <div className="flex items-center space-x-2">
                      <div className="w-24 bg-creme-dark rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${progressPercent}%` }}
                        ></div>
                      </div>
                      <span className="text-[11px] font-mono text-grafite-muted">{progressPercent}%</span>
                    </div>
                  </div>

                  {/* Tasks List */}
                  <div className="space-y-1.5 bg-creme/30 p-3 rounded-2xl border border-creme-dark">
                    {(demand.checklist || []).map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between group py-1 px-2 rounded-xl hover:bg-white transition-all text-xs"
                      >
                        <div className="flex items-center space-x-2.5 flex-1 min-w-0">
                          {/* Checkbox */}
                          <button
                            type="button"
                            onClick={() => handleToggleTask(demand.id, task.id)}
                            className="text-grafite-muted hover:text-rose-dark transition-colors shrink-0"
                          >
                            {task.done ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Square className="w-4 h-4 text-creme-dark group-hover:text-grafite-muted" />
                            )}
                          </button>

                          {/* Editable Task Title */}
                          {editingTask?.demandId === demand.id && editingTask?.taskId === task.id ? (
                            <div className="flex items-center space-x-2 flex-1">
                              <input
                                type="text"
                                value={editingTask.title}
                                autoFocus
                                onChange={(e) =>
                                  setEditingTask((prev) => (prev ? { ...prev, title: e.target.value } : null))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveEditedTask();
                                  if (e.key === 'Escape') setEditingTask(null);
                                }}
                                className="flex-1 px-2 py-0.5 text-xs bg-white border border-rose rounded-lg focus:outline-none"
                              />
                              <button
                                onClick={handleSaveEditedTask}
                                className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setEditingTask(null)}
                                className="p-1 text-grafite-muted hover:bg-creme rounded"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span
                              onClick={() =>
                                setEditingTask({ demandId: demand.id, taskId: task.id, title: task.title })
                              }
                              title="Clique para editar o texto desta tarefa"
                              className={`cursor-pointer truncate flex-1 hover:text-rose-dark ${
                                task.done ? 'line-through text-grafite-muted' : 'text-grafite font-medium'
                              }`}
                            >
                              {task.title}
                            </span>
                          )}
                        </div>

                        {/* Task Action Buttons (Edit & Delete) */}
                        <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2 shrink-0">
                          <button
                            onClick={() =>
                              setEditingTask({ demandId: demand.id, taskId: task.id, title: task.title })
                            }
                            title="Editar texto da tarefa"
                            className="p-1 text-grafite-muted hover:text-grafite hover:bg-creme rounded"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteTask(demand.id, task.id)}
                            title="Excluir tarefa"
                            className="p-1 text-grafite-muted hover:text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {/* Inline Input to Add New Task */}
                    <div className="flex items-center space-x-2 pt-2 border-t border-creme-dark">
                      <input
                        type="text"
                        placeholder="+ Adicionar nova tarefa personalizada..."
                        value={inlineNewTask[demand.id] || ''}
                        onChange={(e) =>
                          setInlineNewTask((prev) => ({ ...prev, [demand.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAddInlineTask(demand.id);
                        }}
                        className="flex-1 px-3 py-1.5 text-xs bg-white border border-creme-dark rounded-xl text-grafite placeholder:text-grafite-muted focus:outline-none focus:ring-1 focus:ring-rose"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddInlineTask(demand.id)}
                        disabled={!inlineNewTask[demand.id]?.trim()}
                        className="px-3 py-1.5 rounded-xl bg-grafite hover:bg-rose text-white text-xs font-semibold disabled:opacity-40 transition-all shadow-soft"
                      >
                        Adicionar
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}

      {/* Modal: Nova Demanda / Editar Demanda */}
      {demandModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5 border border-creme-dark">
            <div className="flex items-center justify-between border-b border-creme-dark pb-3">
              <div className="flex items-center space-x-2">
                <Palette className="w-5 h-5 text-rose-dark" />
                <h2 className="font-serif text-xl font-bold text-grafite">
                  {editingDemandId ? 'Editar Demanda de Papelaria' : 'Nova Demanda de Papelaria'}
                </h2>
              </div>
              <button
                onClick={() => setDemandModalOpen(false)}
                className="p-1 rounded-full text-grafite-muted hover:text-grafite hover:bg-creme"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDemand} className="space-y-4 text-xs">
              {/* Type Switch: Demanda Avulsa vs Vinculada a Pedido */}
              <div className="p-3 bg-creme/40 rounded-2xl border border-creme-dark space-y-2">
                <label className="font-bold text-grafite block">Vínculo da Demanda:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormIsStandalone(true)}
                    className={`p-2.5 rounded-xl text-xs font-semibold border transition-all text-left ${
                      formIsStandalone
                        ? 'bg-rose-dark text-white border-rose-dark shadow-soft'
                        : 'bg-white text-grafite border-creme-dark hover:bg-creme'
                    }`}
                  >
                    🌸 Demanda Avulsa
                    <span className="block text-[10px] font-normal opacity-80">
                      Criada diretamente na papelaria pela Lívia
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormIsStandalone(false)}
                    className={`p-2.5 rounded-xl text-xs font-semibold border transition-all text-left ${
                      !formIsStandalone
                        ? 'bg-rose-dark text-white border-rose-dark shadow-soft'
                        : 'bg-white text-grafite border-creme-dark hover:bg-creme'
                    }`}
                  >
                    🎂 Vincular a Pedido
                    <span className="block text-[10px] font-normal opacity-80">
                      Associada a uma encomenda da confeitaria
                    </span>
                  </button>
                </div>

                {/* If Linked: select order */}
                {!formIsStandalone && (
                  <div className="pt-2">
                    <label className="font-bold text-grafite block mb-1">Selecione o Pedido:</label>
                    <select
                      value={formOrderId}
                      onChange={(e) => setFormOrderId(e.target.value)}
                      className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs text-grafite focus:ring-1 focus:ring-rose"
                    >
                      {orders.map((ord) => (
                        <option key={ord.id} value={ord.id}>
                          #{ord.order_number} — {ord.customer_name} ({ord.theme}) — Data: {ord.event_date}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* If Standalone: client, theme, delivery date */}
                {formIsStandalone && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                    <div>
                      <label className="font-semibold text-grafite block mb-1">Cliente / Solicitante:</label>
                      <input
                        type="text"
                        placeholder="Ex: Ana Maria"
                        value={formClient}
                        onChange={(e) => setFormClient(e.target.value)}
                        className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-grafite block mb-1">Tema / Ocasião:</label>
                      <input
                        type="text"
                        placeholder="Ex: Jardim Encantado"
                        value={formTheme}
                        onChange={(e) => setFormTheme(e.target.value)}
                        className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-grafite block mb-1">Data de Entrega:</label>
                      <input
                        type="date"
                        value={formDeliveryDate}
                        onChange={(e) => setFormDeliveryDate(e.target.value)}
                        className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Title & Element Type */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-bold text-grafite block mb-1">
                    Título da Demanda *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Topo de Bolo 3D — Sophia (5 anos)"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                  />
                </div>

                <div>
                  <label className="font-bold text-grafite block mb-1">Tipo de Elemento:</label>
                  <select
                    value={formElementType}
                    onChange={(e) => setFormElementType(e.target.value as any)}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                  >
                    <option value="topo_bolo">Topo de Bolo</option>
                    <option value="aplique">Apliques 3D</option>
                    <option value="adesivo">Adesivos / Tags</option>
                    <option value="caixinha">Caixinhas / Forminhas</option>
                    <option value="manual">Outro Personalizado</option>
                  </select>
                </div>
              </div>

              {/* Qty, Paper, Time, Priority, Responsible */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="font-semibold text-grafite block mb-1">Quantidade:</label>
                  <input
                    type="number"
                    min="1"
                    value={formQty}
                    onChange={(e) => setFormQty(Number(e.target.value) || 1)}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                  />
                </div>

                <div>
                  <label className="font-semibold text-grafite block mb-1">Horário Entrega:</label>
                  <input
                    type="time"
                    value={formDeliveryTime}
                    onChange={(e) => setFormDeliveryTime(e.target.value)}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                  />
                </div>

                <div>
                  <label className="font-semibold text-grafite block mb-1">Prioridade:</label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as any)}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                  >
                    <option value="baixa">Baixa</option>
                    <option value="normal">Normal</option>
                    <option value="alta">Alta</option>
                    <option value="urgente">Urgente</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-grafite block mb-1">Responsável:</label>
                  <select
                    value={formResponsible}
                    onChange={(e) => setFormResponsible(e.target.value)}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                  >
                    <option value="Lívia">Lívia</option>
                    <option value="Nathalia">Nathalia</option>
                    <option value="Equipe">Equipe</option>
                  </select>
                </div>
              </div>

              {/* Paper Type */}
              <div>
                <label className="font-semibold text-grafite block mb-1">Tipo de Papel / Materiais:</label>
                <input
                  type="text"
                  placeholder="Ex: Color Plus 180g + Lamicote Dourado"
                  value={formPaper}
                  onChange={(e) => setFormPaper(e.target.value)}
                  className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                />
              </div>

              {/* Model Photo Upload (Drag & Drop + Galeria / Arquivos) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-grafite flex items-center space-x-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-rose-dark" />
                    <span>Foto do Modelo / Arte:</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPhotoUrlInput((prev) => !prev)}
                    className="text-[11px] font-medium text-grafite-muted hover:text-rose-dark underline"
                  >
                    {showPhotoUrlInput ? 'Ocultar campo de link' : 'ou colar link/URL'}
                  </button>
                </div>

                {formModelPhoto ? (
                  <div className="flex items-center justify-between gap-3 p-3 bg-creme/50 rounded-2xl border border-creme-dark">
                    <div className="flex items-center space-x-3 min-w-0">
                      <img
                        src={formModelPhoto}
                        alt="Preview do modelo"
                        className="w-16 h-16 object-cover rounded-xl border border-creme-dark shrink-0 bg-white"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-grafite">Foto do modelo carregada</p>
                        <p className="text-[11px] text-grafite-muted">
                          Clique em trocar para enviar outra imagem.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5 shrink-0">
                      <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-white hover:bg-creme border border-creme-dark text-xs font-semibold text-grafite transition-all">
                        <span>{uploadingPhoto ? 'Enviando...' : 'Trocar'}</span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          onChange={handleModelPhotoInputChange}
                          disabled={uploadingPhoto}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setFormModelPhoto('')}
                        className="p-1.5 rounded-xl text-grafite-muted hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Remover foto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setPhotoDragOver(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setPhotoDragOver(false);
                    }}
                    onDrop={handleModelPhotoDrop}
                    className={`flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed cursor-pointer transition-all text-center ${
                      photoDragOver
                        ? 'border-rose-dark bg-rose-faint/60 scale-[0.99]'
                        : 'border-creme-dark bg-creme/30 hover:bg-creme/60 hover:border-rose'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-rose/10 text-rose-dark flex items-center justify-center mb-2">
                      {uploadingPhoto ? (
                        <div className="w-5 h-5 border-2 border-rose-dark border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Upload className="w-5 h-5" />
                      )}
                    </div>
                    <p className="text-xs font-bold text-grafite">
                      {uploadingPhoto
                        ? 'Enviando foto para o sistema...'
                        : 'Arraste a foto aqui ou toque para escolher'}
                    </p>
                    <p className="text-[11px] text-grafite-muted mt-0.5">
                      No celular abre sua galeria, câmera ou arquivos • No computador selecione ou arraste (JPG, PNG, WebP)
                    </p>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleModelPhotoInputChange}
                      disabled={uploadingPhoto}
                      className="hidden"
                    />
                  </label>
                )}

                {photoUploadError && (
                  <p className="text-[11px] text-red-600 font-medium">{photoUploadError}</p>
                )}

                {showPhotoUrlInput && (
                  <input
                    type="url"
                    placeholder="https://exemplo.com/foto-modelo.jpg"
                    value={formModelPhoto}
                    onChange={(e) => setFormModelPhoto(e.target.value)}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                  />
                )}
              </div>

              {/* Notes */}
              <div>
                <label className="font-semibold text-grafite block mb-1">Observações e Detalhes Especiais:</label>
                <textarea
                  rows={2}
                  placeholder="Instruções sobre camadas, cores, acabamento com acetato, etc..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                />
              </div>

              {/* Initial Tasks List */}
              <div className="space-y-2 pt-2 border-t border-creme-dark">
                <label className="font-bold text-grafite block">Tarefas Manuais Desta Demanda:</label>
                <div className="space-y-1.5 max-h-36 overflow-y-auto bg-creme/30 p-2 rounded-xl border border-creme-dark">
                  {formTasks.map((t) => (
                    <div key={t.id} className="flex items-center justify-between py-1 px-2 bg-white rounded-lg text-xs">
                      <span className="text-grafite">{t.title}</span>
                      <button
                        type="button"
                        onClick={() => handleModalRemoveTask(t.id)}
                        className="text-grafite-muted hover:text-red-600 p-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    placeholder="Adicionar tarefa manual..."
                    value={newTaskInput}
                    onChange={(e) => setNewTaskInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleModalAddTask();
                      }
                    }}
                    className="flex-1 p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                  />
                  <button
                    type="button"
                    onClick={handleModalAddTask}
                    className="px-3 py-2 bg-creme-dark hover:bg-rose-dark hover:text-white rounded-xl text-xs font-semibold text-grafite transition-all"
                  >
                    + Adicionar
                  </button>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-creme-dark">
                {editingDemandId ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteDemand(editingDemandId, formTitle)}
                    className="px-4 py-2 rounded-xl text-red-600 hover:bg-red-50 text-xs font-semibold flex items-center space-x-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Excluir Demanda</span>
                  </button>
                ) : (
                  <div></div>
                )}

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setDemandModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-creme-dark text-grafite text-xs hover:bg-creme"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingDemand || uploadingPhoto}
                    className="px-5 py-2 rounded-xl bg-rose-dark hover:bg-rose text-white text-xs font-semibold shadow-soft disabled:opacity-50 flex items-center space-x-1.5"
                  >
                    {savingDemand ? (
                      <span>Salvando...</span>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>{editingDemandId ? 'Salvar Alterações' : 'Criar Demanda'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Editar Quantidades Parciais */}
      {selectedDemandForQuantity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 border border-creme-dark">
            <div className="flex items-center justify-between border-b border-creme-dark pb-2">
              <h3 className="font-serif text-lg font-bold text-grafite">Atualizar Produção</h3>
              <button
                onClick={() => setSelectedDemandForQuantity(null)}
                className="p-1 rounded-full text-grafite-muted hover:text-grafite hover:bg-creme"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-grafite-muted">
              Demanda: <strong>{selectedDemandForQuantity.title}</strong> (Total: {selectedDemandForQuantity.quantity} un)
            </p>

            <form onSubmit={handleSaveQuantity} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-grafite block mb-1">Unidades Produzidas:</label>
                <input
                  type="number"
                  min="0"
                  max={selectedDemandForQuantity.quantity}
                  value={producedInput}
                  onChange={(e) => setProducedInput(Number(e.target.value) || 0)}
                  className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                />
              </div>

              <div>
                <label className="font-bold text-grafite block mb-1">Unidades Separadas no Kit:</label>
                <input
                  type="number"
                  min="0"
                  max={selectedDemandForQuantity.quantity}
                  value={separatedInput}
                  onChange={(e) => setSeparatedInput(Number(e.target.value) || 0)}
                  className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-creme-dark">
                <button
                  type="button"
                  onClick={() => setSelectedDemandForQuantity(null)}
                  className="px-3 py-1.5 rounded-xl border border-creme-dark text-grafite text-xs hover:bg-creme"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-rose-dark hover:bg-rose text-white text-xs font-semibold shadow-soft"
                >
                  Salvar Progresso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Zoom da Foto do Modelo */}
      {zoomedImage && (
        <div
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md cursor-pointer animate-fade-in"
        >
          <div className="relative max-w-3xl max-h-[90vh] bg-transparent" onClick={(e) => e.stopPropagation()}>
            <img
              src={zoomedImage}
              alt="Foto do Modelo do Bolo Ampliada"
              className="max-h-[85vh] w-auto rounded-3xl shadow-2xl object-contain border border-white/20"
            />
            <button
              onClick={() => setZoomedImage(null)}
              className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
