import React, { useState, useEffect } from 'react';
import {
  Archive,
  RotateCcw,
  AlertTriangle,
  Calendar,
  User,
  Clock
} from 'lucide-react';
import { Order, UserProfile } from '../../types';
import { orderService } from '../../services/orderService';
import { useSync } from '../../contexts/SyncContext';

interface TrashArchiveViewProps {
  onOpenOrder: (orderId: string) => void;
  currentUser: UserProfile | null;
}

export const TrashArchiveView: React.FC<TrashArchiveViewProps> = ({
  onOpenOrder,
  currentUser,
}) => {
  const { syncTick, triggerSync } = useSync();
  const [archivedOrders, setArchivedOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const loadArchived = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await orderService.getOrders({ includeArchived: true });
      setArchivedOrders(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArchived(syncTick > 0);
  }, [syncTick]);

  const handleRestore = async (order: Order) => {
    if (confirm(`Deseja restaurar o pedido #${order.order_number} da lixeira para a lista ativa?`)) {
      const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
      await orderService.restoreOrder(order.id, userProfile);
      triggerSync();
      loadArchived(true);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-grafite tracking-tight flex items-center space-x-2">
          <Archive className="w-6 h-6 text-rose-dark" />
          <span>Lixeira / Arquivo de Encomendas</span>
        </h2>
        <p className="text-xs text-grafite-muted">
          Pedidos arquivados são mantidos em segurança e podem ser restaurados a qualquer momento pelo Administrador.
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs text-grafite-muted">Carregando itens arquivados...</div>
      ) : archivedOrders.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-creme-dark shadow-soft">
          <Archive className="w-12 h-12 text-creme-dark mx-auto mb-2" />
          <p className="text-sm font-bold text-grafite">A lixeira está vazia</p>
          <p className="text-xs text-grafite-muted mt-1">Nenhum pedido foi enviado para o arquivo.</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-creme-dark p-6 shadow-soft divide-y divide-creme-dark">
          {archivedOrders.map((order) => (
            <div
              key={order.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono font-bold text-rose">{order.order_number}</span>
                  <span className="font-bold text-grafite">{order.customer_name}</span>
                  <span className="text-grafite-muted">({order.theme})</span>
                </div>
                <p className="text-[11px] text-grafite-muted mt-0.5">
                  Evento: {order.event_date} • Arquivado em: {order.archived_at ? new Date(order.archived_at).toLocaleString('pt-BR') : 'Data não registrada'}
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => onOpenOrder(order.id)}
                  className="px-3 py-1.5 rounded-xl border border-creme-dark text-grafite text-xs hover:bg-creme"
                >
                  Ver Detalhes
                </button>
                <button
                  onClick={() => handleRestore(order)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-verde hover:bg-verde-dark text-white text-xs font-semibold shadow-soft"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar Pedido</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
