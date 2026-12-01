import React, { useState, useEffect } from 'react';
import {
  X,
  Edit3,
  Copy,
  Printer,
  Archive,
  Cake as CakeIcon,
  Layers,
  Palette,
  MessageSquare,
  History,
  CheckSquare,
  Square,
  Clock,
  MapPin,
  Phone,
  User,
  Calendar,
  DollarSign,
  Send,
  AlertCircle,
  CheckCircle2,
  Share2,
  ClipboardList,
  Sparkles,
  Camera,
  Maximize2,
  ExternalLink,
  Check,
  PackageCheck,
  Scissors,
  Truck,
  ShoppingBag,
  Info
} from 'lucide-react';
import { Order, Cake, OrderItem, PaperworkDemand, OrderMessage, ActivityLog, UserProfile } from '../../types';
import { orderService } from '../../services/orderService';
import { communicationService } from '../../services/communicationService';
import { getOrderActivityLogs } from '../../services/activityLogService';
import { supabase } from '../../lib/supabase';
import { useSync } from '../../contexts/SyncContext';

interface OrderDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string | null;
  onEdit: (order: Order) => void;
  onOrderUpdated: () => void;
  currentUser: UserProfile | null;
}

export const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({
  isOpen,
  onClose,
  orderId,
  onEdit,
  onOrderUpdated,
  currentUser,
}) => {
  const { syncTick } = useSync();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'comanda' | 'detalhes' | 'confeitaria' | 'papelaria' | 'mensagens' | 'historico'>('comanda');
  const [messages, setMessages] = useState<OrderMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [stationeryLoading, setStationeryLoading] = useState<string | null>(null);

  const fetchDetails = async (silent: boolean = false) => {
    if (!orderId) return;
    if (!silent) setLoading(true);
    try {
      const res = await orderService.getOrderById(orderId);
      if (res.data) {
        setOrder(res.data);
      }
      // Fetch messages & logs
      const msgData = await communicationService.getOrderMessages(orderId);
      setMessages(msgData);
      const logData = await getOrderActivityLogs(orderId);
      setLogs(logData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && orderId) {
      fetchDetails(false);
      // Default to comanda whenever modal opens
      setActiveTab('comanda');
    }
  }, [isOpen, orderId]);

  useEffect(() => {
    if (isOpen && orderId && syncTick > 0) {
      fetchDetails(true);
    }
  }, [syncTick]);

  if (!isOpen || !orderId) return null;

  // Toggle Cake step in checklist
  const handleToggleCakeStep = async (cakeIndex: number, stepIndex: number) => {
    if (!order || !order.cakes) return;
    const cake = order.cakes[cakeIndex];
    const newChecklist = [...cake.checklist];
    newChecklist[stepIndex].done = !newChecklist[stepIndex].done;

    // Optimistic update
    const updatedCakes = [...order.cakes];
    updatedCakes[cakeIndex] = { ...cake, checklist: newChecklist };
    setOrder({ ...order, cakes: updatedCakes });

    // Save
    await orderService.updateCakeChecklist(cake.id, newChecklist);
    onOrderUpdated();
  };

  // Confirm receipt of paperwork item at kitchen
  const handleConfirmPaperworkReceived = async (demandId: string) => {
    setStationeryLoading(demandId);
    await orderService.updatePaperworkDemandStatus(demandId, 'recebido_confeitaria');
    await fetchDetails();
    setStationeryLoading(null);
    onOrderUpdated();
  };

  // Duplicate order
  const handleDuplicate = async () => {
    if (!order) return;
    if (confirm(`Deseja duplicar a encomenda #${order.order_number}?`)) {
      const res = await orderService.duplicateOrder(order.id, currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined);
      if (res.data) {
        alert(`Novo pedido duplicado criado com sucesso: #${res.data.order_number}`);
        onOrderUpdated();
        onClose();
      }
    }
  };

  // Archive order
  const handleArchive = async () => {
    if (!order) return;
    if (confirm(`Tem certeza que deseja enviar o pedido #${order.order_number} para a lixeira/arquivo?`)) {
      await orderService.archiveOrder(order.id, currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined);
      onOrderUpdated();
      onClose();
    }
  };

  // Send message to order wall
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !order) return;

    setSendingMessage(true);
    await communicationService.sendMessage({
      order_id: order.id,
      sender_id: currentUser?.id,
      sender_name: currentUser?.full_name || 'Usuário',
      sender_role: (currentUser?.role || 'confeitaria') as any,
      content: newMessage.trim(),
    });

    setNewMessage('');
    setSendingMessage(false);
    const updatedMessages = await communicationService.getOrderMessages(order.id);
    setMessages(updatedMessages);
    onOrderUpdated();
  };

  // Status badge colors
  const statusColors: Record<string, string> = {
    pendente: 'bg-amber-100 text-amber-800 border-amber-200',
    confirmado: 'bg-blue-100 text-blue-800 border-blue-200',
    em_producao: 'bg-lavanda-faint text-lavanda-dark border-lavanda/40',
    aguardando_material: 'bg-orange-100 text-orange-800 border-orange-200',
    finalizado: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    entregue: 'bg-verde-faint text-verde-dark border-verde/40',
    atrasado: 'bg-red-100 text-red-800 border-red-200',
    cancelado: 'bg-gray-100 text-gray-800 border-gray-200',
  };

  const priorityLabels: Record<string, { label: string; color: string }> = {
    baixa: { label: 'Baixa', color: 'bg-slate-100 text-slate-700' },
    normal: { label: 'Normal', color: 'bg-blue-50 text-blue-700' },
    alta: { label: 'Alta', color: 'bg-amber-100 text-amber-800' },
    urgente: { label: 'Urgente', color: 'bg-rose-100 text-rose-800 animate-pulse' },
  };

  const sanitizePhotoUrl = (url: string) => {
    if (url.includes('1535141192574') || url.includes('placeholder-image')) {
      return 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80';
    }
    return url;
  };

  // Collect all cake reference photos
  const cakePhotos: string[] = [];
  if (order?.cakes) {
    order.cakes.forEach((c) => {
      if (c.reference_images && c.reference_images.length > 0) {
        c.reference_images.forEach((img) => cakePhotos.push(sanitizePhotoUrl(img)));
      }
    });
  }
  // Also fallback to order general reference images if cake has none
  const allReferencePhotos = (cakePhotos.length > 0 ? cakePhotos : (order?.reference_images || [])).map(sanitizePhotoUrl);

  const totalSweetsCount = order?.items?.reduce((sum, i) => sum + Number(i.quantity || 0), 0) || 0;

  return (
    <div className="fixed inset-0 z-50 bg-grafite/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-3xl max-w-4xl w-full h-[94vh] shadow-dropdown border border-creme-dark flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="px-6 py-4 border-b border-creme-dark flex items-center justify-between bg-creme-light">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-rose text-white flex items-center justify-center font-bold shadow-card">
              <span className="font-serif text-sm">DE</span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="font-serif text-lg sm:text-xl font-bold text-grafite">
                  Pedido #{order?.order_number || '...'}
                </h2>
                {order && (
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusColors[order.status] || 'bg-creme text-grafite'}`}>
                    {order.status.toUpperCase().replace('_', ' ')}
                  </span>
                )}
                {order?.priority && order.priority !== 'normal' && (
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${priorityLabels[order.priority]?.color}`}>
                    {priorityLabels[order.priority]?.label.toUpperCase()}
                  </span>
                )}
              </div>
              <p className="text-xs text-grafite-muted">
                {order?.customer_name} • Tema: {order?.theme} • Evento: {order?.event_date ? new Date(order.event_date + 'T00:00:00').toLocaleDateString('pt-BR') : ''}
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            <button
              onClick={() => order && onEdit(order)}
              className="p-2 rounded-xl text-grafite-light hover:text-rose hover:bg-white border border-creme-dark transition-all"
              title="Editar Encomenda"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              onClick={handleDuplicate}
              className="p-2 rounded-xl text-grafite-light hover:text-lavanda hover:bg-white border border-creme-dark transition-all"
              title="Duplicar Encomenda"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              onClick={() => window.print()}
              className="p-2 rounded-xl text-grafite-light hover:text-verde hover:bg-white border border-creme-dark transition-all"
              title="Imprimir Comanda A4"
            >
              <Printer className="w-4 h-4" />
            </button>
            {currentUser?.role === 'admin' && (
              <button
                onClick={handleArchive}
                className="p-2 rounded-xl text-grafite-light hover:text-rose-dark hover:bg-white border border-creme-dark transition-all"
                title="Mover para Lixeira"
              >
                <Archive className="w-4 h-4" />
              </button>
            )}
            <button onClick={onClose} className="p-2 rounded-full hover:bg-creme text-grafite-muted">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-creme-dark px-4 sm:px-6 bg-creme-light/40 space-x-1 sm:space-x-2 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setActiveTab('comanda')}
            className={`py-3 px-3.5 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-all ${
              activeTab === 'comanda'
                ? 'border-rose text-rose font-bold bg-white/60 rounded-t-xl shadow-xs'
                : 'border-transparent text-grafite-muted hover:text-grafite'
            }`}
          >
            <ClipboardList className="w-4 h-4 text-rose" />
            <span>Comanda de Produção</span>
            <span className="text-[10px] bg-rose-faint text-rose-dark px-1.5 py-0.5 rounded-full font-bold">
              Execução
            </span>
          </button>
          <button
            onClick={() => setActiveTab('detalhes')}
            className={`py-3 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap ${
              activeTab === 'detalhes' ? 'border-rose text-rose font-bold' : 'border-transparent text-grafite-muted hover:text-grafite'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Ficha Geral</span>
          </button>
          <button
            onClick={() => setActiveTab('confeitaria')}
            className={`py-3 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap ${
              activeTab === 'confeitaria' ? 'border-rose text-rose font-bold' : 'border-transparent text-grafite-muted hover:text-grafite'
            }`}
          >
            <CakeIcon className="w-4 h-4" />
            <span>Confeitaria ({order?.cakes?.length || 0})</span>
          </button>
          <button
            onClick={() => setActiveTab('papelaria')}
            className={`py-3 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap ${
              activeTab === 'papelaria' ? 'border-rose text-rose font-bold' : 'border-transparent text-grafite-muted hover:text-grafite'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Papelaria ({order?.paperwork_demands?.length || 0})</span>
          </button>
          <button
            onClick={() => setActiveTab('mensagens')}
            className={`py-3 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap ${
              activeTab === 'mensagens' ? 'border-rose text-rose font-bold' : 'border-transparent text-grafite-muted hover:text-grafite'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Mural Interno ({messages.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('historico')}
            className={`py-3 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap ${
              activeTab === 'historico' ? 'border-rose text-rose font-bold' : 'border-transparent text-grafite-muted hover:text-grafite'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Histórico ({logs.length})</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loading ? (
            <div className="py-20 text-center text-xs text-grafite-muted">Carregando dados da encomenda...</div>
          ) : !order ? (
            <div className="py-20 text-center text-xs text-rose-dark">Encomenda não encontrada.</div>
          ) : (
            <>
              {/* TAB 0: COMANDA DE PRODUÇÃO (VISÃO OPERACIONAL COMPLETA) */}
              {activeTab === 'comanda' && (
                <div className="space-y-6">
                  {/* Top Notification Banner / Quick Summary */}
                  <div className="bg-gradient-to-r from-rose-light/30 via-creme-light to-lavanda-faint/30 p-4 sm:p-5 rounded-3xl border border-rose/20 shadow-soft">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-creme-dark">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-serif text-base sm:text-lg font-bold text-grafite">
                            Comanda Operacional #{order.order_number}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusColors[order.status] || 'bg-creme text-grafite'}`}>
                            {order.status.toUpperCase().replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-grafite-light mt-0.5">
                          Ficha de fabricação organizada por bancada para execução precisa do pedido.
                        </p>
                      </div>

                      <button
                        onClick={() => window.print()}
                        className="self-start sm:self-auto px-3.5 py-1.5 rounded-xl bg-white border border-creme-dark text-grafite text-xs font-semibold hover:border-rose hover:text-rose flex items-center space-x-1.5 shadow-xs transition-all"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Imprimir Comanda A4</span>
                      </button>
                    </div>

                    {/* Quick Metadata Chips */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 text-xs">
                      <div className="p-2.5 bg-white/80 rounded-2xl border border-creme-dark">
                        <span className="text-[10px] font-bold text-grafite-muted uppercase tracking-wider block flex items-center space-x-1">
                          <Calendar className="w-3 h-3 text-rose" />
                          <span>Data do Evento</span>
                        </span>
                        <p className="font-bold text-grafite mt-0.5">
                          {order.event_date ? new Date(order.event_date + 'T00:00:00').toLocaleDateString('pt-BR') : 'Não definida'}
                        </p>
                      </div>

                      <div className="p-2.5 bg-white/80 rounded-2xl border border-creme-dark">
                        <span className="text-[10px] font-bold text-grafite-muted uppercase tracking-wider block flex items-center space-x-1">
                          <Clock className="w-3 h-3 text-verde" />
                          <span>Horário de Saída</span>
                        </span>
                        <p className="font-bold text-grafite mt-0.5">
                          {order.pickup_time || order.dispatch_time || '14:00'}
                        </p>
                      </div>

                      <div className="p-2.5 bg-white/80 rounded-2xl border border-creme-dark">
                        <span className="text-[10px] font-bold text-grafite-muted uppercase tracking-wider block flex items-center space-x-1">
                          {order.modality === 'entrega' ? <Truck className="w-3 h-3 text-lavanda" /> : <ShoppingBag className="w-3 h-3 text-rose" />}
                          <span>Modalidade</span>
                        </span>
                        <p className="font-bold text-grafite mt-0.5 capitalize">
                          {order.modality === 'entrega' ? 'Entrega em domicílio' : 'Retirada no Atelier'}
                        </p>
                      </div>

                      <div className="p-2.5 bg-white/80 rounded-2xl border border-creme-dark">
                        <span className="text-[10px] font-bold text-grafite-muted uppercase tracking-wider block flex items-center space-x-1">
                          <User className="w-3 h-3 text-grafite-light" />
                          <span>Cliente</span>
                        </span>
                        <div className="flex items-center justify-between mt-0.5">
                          <p className="font-bold text-grafite truncate max-w-[100px]">{order.customer_name}</p>
                          {order.customer_phone && (
                            <a
                              href={`https://wa.me/55${order.customer_phone.replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] text-verde hover:underline font-bold"
                              title="Chamar no WhatsApp"
                            >
                              WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Delivery address banner if delivery */}
                    {order.modality === 'entrega' && order.delivery_address && (
                      <div className="mt-2.5 p-2.5 bg-white/90 rounded-2xl border border-lavanda/30 flex items-center space-x-2 text-xs">
                        <MapPin className="w-4 h-4 text-lavanda-dark shrink-0" />
                        <span className="font-semibold text-grafite">Endereço de Entrega:</span>
                        <span className="text-grafite-light">{order.delivery_address}</span>
                      </div>
                    )}
                  </div>

                  {/* FOTO DO MODELO DO BOLO / INSPIRAÇÃO VISUAL */}
                  <div className="bg-white rounded-3xl p-5 border border-creme-dark shadow-soft space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-creme-dark">
                      <div className="flex items-center space-x-2">
                        <div className="w-7 h-7 rounded-xl bg-rose-faint text-rose flex items-center justify-center">
                          <Camera className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-serif text-sm font-bold text-grafite">
                            Modelo do Bolo & Fotos de Referência
                          </h3>
                          <p className="text-[11px] text-grafite-muted">
                            Acompanhe o modelo escolhido pela cliente durante toda a decoração
                          </p>
                        </div>
                      </div>

                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-creme text-grafite-light border border-creme-dark">
                        {allReferencePhotos.length} {allReferencePhotos.length === 1 ? 'foto anexada' : 'fotos anexadas'}
                      </span>
                    </div>

                    {allReferencePhotos.length > 0 ? (
                      <div>
                        {/* Gallery Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {allReferencePhotos.map((photoUrl, idx) => (
                            <div
                              key={idx}
                              onClick={() => setZoomedImage(photoUrl)}
                              className="group relative aspect-square rounded-2xl overflow-hidden border-2 border-creme-dark hover:border-rose bg-creme-light cursor-pointer transition-all shadow-xs"
                            >
                              <img
                                src={photoUrl}
                                alt={`Modelo do Bolo ${idx + 1}`}
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80';
                                }}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                              <div className="absolute inset-0 bg-grafite/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="p-2 rounded-xl bg-white text-grafite shadow-md flex items-center space-x-1 text-[11px] font-bold">
                                  <Maximize2 className="w-3.5 h-3.5 text-rose" />
                                  <span>Ampliar</span>
                                </span>
                              </div>
                              {idx === 0 && (
                                <span className="absolute top-2 left-2 bg-rose text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                                  Modelo Principal
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                        <p className="text-[11px] text-grafite-muted mt-2 italic">
                          💡 Dica: Clique na foto para abrir em tamanho grande na tela enquanto confeita.
                        </p>
                      </div>
                    ) : (
                      <div className="p-6 bg-creme-light rounded-2xl border border-dashed border-creme-dark text-center">
                        <Camera className="w-8 h-8 text-grafite-muted mx-auto mb-2" />
                        <p className="text-xs font-semibold text-grafite">Nenhuma foto de modelo do bolo anexada.</p>
                        <p className="text-[11px] text-grafite-muted mt-0.5">
                          Você pode adicionar a foto do bolo clicando no botão "Editar Encomenda" no topo.
                        </p>
                        <button
                          onClick={() => onEdit(order)}
                          className="mt-3 px-3 py-1.5 rounded-xl bg-white border border-rose/30 text-rose font-bold text-xs hover:bg-rose hover:text-white transition-all shadow-xs"
                        >
                          Adicionar Foto do Bolo
                        </button>
                      </div>
                    )}
                  </div>

                  {/* ESTAÇÃO 1: BOLO & CONFEITARIA */}
                  <div className="bg-white rounded-3xl p-5 border border-creme-dark shadow-soft space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-creme-dark">
                      <div className="flex items-center space-x-2">
                        <div className="w-7 h-7 rounded-xl bg-rose text-white flex items-center justify-center shadow-xs">
                          <CakeIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-serif text-sm font-bold text-grafite">
                            Estação 1 — Bolo & Confeitaria
                          </h3>
                          <p className="text-[11px] text-grafite-muted">
                            Especificações técnicas, montagem e checklist de preparo
                          </p>
                        </div>
                      </div>

                      <span className="text-xs font-bold text-rose-dark bg-rose-faint px-2.5 py-1 rounded-full">
                        {order.cakes?.length || 0} {order.cakes?.length === 1 ? 'Bolo' : 'Bolos'}
                      </span>
                    </div>

                    {order.cakes && order.cakes.length > 0 ? (
                      order.cakes.map((cake, cIdx) => (
                        <div key={cIdx} className="p-4 bg-creme-light rounded-2xl border border-creme-dark space-y-3">
                          {/* Cake Title */}
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-grafite flex items-center space-x-1.5">
                              <span className="w-5 h-5 rounded-full bg-rose text-white flex items-center justify-center text-[10px]">
                                {cIdx + 1}
                              </span>
                              <span>{cake.cake_type} ({cake.weight_kg} kg)</span>
                            </span>
                            <span className="text-[11px] font-bold text-grafite-light">
                              {cake.tier_count} {cake.tier_count === 1 ? 'andar' : 'andares'} • {cake.shape}
                            </span>
                          </div>

                          {/* Technical Grid */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs p-3 bg-white rounded-xl border border-creme-dark">
                            <div>
                              <span className="text-[10px] text-grafite-muted font-bold uppercase block">Massa</span>
                              <span className="font-semibold text-grafite">{cake.batter || 'Padrão'}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-grafite-muted font-bold uppercase block">Recheios</span>
                              <span className="font-semibold text-rose-dark">{cake.fillings || 'Não especificado'}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-grafite-muted font-bold uppercase block">Cobertura</span>
                              <span className="font-semibold text-grafite">
                                {cake.frosting} {cake.chantininho ? '• Chantininho' : ''} {cake.pasta_americana ? '• Pasta Americana' : ''}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-grafite-muted font-bold uppercase block">Cores & Decoração</span>
                              <span className="font-semibold text-grafite">{cake.colors || order.colors || 'Padrão tema'}</span>
                            </div>
                            <div className="col-span-2">
                              <span className="text-[10px] text-grafite-muted font-bold uppercase block">Inscrição no Bolo (Nome & Idade)</span>
                              <span className="font-bold text-lavanda-dark text-xs">
                                {cake.name_and_age ? `"${cake.name_and_age}"` : 'Sem inscrição específica'}
                              </span>
                            </div>
                          </div>

                          {/* Special Notes on Cake */}
                          {cake.special_notes && (
                            <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900">
                              <b>Observação do Bolo:</b> {cake.special_notes}
                            </div>
                          )}

                          {/* Cake Checklist */}
                          <div className="pt-2">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-bold text-grafite flex items-center space-x-1.5">
                                <CheckSquare className="w-3.5 h-3.5 text-verde" />
                                <span>Checklist de Produção do Bolo (clique para marcar):</span>
                              </span>
                              <span className="text-[11px] font-bold text-verde-dark">
                                {cake.checklist?.filter((s) => s.done).length || 0} de {cake.checklist?.length || 0} concluídos
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                              {cake.checklist?.map((step, sIdx) => (
                                <button
                                  key={sIdx}
                                  onClick={() => handleToggleCakeStep(cIdx, sIdx)}
                                  className={`flex items-center space-x-2 p-2 rounded-xl border text-left text-xs transition-all ${
                                    step.done
                                      ? 'bg-verde-faint text-verde-dark border-verde/40 shadow-xs'
                                      : 'bg-white text-grafite border-creme-dark hover:border-rose/40'
                                  }`}
                                >
                                  {step.done ? (
                                    <CheckSquare className="w-4 h-4 text-verde shrink-0" />
                                  ) : (
                                    <Square className="w-4 h-4 text-grafite-muted shrink-0" />
                                  )}
                                  <span className={`truncate ${step.done ? 'line-through opacity-75' : 'font-medium'}`}>
                                    {step.title}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-6 text-xs text-grafite-muted italic bg-creme-light rounded-2xl">
                        Nenhum bolo cadastrado nesta encomenda (apenas doces/papelaria).
                      </div>
                    )}
                  </div>

                  {/* ESTAÇÃO 2: DOCES TRADICIONAIS & PERSONALIZADOS */}
                  <div className="bg-white rounded-3xl p-5 border border-creme-dark shadow-soft space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-creme-dark">
                      <div className="flex items-center space-x-2">
                        <div className="w-7 h-7 rounded-xl bg-lavanda text-white flex items-center justify-center shadow-xs">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-serif text-sm font-bold text-grafite">
                            Estação 2 — Doces & Personalizados
                          </h3>
                          <p className="text-[11px] text-grafite-muted">
                            Quantidades exatas a serem moldadas, recheadas e decoradas
                          </p>
                        </div>
                      </div>

                      <span className="text-xs font-bold text-lavanda-dark bg-lavanda-faint px-2.5 py-1 rounded-full">
                        Total: {totalSweetsCount} doces
                      </span>
                    </div>

                    {order.items && order.items.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {order.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="p-3 bg-creme-light rounded-2xl border border-creme-dark flex items-start justify-between shadow-xs"
                          >
                            <div>
                              <div className="flex items-center space-x-1.5">
                                <span className="w-7 h-7 rounded-xl bg-white border border-creme-dark flex items-center justify-center font-bold text-xs text-rose">
                                  {item.quantity}
                                </span>
                                <div>
                                  <h4 className="font-bold text-xs text-grafite leading-tight">{item.item_name}</h4>
                                  <span className="text-[10px] text-grafite-muted capitalize">
                                    {item.category || item.sector}
                                  </span>
                                </div>
                              </div>
                              {item.notes && (
                                <p className="text-[11px] text-rose-dark italic mt-1.5 pl-1 border-l-2 border-rose/30">
                                  {item.notes}
                                </p>
                              )}
                            </div>

                            <span className="text-[10px] font-bold text-verde-dark bg-verde-faint px-2 py-0.5 rounded-full shrink-0">
                              Qtd: {item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-xs text-grafite-muted italic bg-creme-light rounded-2xl">
                        Nenhum doce avulso ou kit nesta encomenda.
                      </div>
                    )}
                  </div>

                  {/* ESTAÇÃO 3: PAPELARIA & TOPO DE BOLO */}
                  <div className="bg-white rounded-3xl p-5 border border-creme-dark shadow-soft space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-creme-dark">
                      <div className="flex items-center space-x-2">
                        <div className="w-7 h-7 rounded-xl bg-verde text-white flex items-center justify-center shadow-xs">
                          <Scissors className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-serif text-sm font-bold text-grafite">
                            Estação 3 — Papelaria & Topo de Bolo
                          </h3>
                          <p className="text-[11px] text-grafite-muted">
                            Materiais, topos em camadas, apliques e saias solicitadas
                          </p>
                        </div>
                      </div>

                      <span className="text-xs font-bold text-verde-dark bg-verde-faint px-2.5 py-1 rounded-full">
                        {order.paperwork_demands?.length || 0} demandas vinculadas
                      </span>
                    </div>

                    {order.paperwork_demands && order.paperwork_demands.length > 0 ? (
                      <div className="space-y-2.5">
                        {order.paperwork_demands.map((demand) => (
                          <div
                            key={demand.id}
                            className="p-3.5 bg-creme-light rounded-2xl border border-creme-dark flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div>
                              <div className="flex items-center space-x-2">
                                <h4 className="font-bold text-xs text-grafite">{demand.title}</h4>
                                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-lavanda text-white">
                                  🌸 {demand.assigned_to || 'Lívia'}
                                </span>
                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                  demand.status === 'recebido_confeitaria'
                                    ? 'bg-verde-faint text-verde-dark'
                                    : 'bg-lavanda-faint text-lavanda-dark'
                                }`}>
                                  {demand.status.replace('_', ' ').toUpperCase()}
                                </span>
                              </div>
                              <p className="text-[11px] text-grafite-light mt-0.5">
                                Quantidade: <b>{demand.quantity}</b> | Dimensões: {demand.dimensions || 'Padrão'} | Papel: {demand.paper_type || 'Color Plus'}
                              </p>
                              {demand.notes && (
                                <p className="text-[11px] text-lavanda-dark font-medium mt-1 bg-white/80 p-1.5 rounded-lg border border-lavanda/20">
                                  <b>Instruções p/ {demand.assigned_to || 'Lívia'}:</b> {demand.notes}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center space-x-2 self-end sm:self-auto">
                              <span className="text-[11px] font-bold text-grafite-muted">
                                Prazo Bancada: <b>{demand.delivery_to_kitchen_time || '12:00'}</b>
                              </span>
                              {demand.status !== 'recebido_confeitaria' ? (
                                <button
                                  onClick={() => handleConfirmPaperworkReceived(demand.id)}
                                  disabled={stationeryLoading === demand.id}
                                  className="px-2.5 py-1 rounded-xl bg-white border border-verde/40 text-verde-dark text-[11px] font-bold hover:bg-verde hover:text-white transition-all shadow-xs"
                                >
                                  {stationeryLoading === demand.id ? 'Salvando...' : 'Confirmar Recebimento'}
                                </button>
                              ) : (
                                <span className="flex items-center space-x-1 text-[11px] font-bold text-verde">
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Recebido</span>
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-xs text-grafite-muted italic bg-creme-light rounded-2xl">
                        Nenhum item de papelaria vinculado a esta encomenda.
                      </div>
                    )}
                  </div>

                  {/* ESTAÇÃO 4: EXPEDIÇÃO, EMBALAGEM & CONFERÊNCIA FINAL */}
                  <div className="bg-white rounded-3xl p-5 border border-creme-dark shadow-soft space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-creme-dark">
                      <div className="flex items-center space-x-2">
                        <div className="w-7 h-7 rounded-xl bg-grafite text-white flex items-center justify-center shadow-xs">
                          <PackageCheck className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-serif text-sm font-bold text-grafite">
                            Estação 4 — Expedição, Embalagem & Conferência
                          </h3>
                          <p className="text-[11px] text-grafite-muted">
                            Conferência final antes da entrega ou retirada no balcão
                          </p>
                        </div>
                      </div>

                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-creme text-grafite-light">
                        {order.modality === 'entrega' ? '🚚 Para Entrega' : '🛍️ Para Retirada'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 bg-creme-light rounded-2xl border border-creme-dark space-y-1.5">
                        <span className="font-bold text-grafite block uppercase tracking-wider text-[10px]">
                          Checklist de Saída
                        </span>
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input type="checkbox" className="rounded text-rose focus:ring-rose" />
                          <span>Cakeboard limpo e bolo centralizado</span>
                        </label>
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input type="checkbox" className="rounded text-rose focus:ring-rose" />
                          <span>Caixas de doces etiquetadas com nome e tema</span>
                        </label>
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input type="checkbox" className="rounded text-rose focus:ring-rose" />
                          <span>Topo de bolo posicionado ou embalado com segurança</span>
                        </label>
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input type="checkbox" className="rounded text-rose focus:ring-rose" />
                          <span>Velas e itens de corte conferidos</span>
                        </label>
                      </div>

                      <div className="p-3 bg-creme-light rounded-2xl border border-creme-dark space-y-1.5">
                        <span className="font-bold text-grafite block uppercase tracking-wider text-[10px]">
                          Instruções de Transporte & Entrega
                        </span>
                        <p className="text-[11px] text-grafite-light">
                          • Manter caixa sempre nivelada no piso do carro com ar condicionado ligado.
                        </p>
                        <p className="text-[11px] text-grafite-light">
                          • Manter refrigerado até 30 minutos antes do evento.
                        </p>
                        {order.general_notes && (
                          <div className="mt-2 pt-2 border-t border-creme-dark">
                            <span className="text-[10px] font-bold text-rose-dark uppercase block">
                              Observações do Pedido:
                            </span>
                            <p className="text-[11px] text-grafite italic">{order.general_notes}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 1: FICHA GERAL */}
              {activeTab === 'detalhes' && (
                <div className="space-y-6">
                  {/* Grid Informações Principais */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-creme-light rounded-2xl border border-creme-dark space-y-2">
                      <h4 className="text-xs font-bold text-grafite uppercase tracking-wider mb-2">Dados da Cliente</h4>
                      <p className="text-xs"><b>Nome:</b> {order.customer_name}</p>
                      <p className="text-xs"><b>Telefone:</b> {order.customer_phone}</p>
                      <p className="text-xs"><b>Aniversariante:</b> {order.birthday_person} {order.age ? `(${order.age} anos)` : ''}</p>
                      <p className="text-xs"><b>Tipo de Evento:</b> {order.event_type}</p>
                    </div>

                    <div className="p-4 bg-creme-light rounded-2xl border border-creme-dark space-y-2">
                      <h4 className="text-xs font-bold text-grafite uppercase tracking-wider mb-2">Tema & Logística</h4>
                      <p className="text-xs"><b>Tema:</b> {order.theme}</p>
                      <p className="text-xs"><b>Cores:</b> {order.colors || 'Padrão tema'}</p>
                      <p className="text-xs"><b>Modalidade:</b> {order.modality === 'entrega' ? `Entrega em: ${order.delivery_address || 'Endereço não informado'}` : 'Retirada no Atelier'}</p>
                      <p className="text-xs"><b>Horário Previsto:</b> {order.pickup_time || 'Não especificado'}</p>
                    </div>
                  </div>

                  {/* Resumo de Produtos e Doces */}
                  <div className="p-4 bg-white rounded-2xl border border-creme-dark shadow-soft">
                    <h4 className="text-xs font-bold text-grafite uppercase tracking-wider mb-3">Doces & Personalizados Contratados</h4>
                    {order.items && order.items.length > 0 ? (
                      <div className="divide-y divide-creme-dark">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                            <div>
                              <span className="font-bold text-grafite">{item.quantity}x {item.item_name}</span>
                              {item.notes && <p className="text-[11px] text-grafite-muted italic">{item.notes}</p>}
                            </div>
                            <span className="font-semibold text-grafite">
                              R$ {(Number(item.quantity) * Number(item.unit_price)).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-grafite-muted italic">Nenhum doce avulso ou kit nesta encomenda.</p>
                    )}
                  </div>

                  {/* Fotos de Referência */}
                  {allReferencePhotos.length > 0 && (
                    <div className="p-4 bg-creme-light rounded-2xl border border-creme-dark">
                      <h4 className="text-xs font-bold text-grafite uppercase tracking-wider mb-2">Fotos de Referência & Modelo</h4>
                      <div className="flex flex-wrap gap-2">
                        {allReferencePhotos.map((img, i) => (
                          <div
                            key={i}
                            onClick={() => setZoomedImage(img)}
                            className="w-24 h-24 rounded-xl overflow-hidden border border-creme-dark bg-white cursor-pointer hover:border-rose transition-all"
                          >
                            <img src={img} alt="Referência" className="w-full h-full object-cover hover:scale-105 transition-transform" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Observações */}
                  {order.general_notes && (
                    <div className="p-4 bg-rose-faint/50 rounded-2xl border border-rose/20">
                      <h4 className="text-xs font-bold text-rose-dark uppercase tracking-wider mb-1">Observações da Encomenda</h4>
                      <p className="text-xs text-grafite leading-relaxed whitespace-pre-wrap">{order.general_notes}</p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: CONFEITARIA & BOLOS */}
              {activeTab === 'confeitaria' && (
                <div className="space-y-6">
                  {order.cakes && order.cakes.length > 0 ? (
                    order.cakes.map((cake, cIdx) => (
                      <div key={cIdx} className="p-5 bg-creme-light rounded-2xl border border-creme-dark space-y-4">
                        <div className="flex items-center justify-between pb-2 border-b border-creme-dark">
                          <h4 className="font-serif text-sm font-bold text-grafite flex items-center space-x-2">
                            <CakeIcon className="w-4 h-4 text-rose" />
                            <span>Bolo #{cIdx + 1} — {cake.cake_type} ({cake.weight_kg} kg)</span>
                          </h4>
                          <span className="text-xs font-bold text-rose-dark">R$ {Number(cake.unit_price).toFixed(2)}</span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                          <p><b>Massa:</b> {cake.batter}</p>
                          <p><b>Recheios:</b> {cake.fillings}</p>
                          <p><b>Cobertura:</b> {cake.frosting}</p>
                          <p><b>Andares:</b> {cake.tier_count}</p>
                          <p><b>Formato:</b> {cake.shape}</p>
                          <p><b>Nome/Idade:</b> {cake.name_and_age || 'Não informado'}</p>
                        </div>

                        {cake.reference_images && cake.reference_images.length > 0 && (
                          <div className="pt-2">
                            <span className="text-xs font-bold text-grafite block mb-1">Fotos do Modelo Deste Bolo:</span>
                            <div className="flex flex-wrap gap-2">
                              {cake.reference_images.map((img, i) => (
                                <img
                                  key={i}
                                  src={img}
                                  alt="Modelo"
                                  onClick={() => setZoomedImage(img)}
                                  className="w-20 h-20 rounded-xl object-cover border border-creme-dark cursor-pointer hover:border-rose transition-all"
                                />
                              ))}
                            </div>
                          </div>
                        )}

                        {cake.cake_topper && (
                          <div className="p-3 bg-lavanda-faint rounded-xl border border-lavanda/30 text-xs">
                            <span className="font-bold text-lavanda-dark block mb-1">Topo de Bolo Solicitado à Papelaria:</span>
                            <p className="text-grafite-light">{cake.topper_notes || 'Conforme tema e cores do pedido'}</p>
                          </div>
                        )}

                        {/* Interactive checklist */}
                        <div className="pt-2">
                          <span className="text-xs font-bold text-grafite block mb-2">Checklist de Produção (Clique para alternar status):</span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                            {cake.checklist?.map((step, sIdx) => (
                              <button
                                key={sIdx}
                                onClick={() => handleToggleCakeStep(cIdx, sIdx)}
                                className={`flex items-center space-x-2 p-2 rounded-xl border text-left text-xs transition-all ${
                                  step.done
                                    ? 'bg-verde-faint text-verde-dark border-verde/40'
                                    : 'bg-white text-grafite border-creme-dark hover:bg-creme'
                                }`}
                              >
                                {step.done ? (
                                  <CheckSquare className="w-4 h-4 text-verde shrink-0" />
                                ) : (
                                  <Square className="w-4 h-4 text-grafite-muted shrink-0" />
                                )}
                                <span className={step.done ? 'line-through opacity-75' : ''}>{step.title}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-xs text-grafite-muted">Nenhum bolo cadastrado nesta encomenda.</div>
                  )}
                </div>
              )}

              {/* TAB 3: PAPELARIA DEMANDAS */}
              {activeTab === 'papelaria' && (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-grafite uppercase tracking-wider">Demandas Geradas para a Papelaria</h4>
                  {order.paperwork_demands && order.paperwork_demands.length > 0 ? (
                    <div className="space-y-3">
                      {order.paperwork_demands.map((demand) => (
                        <div key={demand.id} className="p-4 bg-creme-light rounded-2xl border border-creme-dark flex items-start justify-between">
                          <div>
                            <div className="flex items-center space-x-2">
                              <h5 className="text-xs font-bold text-grafite">{demand.title}</h5>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-lavanda-faint text-lavanda-dark">
                                {demand.status.replace('_', ' ').toUpperCase()}
                              </span>
                            </div>
                            <p className="text-xs text-grafite-light mt-1">
                              Quantidade: <b>{demand.quantity}</b> | Produzidos: <b>{demand.produced_quantity}</b> | Separados: <b>{demand.separated_quantity}</b>
                            </p>
                            {demand.paper_type && <p className="text-[11px] text-grafite-muted mt-0.5">Papel: {demand.paper_type}</p>}
                          </div>
                          <span className="text-[11px] font-bold text-rose">
                            Entrega à Confeitaria: {demand.delivery_to_kitchen_time || '12:00'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-grafite-muted italic">Nenhuma demanda de papelaria vinculada.</p>
                  )}
                </div>
              )}

              {/* TAB 4: MURAL DE MENSAGENS INTERNO */}
              {activeTab === 'mensagens' && (
                <div className="flex flex-col h-[400px]">
                  <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                    {messages.length === 0 ? (
                      <div className="text-center py-10 text-xs text-grafite-muted italic">
                        Nenhuma mensagem ou recado interno registrado para esta encomenda.
                      </div>
                    ) : (
                      messages.map((m) => (
                        <div key={m.id} className="p-3 bg-creme-light rounded-2xl border border-creme-dark">
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="font-bold text-grafite">
                              {m.sender_name} ({m.sender_role})
                            </span>
                            <span className="text-grafite-muted">
                              {new Date(m.created_at).toLocaleString('pt-BR')}
                            </span>
                          </div>
                          <p className="text-xs text-grafite whitespace-pre-wrap">{m.content}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleSendMessage} className="mt-4 flex items-center space-x-2">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Escreva uma mensagem interna sobre este pedido..."
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-creme-dark bg-creme-light text-xs text-grafite focus:ring-1 focus:ring-rose"
                    />
                    <button
                      type="submit"
                      disabled={sendingMessage || !newMessage.trim()}
                      className="px-4 py-2.5 rounded-xl bg-rose text-white text-xs font-semibold hover:bg-rose-dark disabled:opacity-50 flex items-center space-x-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Enviar</span>
                    </button>
                  </form>
                </div>
              )}

              {/* TAB 5: HISTÓRICO DE ALTERAÇÕES */}
              {activeTab === 'historico' && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-grafite uppercase tracking-wider">Trilha de Auditoria do Pedido</h4>
                  {logs.length === 0 ? (
                    <p className="text-xs text-grafite-muted italic">Nenhuma atividade registrada ainda.</p>
                  ) : (
                    <div className="space-y-2">
                      {logs.map((log) => (
                        <div key={log.id} className="p-3 bg-creme-light rounded-xl border border-creme-dark text-xs flex items-start justify-between">
                          <div>
                            <span className="font-bold text-rose-dark block">{log.action}</span>
                            <p className="text-grafite text-[11px] mt-0.5">{log.details}</p>
                            <span className="text-[10px] text-grafite-muted">Por: {log.user_name}</span>
                          </div>
                          <span className="text-[10px] text-grafite-muted shrink-0">
                            {new Date(log.created_at).toLocaleString('pt-BR')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Lightbox / Zoom Modal for Cake Model Photo */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-60 bg-grafite/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setZoomedImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] bg-transparent flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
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
                className="px-4 py-2 rounded-xl bg-rose text-white text-xs font-semibold hover:bg-rose-dark transition-all shadow-md"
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
