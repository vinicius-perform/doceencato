import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Calendar,
  Clock,
  Cake,
  Layers,
  Palette,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  ArrowRight,
  Truck,
  Filter
} from 'lucide-react';
import { Order, UserProfile, PaperworkDemand } from '../../types';
import { orderService } from '../../services/orderService';
import { stationeryService } from '../../services/stationeryService';
import { financeService } from '../../services/financeService';
import { useSync } from '../../contexts/SyncContext';
import { format, isToday, isThisWeek, isThisMonth, parseISO } from 'date-fns';

interface DashboardViewProps {
  onOpenOrder: (orderId: string) => void;
  onNavigateTab: (tab: any) => void;
  currentUser: UserProfile | null;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onOpenOrder,
  onNavigateTab,
  currentUser,
}) => {
  const { syncTick } = useSync();
  const [orders, setOrders] = useState<Order[]>([]);
  const [demands, setDemands] = useState<PaperworkDemand[]>([]);
  const [financials, setFinancials] = useState<{ totalContracted: number; pendingToReceive: number }>({
    totalContracted: 0,
    pendingToReceive: 0,
  });
  const [loading, setLoading] = useState(true);
  const [periodFilter, setPeriodFilter] = useState<'todos' | 'hoje' | 'semana' | 'mes'>('semana');

  const loadDashboardData = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const [ordersRes, demandsRes, finRes] = await Promise.all([
        orderService.getOrders(),
        stationeryService.getDemands(),
        financeService.getFinancialOverview(),
      ]);

      setOrders(ordersRes.data);
      setDemands(demandsRes.data);
      setFinancials(finRes);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData(syncTick > 0);
  }, [syncTick]);

  // Filter orders by selected period
  const filteredOrders = orders.filter((o) => {
    if (!o.event_date) return true;
    const date = parseISO(o.event_date);
    if (periodFilter === 'hoje') return isToday(date);
    if (periodFilter === 'semana') return isThisWeek(date, { weekStartsOn: 1 });
    if (periodFilter === 'mes') return isThisMonth(date);
    return true;
  });

  // Calculate real metrics
  const todayOrders = orders.filter((o) => o.event_date && isToday(parseISO(o.event_date)));
  const pendingOrders = filteredOrders.filter((o) => o.status === 'pendente');
  const inProductionOrders = filteredOrders.filter((o) => o.status === 'em_producao');
  const finishedOrders = filteredOrders.filter((o) => o.status === 'finalizado');
  const delayedOrders = filteredOrders.filter((o) => o.status === 'atrasado');

  // Cakes & sweets stats
  let totalCakes = 0;
  let totalKg = 0;
  let totalSweets = 0;

  filteredOrders.forEach((o) => {
    o.cakes?.forEach((c) => {
      totalCakes += Number(c.quantity || 1);
      totalKg += Number(c.weight_kg || 0) * Number(c.quantity || 1);
    });
    o.items?.forEach((i) => {
      totalSweets += Number(i.quantity || 0);
    });
  });

  // Paperwork demands active vs waiting reception
  const activeDemandsCount = demands.filter(
    (d) =>
      !['enviado', 'recebido_confeitaria'].includes(d.status) &&
      !['entregue', 'cancelado'].includes((d.order as any)?.status || '')
  ).length;
  const materialsWaitingReception = demands.filter(
    (d) => d.status === 'enviado' || d.status === 'pronto_envio'
  ).length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-rose-faint to-lavanda-faint p-6 rounded-3xl border border-rose-light/30 shadow-card">
        <div>
          <span className="text-[11px] font-bold text-rose-dark uppercase tracking-wider">
            Painel Geral Doce Encanto
          </span>
          <h2 className="font-serif text-2xl font-bold text-grafite mt-0.5">
            Olá, {currentUser?.full_name || 'Confeiteira(o)'}!
          </h2>
          <p className="text-xs text-grafite-muted mt-1">
            Aqui está o panorama em tempo real da produção, entregas e demandas de hoje e da semana.
          </p>
        </div>

        {/* Period Filter */}
        <div className="flex items-center space-x-1.5 bg-white p-1 rounded-2xl border border-creme-dark text-xs font-semibold shadow-soft">
          <button
            onClick={() => setPeriodFilter('hoje')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              periodFilter === 'hoje' ? 'bg-rose text-white shadow-soft' : 'text-grafite-muted'
            }`}
          >
            Hoje
          </button>
          <button
            onClick={() => setPeriodFilter('semana')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              periodFilter === 'semana' ? 'bg-rose text-white shadow-soft' : 'text-grafite-muted'
            }`}
          >
            Esta Semana
          </button>
          <button
            onClick={() => setPeriodFilter('mes')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              periodFilter === 'mes' ? 'bg-rose text-white shadow-soft' : 'text-grafite-muted'
            }`}
          >
            Este Mês
          </button>
          <button
            onClick={() => setPeriodFilter('todos')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              periodFilter === 'todos' ? 'bg-rose text-white shadow-soft' : 'text-grafite-muted'
            }`}
          >
            Todos
          </button>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Pedidos Hoje */}
        <div
          onClick={() => onNavigateTab('agenda')}
          className="p-5 bg-white rounded-3xl border border-creme-dark shadow-soft hover:shadow-card transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-rose mb-1">
            <span className="font-bold">Pedidos de Hoje</span>
            <Clock className="w-4 h-4" />
          </div>
          <p className="font-serif text-3xl font-bold text-grafite">{todayOrders.length}</p>
          <span className="text-[10px] text-grafite-muted">Entregas e retiradas do dia</span>
        </div>

        {/* Em Produção */}
        <div
          onClick={() => onNavigateTab('agenda')}
          className="p-5 bg-white rounded-3xl border border-creme-dark shadow-soft hover:shadow-card transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-lavanda mb-1">
            <span className="font-bold">Em Produção</span>
            <Layers className="w-4 h-4" />
          </div>
          <p className="font-serif text-3xl font-bold text-grafite">{inProductionOrders.length}</p>
          <span className="text-[10px] text-grafite-muted">{pendingOrders.length} aguardando início</span>
        </div>

        {/* Bolos & Quilos */}
        <div
          onClick={() => onNavigateTab('producao_semanal')}
          className="p-5 bg-white rounded-3xl border border-creme-dark shadow-soft hover:shadow-card transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-rose mb-1">
            <span className="font-bold">Bolos & Quilos</span>
            <Cake className="w-4 h-4" />
          </div>
          <p className="font-serif text-3xl font-bold text-grafite">
            {totalCakes} <span className="text-sm font-sans font-normal text-grafite-muted">({totalKg.toFixed(1)} kg)</span>
          </p>
          <span className="text-[10px] text-grafite-muted">{totalSweets} doces personalizados</span>
        </div>

        {/* 4th Card: Papelaria (apenas perfil Papelaria) ou Finalizados (Confeitaria/Admin) */}
        {currentUser?.role === 'papelaria' ? (
          <div
            onClick={() => onNavigateTab('papelaria')}
            className="p-5 bg-white rounded-3xl border border-creme-dark shadow-soft hover:shadow-card transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-verde mb-1">
              <span className="font-bold">Demandas Papelaria</span>
              <Palette className="w-4 h-4" />
            </div>
            <p className="font-serif text-3xl font-bold text-grafite">{activeDemandsCount}</p>
            <span className="text-[10px] text-verde font-semibold">
              {materialsWaitingReception} prontas para recebimento
            </span>
          </div>
        ) : (
          <div
            onClick={() => onNavigateTab('separacao')}
            className="p-5 bg-white rounded-3xl border border-creme-dark shadow-soft hover:shadow-card transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-verde mb-1">
              <span className="font-bold">Finalizados</span>
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <p className="font-serif text-3xl font-bold text-grafite">{finishedOrders.length}</p>
            <span className="text-[10px] text-verde font-semibold">
              Prontos para separação / entrega
            </span>
          </div>
        )}
      </div>

      {/* Row 2: Próximas Entregas & Alertas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Next Deliveries List (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-creme-dark p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-creme-dark">
            <h3 className="font-serif text-base font-bold text-grafite flex items-center space-x-2">
              <Truck className="w-4 h-4 text-rose" />
              <span>Próximas Entregas & Retiradas</span>
            </h3>
            <button
              onClick={() => onNavigateTab('agenda')}
              className="text-xs font-bold text-rose hover:underline flex items-center space-x-1"
            >
              <span>Ver agenda</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {filteredOrders.length === 0 ? (
            <p className="text-xs text-grafite-muted italic text-center py-8">
              Nenhuma entrega agendada no período selecionado.
            </p>
          ) : (
            <div className="divide-y divide-creme-dark">
              {filteredOrders.slice(0, 5).map((order) => (
                <div
                  key={order.id}
                  onClick={() => onOpenOrder(order.id)}
                  className="py-3 flex items-center justify-between hover:bg-creme-light px-3 rounded-xl cursor-pointer transition-colors"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-rose">{order.order_number}</span>
                      <span className="font-bold text-xs text-grafite">{order.customer_name}</span>
                      <span className="text-[11px] text-grafite-muted">({order.theme})</span>
                    </div>
                    <p className="text-[11px] text-grafite-muted mt-0.5">
                      Horário: <b>{order.pickup_time || '14:00'}</b> • {order.modality === 'entrega' ? 'Entrega' : 'Retirada'}
                    </p>
                  </div>

                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-creme text-grafite capitalize">
                    {order.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Alerts & Financials */}
        <div className="space-y-4">
          {/* Status Alert Box */}
          <div className="bg-white rounded-3xl border border-creme-dark p-6 shadow-soft space-y-3">
            <h4 className="font-bold text-xs text-grafite uppercase tracking-wider flex items-center space-x-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Atenção Operacional</span>
            </h4>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 flex justify-between items-center">
                <span>Pedidos Pendentes de Início:</span>
                <span className="font-bold">{pendingOrders.length}</span>
              </div>
              <div className="p-2.5 bg-lavanda-faint rounded-xl border border-lavanda/30 text-lavanda-dark flex justify-between items-center">
                <span>Materiais p/ Receber da Papelaria:</span>
                <span className="font-bold">{materialsWaitingReception}</span>
              </div>
            </div>
          </div>

          {/* Financial summary preview (conforme permissão do perfil) */}
          {currentUser?.role !== 'papelaria' ? (
            <div className="bg-white rounded-3xl border border-creme-dark p-6 shadow-soft space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-grafite uppercase tracking-wider flex items-center space-x-1.5">
                  <DollarSign className="w-4 h-4 text-verde" />
                  <span>Financeiro Resumido</span>
                </h4>
                <button
                  onClick={() => onNavigateTab('financeiro')}
                  className="text-[10px] font-bold text-rose hover:underline"
                >
                  Abrir
                </button>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between py-1">
                  <span className="text-grafite-muted">Contratado Total:</span>
                  <span className="font-bold text-grafite">R$ {financials.totalContracted.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-grafite-muted">Saldo a Receber:</span>
                  <span className="font-bold text-amber-800">R$ {financials.pendingToReceive.toFixed(2)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-creme-dark p-6 shadow-soft space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-grafite uppercase tracking-wider flex items-center space-x-1.5">
                  <Palette className="w-4 h-4 text-verde" />
                  <span>Topos & Papelaria (Lívia)</span>
                </h4>
                <button
                  onClick={() => onNavigateTab('papelaria')}
                  className="text-[10px] font-bold text-verde hover:underline"
                >
                  Abrir Kanban
                </button>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between py-1">
                  <span className="text-grafite-muted">Demandas Ativas:</span>
                  <span className="font-bold text-grafite">{activeDemandsCount} itens</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-grafite-muted">Prontas p/ Envio:</span>
                  <span className="font-bold text-verde">{materialsWaitingReception} itens</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
