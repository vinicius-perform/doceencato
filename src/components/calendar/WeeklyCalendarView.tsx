import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cake as CakeIcon,
  Layers,
  Palette,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Eye,
  DollarSign,
  PackageCheck,
  List,
  Calendar as CalendarIcon,
  Truck
} from 'lucide-react';
import { Order, UserProfile } from '../../types';
import { orderService } from '../../services/orderService';
import { useSync } from '../../contexts/SyncContext';
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  addDays,
  addWeeks,
  subWeeks,
  addMonths,
  subMonths,
  format,
  isSameDay,
  isToday,
  parseISO
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface WeeklyCalendarViewProps {
  onOpenOrder: (orderId: string) => void;
  currentUser: UserProfile | null;
}

type CalendarViewMode = 'hoje' | 'semana' | 'mes' | 'lista';
type PerspectiveMode = 'producao' | 'entrega';

export const WeeklyCalendarView: React.FC<WeeklyCalendarViewProps> = ({
  onOpenOrder,
  currentUser,
}) => {
  const { syncTick } = useSync();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<CalendarViewMode>('semana');
  const [perspective, setPerspective] = useState<PerspectiveMode>('producao');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch orders
  const loadCalendarOrders = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      // Fetch broad range around current date
      const start = format(subMonths(currentDate, 1), 'yyyy-MM-dd');
      const end = format(addMonths(currentDate, 2), 'yyyy-MM-dd');

      const res = await orderService.getOrders({
        startDate: start,
        endDate: end,
      });
      setOrders(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCalendarOrders(syncTick > 0);
  }, [currentDate, syncTick]);

  // Navigate dates
  const handlePrev = () => {
    if (viewMode === 'hoje') setCurrentDate(addDays(currentDate, -1));
    else if (viewMode === 'semana') setCurrentDate(subWeeks(currentDate, 1));
    else if (viewMode === 'mes') setCurrentDate(subMonths(currentDate, 1));
  };

  const handleNext = () => {
    if (viewMode === 'hoje') setCurrentDate(addDays(currentDate, 1));
    else if (viewMode === 'semana') setCurrentDate(addWeeks(currentDate, 1));
    else if (viewMode === 'mes') setCurrentDate(addMonths(currentDate, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Week days starting on Monday (weekStartsOn: 1)
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));

  // Filter orders for a specific day
  const getOrdersForDay = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return orders.filter((o) => {
      // In production perspective, match event_date or pickup_date
      return o.event_date === dateStr || o.pickup_date === dateStr;
    });
  };

  const statusColors: Record<string, { bg: string; text: string; border: string }> = {
    pendente: { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
    confirmado: { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200' },
    em_producao: { bg: 'bg-purple-50', text: 'text-purple-800', border: 'border-purple-200' },
    aguardando_material: { bg: 'bg-orange-50', text: 'text-orange-800', border: 'border-orange-200' },
    finalizado: { bg: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-200' },
    entregue: { bg: 'bg-teal-50', text: 'text-teal-800', border: 'border-teal-200' },
    atrasado: { bg: 'bg-rose-50', text: 'text-rose-800', border: 'border-rose-200' },
    cancelado: { bg: 'bg-gray-50', text: 'text-gray-800', border: 'border-gray-200' },
  };

  // Printable A4 handler
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Controls */}
      <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-creme-dark shadow-soft">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-rose text-white flex items-center justify-center font-bold shadow-card">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif text-lg font-bold text-grafite capitalize">
              {format(currentDate, "MMMM 'de' yyyy", { locale: ptBR })}
            </h2>
            <p className="text-xs text-grafite-muted">Agenda Semanal Confeitaria • Início na Segunda-feira</p>
          </div>
        </div>

        {/* View and Perspective toggles */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Perspective selector: Produção vs Entrega */}
          <div className="flex bg-creme-light p-1 rounded-xl border border-creme-dark text-xs">
            <button
              onClick={() => setPerspective('producao')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                perspective === 'producao' ? 'bg-rose text-white shadow-soft' : 'text-grafite-muted hover:text-grafite'
              }`}
            >
              Visão Produção
            </button>
            <button
              onClick={() => setPerspective('entrega')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                perspective === 'entrega' ? 'bg-rose text-white shadow-soft' : 'text-grafite-muted hover:text-grafite'
              }`}
            >
              Visão Entrega
            </button>
          </div>

          {/* View mode: Hoje / Semana / Mês / Lista */}
          <div className="flex bg-creme-light p-1 rounded-xl border border-creme-dark text-xs">
            <button
              onClick={() => setViewMode('hoje')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold ${
                viewMode === 'hoje' ? 'bg-white text-grafite shadow-sm' : 'text-grafite-muted'
              }`}
            >
              Hoje
            </button>
            <button
              onClick={() => setViewMode('semana')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold ${
                viewMode === 'semana' ? 'bg-white text-grafite shadow-sm' : 'text-grafite-muted'
              }`}
            >
              Semana
            </button>
            <button
              onClick={() => setViewMode('mes')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold ${
                viewMode === 'mes' ? 'bg-white text-grafite shadow-sm' : 'text-grafite-muted'
              }`}
            >
              Mês
            </button>
            <button
              onClick={() => setViewMode('lista')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold ${
                viewMode === 'lista' ? 'bg-white text-grafite shadow-sm' : 'text-grafite-muted'
              }`}
            >
              Lista
            </button>
          </div>

          {/* Navigation Arrows */}
          <div className="flex items-center space-x-1">
            <button
              onClick={handlePrev}
              className="p-2 rounded-xl bg-creme-light hover:bg-creme border border-creme-dark text-grafite"
              title="Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleToday}
              className="px-3 py-2 rounded-xl bg-creme-light hover:bg-creme border border-creme-dark text-xs font-semibold text-grafite"
            >
              Hoje
            </button>
            <button
              onClick={handleNext}
              className="p-2 rounded-xl bg-creme-light hover:bg-creme border border-creme-dark text-grafite"
              title="Próximo"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Print A4 button */}
          <button
            onClick={handlePrint}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-grafite hover:bg-grafite-dark text-white text-xs font-semibold shadow-soft"
            title="Imprimir Agenda A4"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Imprimir A4</span>
          </button>
        </div>
      </div>

      {/* Print-Only Header */}
      <div className="hidden print-only mb-4 pb-2 border-b border-gray-300">
        <h1 className="text-xl font-bold font-serif text-gray-900">
          Doce Encanto — Agenda Semanal da Confeitaria
        </h1>
        <p className="text-xs text-gray-600">
          Semana de {format(weekDays[0], "dd/MM/yyyy")} a {format(weekDays[6], "dd/MM/yyyy")} • Visão: {perspective.toUpperCase()}
        </p>
      </div>

      {/* VIEW: SEMANA (Priority!) */}
      {viewMode === 'semana' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((day, idx) => {
            const dayOrders = getOrdersForDay(day);
            const isCurrent = isToday(day);

            return (
              <div
                key={idx}
                className={`flex flex-col rounded-2xl border transition-all ${
                  isCurrent
                    ? 'bg-rose-faint/30 border-rose shadow-soft'
                    : 'bg-white border-creme-dark shadow-soft'
                }`}
              >
                {/* Day Header */}
                <div
                  className={`p-3 text-center border-b ${
                    isCurrent
                      ? 'bg-rose text-white rounded-t-2xl'
                      : 'bg-creme-light text-grafite border-creme-dark rounded-t-2xl'
                  }`}
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider">
                    {format(day, 'EEE', { locale: ptBR })}
                  </p>
                  <p className="font-serif text-lg font-bold leading-tight">
                    {format(day, 'dd')}
                  </p>
                  <span className="text-[10px] opacity-80">
                    {dayOrders.length} {dayOrders.length === 1 ? 'pedido' : 'pedidos'}
                  </span>
                </div>

                {/* Day Orders Cards */}
                <div className="p-2 space-y-2 flex-1 min-h-[300px] overflow-y-auto max-h-[70vh]">
                  {dayOrders.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-center p-3 text-[11px] text-grafite-muted italic">
                      Sem encomendas
                    </div>
                  ) : (
                    dayOrders.map((order) => {
                      const cakeWeight = order.cakes?.reduce((sum, c) => sum + Number(c.weight_kg || 0), 0) || 0;
                      const itemsCount = order.items?.reduce((sum, i) => sum + Number(i.quantity || 0), 0) || 0;
                      const style = statusColors[order.status] || { bg: 'bg-white', text: 'text-grafite', border: 'border-creme-dark' };

                      // Calculate cake completion progress
                      let doneSteps = 0;
                      let totalSteps = 0;
                      order.cakes?.forEach((c) => {
                        c.checklist?.forEach((st) => {
                          totalSteps++;
                          if (st.done) doneSteps++;
                        });
                      });
                      const progressPct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

                      return (
                        <div
                          key={order.id}
                          onClick={() => onOpenOrder(order.id)}
                          className={`p-2.5 rounded-xl border ${style.border} ${style.bg} hover:shadow-card transition-all cursor-pointer text-left`}
                        >
                          {/* Time and Status Badge */}
                          <div className="flex items-center justify-between text-[10px] mb-1">
                            <span className="font-bold flex items-center space-x-1 text-grafite">
                              <Clock className="w-3 h-3 text-rose" />
                              <span>{order.pickup_time || '14:00'}</span>
                            </span>
                            <span className={`font-bold px-1.5 py-0.2 rounded-full text-[9px] ${style.text}`}>
                              {order.status.replace('_', ' ')}
                            </span>
                          </div>

                          {/* Client & Theme */}
                          <p className="font-bold text-xs text-grafite line-clamp-1">{order.customer_name}</p>
                          <p className="text-[11px] text-grafite-muted line-clamp-1">
                            Aniversariante: <b>{order.birthday_person}</b>
                          </p>
                          <p className="text-[11px] font-semibold text-rose-dark line-clamp-1">
                            Tema: {order.theme}
                          </p>

                          {/* Bolo / Doces Highlights */}
                          <div className="mt-1.5 pt-1.5 border-t border-black/5 text-[10px] text-grafite-light space-y-0.5">
                            {cakeWeight > 0 && (
                              <p className="flex items-center space-x-1">
                                <CakeIcon className="w-3 h-3 text-rose shrink-0" />
                                <span>{cakeWeight} kg ({order.cakes?.[0]?.cake_type || 'Bolo'})</span>
                              </p>
                            )}

                            {itemsCount > 0 && (
                              <p className="flex items-center space-x-1">
                                <Layers className="w-3 h-3 text-verde shrink-0" />
                                <span>{itemsCount} personalizados</span>
                              </p>
                            )}

                            {/* Stationery Status if any */}
                            {order.paperwork_demands && order.paperwork_demands.length > 0 && (
                              <p className="flex items-center space-x-1 text-lavanda-dark">
                                <Palette className="w-3 h-3 shrink-0" />
                                <span className="truncate">
                                  Papelaria: {order.paperwork_demands[0].status.replace('_', ' ')}
                                </span>
                              </p>
                            )}
                          </div>

                          {/* Production Progress Bar */}
                          {totalSteps > 0 && (
                            <div className="mt-2">
                              <div className="flex justify-between text-[9px] text-grafite-muted mb-0.5">
                                <span>Produção:</span>
                                <span>{progressPct}% ({doneSteps}/{totalSteps})</span>
                              </div>
                              <div className="w-full bg-creme-dark rounded-full h-1 overflow-hidden">
                                <div
                                  className="bg-verde h-1 rounded-full transition-all"
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                            </div>
                          )}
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

      {/* VIEW: HOJE */}
      {viewMode === 'hoje' && (
        <div className="bg-white rounded-3xl p-6 border border-creme-dark shadow-soft space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-creme-dark">
            <h3 className="font-serif text-lg font-bold text-grafite">
              Pedidos de Hoje — {format(currentDate, "dd 'de' MMMM", { locale: ptBR })}
            </h3>
            <span className="text-xs font-bold px-3 py-1 bg-rose-faint text-rose-dark rounded-full">
              {getOrdersForDay(currentDate).length} encomendas
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {getOrdersForDay(currentDate).map((order) => (
              <div
                key={order.id}
                onClick={() => onOpenOrder(order.id)}
                className="p-4 bg-creme-light rounded-2xl border border-creme-dark hover:shadow-card cursor-pointer"
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="font-mono text-xs font-bold text-rose">{order.order_number}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-grafite">
                    {order.pickup_time || '14:00'}
                  </span>
                </div>
                <h4 className="font-bold text-sm text-grafite">{order.customer_name}</h4>
                <p className="text-xs text-grafite-muted">Tema: {order.theme} • {order.birthday_person}</p>
                <p className="text-xs text-rose-dark font-medium mt-1">
                  Modalidade: {order.modality === 'entrega' ? `Entrega (${order.delivery_address || ''})` : 'Retirada'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW: LISTA CRONOLÓGICA */}
      {viewMode === 'lista' && (
        <div className="bg-white rounded-3xl p-6 border border-creme-dark shadow-soft space-y-4">
          <h3 className="font-serif text-lg font-bold text-grafite pb-3 border-b border-creme-dark">
            Lista Cronológica de Encomendas
          </h3>
          <div className="divide-y divide-creme-dark">
            {orders.map((order) => (
              <div
                key={order.id}
                onClick={() => onOpenOrder(order.id)}
                className="py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 hover:bg-creme-light px-3 rounded-xl cursor-pointer"
              >
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs font-bold text-rose">{order.order_number}</span>
                    <span className="font-bold text-xs text-grafite">{order.customer_name}</span>
                    <span className="text-xs text-grafite-muted">({order.theme})</span>
                  </div>
                  <p className="text-[11px] text-grafite-muted">
                    Evento: {new Date(order.event_date + 'T00:00:00').toLocaleDateString('pt-BR')} • Retirada: {order.pickup_time || '14:00'}
                  </p>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-xs font-bold text-grafite">
                    R$ {((order.total_amount || 0) - (order.discount_amount || 0) + (order.delivery_fee || 0)).toFixed(2)}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-creme text-grafite">
                    {order.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
