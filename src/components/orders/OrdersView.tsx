import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Plus,
  Download,
  Eye,
  Edit,
  Copy,
  Archive,
  Calendar,
  Clock,
  Cake,
  Layers,
  ArrowUpDown
} from 'lucide-react';
import { Order, UserProfile } from '../../types';
import { orderService } from '../../services/orderService';
import { useSync } from '../../contexts/SyncContext';

interface OrdersViewProps {
  onOpenOrder: (orderId: string) => void;
  onEditOrder: (order: Order) => void;
  onNewOrder: () => void;
  currentUser: UserProfile | null;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  onOpenOrder,
  onEditOrder,
  onNewOrder,
  currentUser,
}) => {
  const { syncTick } = useSync();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [sectorFilter, setSectorFilter] = useState('todos');

  const loadOrders = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await orderService.getOrders({
        searchTerm: searchTerm || undefined,
        status: statusFilter,
        sector: sectorFilter,
      });
      setOrders(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders(syncTick > 0);
  }, [statusFilter, sectorFilter, syncTick]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadOrders();
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (orders.length === 0) {
      alert('Nenhum pedido para exportar.');
      return;
    }

    const headers = [
      'Numero',
      'Cliente',
      'Telefone',
      'Aniversariante',
      'Idade',
      'Tema',
      'Data_Evento',
      'Horario',
      'Modalidade',
      'Status',
      'Valor_Total',
    ];

    const rows = orders.map((o) => [
      `"${o.order_number}"`,
      `"${o.customer_name}"`,
      `"${o.customer_phone}"`,
      `"${o.birthday_person}"`,
      `"${o.age || ''}"`,
      `"${o.theme}"`,
      `"${o.event_date}"`,
      `"${o.event_time || ''}"`,
      `"${o.modality}"`,
      `"${o.status}"`,
      `"${((o.total_amount || 0) - (o.discount_amount || 0) + (o.delivery_fee || 0)).toFixed(2)}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `encomendas_doce_encanto_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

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

  return (
    <div className="space-y-6">
      {/* Top Banner & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-grafite tracking-tight">
            Gestão de Encomendas
          </h2>
          <p className="text-xs text-grafite-muted">
            Visualize, filtre e gerencie todas as encomendas ativas da confeitaria e papelaria.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-creme-light hover:bg-creme border border-creme-dark text-grafite text-xs font-semibold shadow-soft transition-all"
            title="Exportar dados em CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Exportar CSV</span>
          </button>

          <button
            onClick={onNewOrder}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-rose hover:bg-rose-dark text-white text-xs font-semibold shadow-card transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Encomenda</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="p-4 bg-white rounded-2xl border border-creme-dark shadow-soft space-y-3">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-grafite-muted" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por cliente, tema, aniversariante ou número do pedido..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs text-grafite focus:ring-1 focus:ring-rose"
            />
          </div>

          <div className="flex items-center space-x-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs text-grafite"
            >
              <option value="todos">Todos os Status</option>
              <option value="pendente">Pendente</option>
              <option value="confirmado">Confirmado</option>
              <option value="em_producao">Em Produção</option>
              <option value="aguardando_material">Aguardando Material</option>
              <option value="finalizado">Finalizado</option>
              <option value="entregue">Entregue</option>
              <option value="atrasado">Atrasado</option>
              <option value="cancelado">Cancelado</option>
            </select>

            <select
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs text-grafite"
            >
              <option value="todos">Todos os Setores</option>
              <option value="confeitaria">Confeitaria</option>
              <option value="papelaria">Papelaria</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-grafite hover:bg-grafite-dark text-white text-xs font-semibold"
            >
              Filtrar
            </button>
          </div>
        </form>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="py-20 text-center text-xs text-grafite-muted">Carregando encomendas...</div>
      ) : orders.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-creme-dark shadow-soft">
          <p className="text-sm font-bold text-grafite">Nenhuma encomenda encontrada</p>
          <p className="text-xs text-grafite-muted mt-1">Crie seu primeiro pedido clicando no botão acima.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orders.map((order) => {
            const cakeWeight = order.cakes?.reduce((sum, c) => sum + Number(c.weight_kg || 0), 0) || 0;
            const itemsCount = order.items?.reduce((sum, i) => sum + Number(i.quantity || 0), 0) || 0;
            const finalVal = (order.total_amount || 0) - (order.discount_amount || 0) + (order.delivery_fee || 0);

            return (
              <div
                key={order.id}
                onClick={() => onOpenOrder(order.id)}
                className="bg-white rounded-2xl p-5 border border-creme-dark shadow-soft hover:shadow-dropdown transition-all cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <span className="font-mono text-xs font-bold text-rose">{order.order_number}</span>
                      <h3 className="font-bold text-sm text-grafite line-clamp-1">{order.customer_name}</h3>
                      <p className="text-xs text-grafite-muted">
                        Tema: <span className="font-semibold text-grafite">{order.theme}</span>
                      </p>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusColors[order.status] || 'bg-creme'}`}>
                      {order.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>

                  {/* Highlights */}
                  <div className="space-y-1.5 py-3 border-y border-creme-dark/60 text-xs text-grafite-light">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-3.5 h-3.5 text-rose shrink-0" />
                      <span>
                        Evento: {new Date(order.event_date + 'T00:00:00').toLocaleDateString('pt-BR')} {order.event_time ? `às ${order.event_time}` : ''}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Clock className="w-3.5 h-3.5 text-lavanda shrink-0" />
                      <span>
                        {order.modality === 'entrega' ? 'Entrega prevista:' : 'Retirada prevista:'} {order.pickup_time || '14:00'}
                      </span>
                    </div>

                    {(cakeWeight > 0 || itemsCount > 0) && (
                      <div className="flex items-center space-x-3 pt-1 text-[11px] text-grafite-muted">
                        {cakeWeight > 0 && (
                          <span className="flex items-center space-x-1">
                            <Cake className="w-3 h-3 text-rose" />
                            <span>{cakeWeight} kg bolo</span>
                          </span>
                        )}
                        {itemsCount > 0 && (
                          <span className="flex items-center space-x-1">
                            <Layers className="w-3 h-3 text-verde" />
                            <span>{itemsCount} doces</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 flex items-center justify-between text-xs">
                  <span className="font-bold text-grafite">
                    R$ {finalVal.toFixed(2)}
                  </span>

                  <div className="flex items-center space-x-1 opacity-90 group-hover:opacity-100">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditOrder(order);
                      }}
                      className="p-1.5 hover:bg-creme text-grafite-muted hover:text-rose rounded-lg"
                      title="Editar"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenOrder(order.id);
                      }}
                      className="p-1.5 hover:bg-creme text-grafite-muted hover:text-grafite rounded-lg"
                      title="Ver Ficha"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
