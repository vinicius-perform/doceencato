import React, { useState, useEffect } from 'react';
import {
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  User,
  Package,
  Calendar,
  CheckSquare,
  Square
} from 'lucide-react';
import { Order } from '../../types';
import { orderService } from '../../services/orderService';
import { supabase } from '../../lib/supabase';
import { useSync } from '../../contexts/SyncContext';

interface DeliveriesViewProps {
  onOpenOrder: (orderId: string) => void;
}

export const DeliveriesView: React.FC<DeliveriesViewProps> = ({ onOpenOrder }) => {
  const { syncTick, triggerSync } = useSync();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await orderService.getOrders();
      setOrders(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(syncTick > 0);
  }, [syncTick]);

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    await orderService.updateOrderStatus(orderId, newStatus);
    triggerSync();
    loadData(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="font-serif text-2xl font-bold text-grafite tracking-tight flex items-center space-x-2">
          <Truck className="w-6 h-6 text-lavanda" />
          <span>Painel Logístico — Entregas & Retiradas</span>
        </h2>
        <p className="text-xs text-grafite-muted">
          Acompanhamento de saídas, conferência pré-embarque de volumes e confirmação de entrega ao cliente.
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs text-grafite-muted">Carregando painel logístico...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orders.map((order) => {
            const isDelivered = order.status === 'entregue';

            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-creme-dark p-6 shadow-soft space-y-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-creme-dark">
                    <div>
                      <span className="font-mono text-xs font-bold text-rose">{order.order_number}</span>
                      <h3 className="font-bold text-sm text-grafite">{order.customer_name}</h3>
                    </div>
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        order.modality === 'entrega'
                          ? 'bg-lavanda-faint text-lavanda-dark'
                          : 'bg-creme text-grafite'
                      }`}
                    >
                      {order.modality === 'entrega' ? 'Entrega em Domicílio' : 'Retirada no Atelier'}
                    </span>
                  </div>

                  <div className="py-3 space-y-2 text-xs text-grafite-light">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-rose shrink-0" />
                      <span>
                        Data: <b>{new Date(order.event_date + 'T00:00:00').toLocaleDateString('pt-BR')}</b>
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Clock className="w-4 h-4 text-lavanda shrink-0" />
                      <span>
                        Horário Previsto: <b>{order.pickup_time || '14:00'}</b>
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Phone className="w-4 h-4 text-verde shrink-0" />
                      <span>Telefone: {order.customer_phone}</span>
                    </div>

                    {order.modality === 'entrega' && (
                      <div className="flex items-start space-x-2">
                        <MapPin className="w-4 h-4 text-rose-dark shrink-0 mt-0.5" />
                        <span>{order.delivery_address || 'Endereço não preenchido'}</span>
                      </div>
                    )}
                  </div>

                  {/* Pre-departure Checklist */}
                  <div className="p-3 bg-creme-light rounded-2xl border border-creme-dark space-y-1.5">
                    <span className="text-[10px] font-bold text-grafite uppercase block mb-1">
                      Checklist Antes da Saída:
                    </span>
                    <label className="flex items-center space-x-2 text-[11px] text-grafite cursor-pointer">
                      <input type="checkbox" defaultChecked={isDelivered} className="rounded text-rose" />
                      <span>Doces e bolos conferidos e lacrados</span>
                    </label>
                    <label className="flex items-center space-x-2 text-[11px] text-grafite cursor-pointer">
                      <input type="checkbox" defaultChecked={isDelivered} className="rounded text-rose" />
                      <span>Itens de papelaria e velas anexados</span>
                    </label>
                    <label className="flex items-center space-x-2 text-[11px] text-grafite cursor-pointer">
                      <input type="checkbox" defaultChecked={isDelivered} className="rounded text-rose" />
                      <span>Etiquetas de identificação nos volumes</span>
                    </label>
                  </div>
                </div>

                <div className="pt-3 border-t border-creme-dark flex items-center justify-between">
                  <button
                    onClick={() => onOpenOrder(order.id)}
                    className="text-xs font-bold text-grafite hover:text-rose underline"
                  >
                    Ver Ficha Completa
                  </button>

                  <button
                    onClick={() => handleUpdateStatus(order.id, isDelivered ? 'finalizado' : 'entregue')}
                    className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold shadow-card transition-all ${
                      isDelivered
                        ? 'bg-verde text-white'
                        : 'bg-rose text-white hover:bg-rose-dark'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isDelivered ? 'Entregue / Concluído' : 'Marcar como Entregue'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
