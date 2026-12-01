import React, { useState, useEffect } from 'react';
import {
  Calculator,
  Cake,
  Layers,
  Palette,
  Calendar,
  Filter,
  CheckCircle2,
  Clock,
  Printer,
  Sparkles
} from 'lucide-react';
import { Order } from '../../types';
import { orderService } from '../../services/orderService';
import { useSync } from '../../contexts/SyncContext';
import { format, startOfWeek, endOfWeek } from 'date-fns';

export const WeeklyProductionSummaryView: React.FC = () => {
  const { syncTick } = useSync();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupBy, setGroupBy] = useState<'produto' | 'pedido' | 'tema' | 'data'>('produto');

  // Dates: current week
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 });

  const [startDate, setStartDate] = useState(format(weekStart, 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(weekEnd, 'yyyy-MM-dd'));

  const loadData = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await orderService.getOrders({
        startDate,
        endDate,
      });
      setOrders(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(syncTick > 0);
  }, [startDate, endDate, syncTick]);

  // Aggregate stats across confirmed/active orders
  const confirmedOrders = orders.filter((o) => o.status !== 'cancelado');

  let totalCakes = 0;
  let totalCakesKg = 0;
  let totalPirulitos = 0;
  let totalCupcakes = 0;
  let totalTrufas = 0;
  let totalCones = 0;
  let totalBolosPalito = 0;
  let totalMacas = 0;
  let totalPortaRetratos = 0;
  let totalOutrosDoces = 0;

  // Paperwork counts
  let totalTopos = 0;
  let totalSaias = 0;
  let totalApliques = 0;
  let totalTags = 0;
  let totalOutrasPapelarias = 0;

  confirmedOrders.forEach((order) => {
    // Cakes
    order.cakes?.forEach((c) => {
      totalCakes += Number(c.quantity || 1);
      totalCakesKg += Number(c.weight_kg || 0) * Number(c.quantity || 1);
    });

    // Items
    order.items?.forEach((item) => {
      const name = item.item_name.toLowerCase();
      const qty = Number(item.quantity || 0);

      if (name.includes('pirulito')) totalPirulitos += qty;
      else if (name.includes('cupcake')) totalCupcakes += qty;
      else if (name.includes('trufa') || name.includes('trufado')) totalTrufas += qty;
      else if (name.includes('cone')) totalCones += qty;
      else if (name.includes('palito') || name.includes('brownie') || name.includes('pão de mel')) totalBolosPalito += qty;
      else if (name.includes('maçã') || name.includes('maca')) totalMacas += qty;
      else if (name.includes('porta-retrato') || name.includes('porta retrato')) totalPortaRetratos += qty;
      else totalOutrosDoces += qty;
    });

    // Paperwork
    order.paperwork_demands?.forEach((d) => {
      const type = (d.element_type || '').toLowerCase();
      const title = (d.title || '').toLowerCase();
      const qty = Number(d.quantity || 0);

      if (type === 'topo' || title.includes('topo')) totalTopos += qty;
      else if (title.includes('saia')) totalSaias += qty;
      else if (title.includes('aplique')) totalApliques += qty;
      else if (title.includes('tag')) totalTags += qty;
      else totalOutrasPapelarias += qty;
    });
  });

  return (
    <div className="space-y-6">
      {/* Header & Date Range */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-grafite tracking-tight flex items-center space-x-2">
            <Calculator className="w-6 h-6 text-verde" />
            <span>Produção Semanal Automática</span>
          </h2>
          <p className="text-xs text-grafite-muted">
            Soma automatizada das quantidades encomendadas, sem duplicidade de itens em kits.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-creme-dark bg-white text-xs"
          />
          <span className="text-xs text-grafite-muted">até</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-creme-dark bg-white text-xs"
          />
          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-xl bg-grafite text-white text-xs font-semibold shadow-soft"
          >
            Imprimir
          </button>
        </div>
      </div>

      {/* Main Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Bolos */}
        <div className="p-4 bg-white rounded-2xl border border-creme-dark shadow-soft">
          <div className="flex items-center space-x-2 text-rose mb-1">
            <Cake className="w-4 h-4" />
            <span className="text-xs font-bold">Bolos</span>
          </div>
          <p className="font-serif text-2xl font-bold text-grafite">{totalCakes} un</p>
          <p className="text-[11px] text-grafite-muted">{totalCakesKg.toFixed(1)} kg no total</p>
        </div>

        {/* Pirulitos */}
        <div className="p-4 bg-white rounded-2xl border border-creme-dark shadow-soft">
          <div className="flex items-center space-x-2 text-rose-dark mb-1">
            <Sparkles className="w-4 h-4" />
            <span className="text-xs font-bold">Pirulitos</span>
          </div>
          <p className="font-serif text-2xl font-bold text-grafite">{totalPirulitos} un</p>
          <p className="text-[11px] text-grafite-muted">Chocolate decorado</p>
        </div>

        {/* Cupcakes */}
        <div className="p-4 bg-white rounded-2xl border border-creme-dark shadow-soft">
          <div className="flex items-center space-x-2 text-lavanda mb-1">
            <Layers className="w-4 h-4" />
            <span className="text-xs font-bold">Cupcakes</span>
          </div>
          <p className="font-serif text-2xl font-bold text-grafite">{totalCupcakes} un</p>
          <p className="text-[11px] text-grafite-muted">Simples & 3D</p>
        </div>

        {/* Trufas & Trufados */}
        <div className="p-4 bg-white rounded-2xl border border-creme-dark shadow-soft">
          <div className="flex items-center space-x-2 text-rose mb-1">
            <Layers className="w-4 h-4" />
            <span className="text-xs font-bold">Trufas & Trufados</span>
          </div>
          <p className="font-serif text-2xl font-bold text-grafite">{totalTrufas} un</p>
          <p className="text-[11px] text-grafite-muted">Simples M, 3D e Quadrada</p>
        </div>

        {/* Cones */}
        <div className="p-4 bg-white rounded-2xl border border-creme-dark shadow-soft">
          <div className="flex items-center space-x-2 text-verde mb-1">
            <Layers className="w-4 h-4" />
            <span className="text-xs font-bold">Cones</span>
          </div>
          <p className="font-serif text-2xl font-bold text-grafite">{totalCones} un</p>
          <p className="text-[11px] text-grafite-muted">Trufados e 3D</p>
        </div>

        {/* Bolos no Palito */}
        <div className="p-4 bg-white rounded-2xl border border-creme-dark shadow-soft">
          <div className="flex items-center space-x-2 text-grafite mb-1">
            <Layers className="w-4 h-4" />
            <span className="text-xs font-bold">Bolo no Palito</span>
          </div>
          <p className="font-serif text-2xl font-bold text-grafite">{totalBolosPalito} un</p>
          <p className="text-[11px] text-grafite-muted">Tamanhos P e G</p>
        </div>

        {/* Maçãs & Porta-Retratos */}
        <div className="p-4 bg-white rounded-2xl border border-creme-dark shadow-soft">
          <div className="flex items-center space-x-2 text-rose-dark mb-1">
            <Sparkles className="w-4 h-4" />
            <span className="text-xs font-bold">Maçãs & Molduras</span>
          </div>
          <p className="font-serif text-2xl font-bold text-grafite">{totalMacas + totalPortaRetratos} un</p>
          <p className="text-[11px] text-grafite-muted">{totalMacas} maçãs, {totalPortaRetratos} porta-retratos</p>
        </div>

        {/* Topos de Bolo */}
        <div className="p-4 bg-white rounded-2xl border border-creme-dark shadow-soft">
          <div className="flex items-center space-x-2 text-lavanda-dark mb-1">
            <Palette className="w-4 h-4" />
            <span className="text-xs font-bold">Topos de Bolo</span>
          </div>
          <p className="font-serif text-2xl font-bold text-grafite">{totalTopos} un</p>
          <p className="text-[11px] text-grafite-muted">Camadas papelaria</p>
        </div>
      </div>

      {/* Papelaria Aggregated Bar */}
      <div className="p-5 bg-creme-light rounded-2xl border border-creme-dark">
        <h4 className="text-xs font-bold text-grafite uppercase tracking-wider mb-3">
          Totais de Peças de Papelaria Personalizada:
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-grafite-muted block">Saias de Cupcake:</span>
            <span className="font-bold text-sm text-grafite">{totalSaias} un</span>
          </div>
          <div>
            <span className="text-grafite-muted block">Apliques em Camadas:</span>
            <span className="font-bold text-sm text-grafite">{totalApliques} un</span>
          </div>
          <div>
            <span className="text-grafite-muted block">Tags com Laço:</span>
            <span className="font-bold text-sm text-grafite">{totalTags} un</span>
          </div>
          <div>
            <span className="text-grafite-muted block">Outras Caixas / Peças:</span>
            <span className="font-bold text-sm text-grafite">{totalOutrasPapelarias} un</span>
          </div>
        </div>
      </div>

      {/* Orders breakdown table */}
      <div className="bg-white rounded-3xl border border-creme-dark p-6 shadow-soft space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-creme-dark">
          <h3 className="font-serif text-base font-bold text-grafite">
            Detalhamento por Encomenda do Período ({confirmedOrders.length} pedidos)
          </h3>
          <div className="flex space-x-1 text-xs">
            <button
              onClick={() => setGroupBy('produto')}
              className={`px-2.5 py-1 rounded-lg ${groupBy === 'produto' ? 'bg-rose text-white font-bold' : 'text-grafite-muted'}`}
            >
              Por Produto
            </button>
            <button
              onClick={() => setGroupBy('tema')}
              className={`px-2.5 py-1 rounded-lg ${groupBy === 'tema' ? 'bg-rose text-white font-bold' : 'text-grafite-muted'}`}
            >
              Por Tema
            </button>
            <button
              onClick={() => setGroupBy('data')}
              className={`px-2.5 py-1 rounded-lg ${groupBy === 'data' ? 'bg-rose text-white font-bold' : 'text-grafite-muted'}`}
            >
              Por Data
            </button>
          </div>
        </div>

        <div className="divide-y divide-creme-dark">
          {confirmedOrders.map((order) => (
            <div key={order.id} className="py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-mono font-bold text-rose">{order.order_number}</span> — <span className="font-bold text-grafite">{order.customer_name}</span> ({order.theme})
                <p className="text-[11px] text-grafite-muted">
                  Data: {order.event_date} • Bolos: {order.cakes?.length || 0} • Doces: {order.items?.reduce((s, i) => s + (i.quantity || 0), 0) || 0} un
                </p>
              </div>
              <span className="font-bold text-grafite">
                R$ {((order.total_amount || 0) - (order.discount_amount || 0) + (order.delivery_fee || 0)).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
