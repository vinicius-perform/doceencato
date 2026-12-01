import React, { useState, useEffect } from 'react';
import {
  PackageCheck,
  CheckCircle2,
  AlertCircle,
  Printer,
  Calendar,
  Clock,
  User,
  Layers,
  Sparkles,
  QrCode,
  Tag
} from 'lucide-react';
import { Order, OrderItem, UserProfile } from '../../types';
import { orderService } from '../../services/orderService';
import { supabase } from '../../lib/supabase';
import { useSync } from '../../contexts/SyncContext';

interface KitSeparationViewProps {
  onOpenOrder: (orderId: string) => void;
  currentUser: UserProfile | null;
}

export const KitSeparationView: React.FC<KitSeparationViewProps> = ({
  onOpenOrder,
  currentUser,
}) => {
  const { syncTick, triggerSync } = useSync();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [printingLabelOrder, setPrintingLabelOrder] = useState<Order | null>(null);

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

  // Update item separated count
  const handleUpdateSeparated = async (itemId: string, newSeparated: number) => {
    await supabase
      .from('order_items')
      .update({ separated_quantity: newSeparated })
      .eq('id', itemId);

    triggerSync();
    loadData(true);
  };

  // Mark all separated for an item
  const handleToggleComplete = async (item: OrderItem) => {
    const target = item.separated_quantity >= item.quantity ? 0 : item.quantity;
    await handleUpdateSeparated(item.id, target);
  };

  // Print sticker labels
  const handlePrintLabel = (order: Order) => {
    setPrintingLabelOrder(order);
    setTimeout(() => {
      window.print();
    }, 200);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-grafite tracking-tight flex items-center space-x-2">
            <PackageCheck className="w-6 h-6 text-rose" />
            <span>Separação & Identificação de Kits</span>
          </h2>
          <p className="text-xs text-grafite-muted">
            Conferência física, contagem de itens separados e emissão de etiquetas para caixas e volumes.
          </p>
        </div>
      </div>

      {/* Orders Kits Grouping */}
      {loading ? (
        <div className="py-20 text-center text-xs text-grafite-muted">Carregando kits para separação...</div>
      ) : orders.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-creme-dark">
          <p className="text-sm font-bold text-grafite">Nenhum pedido ativo no momento.</p>
        </div>
      ) : (
        <div className="no-print space-y-6">
          {orders.map((order) => {
            const items = order.items || [];
            if (items.length === 0) return null;

            const totalItemsNeeded = items.reduce((sum, i) => sum + Number(i.quantity || 0), 0);
            const totalItemsSeparated = items.reduce((sum, i) => sum + Number(i.separated_quantity || 0), 0);
            const allSeparated = totalItemsSeparated >= totalItemsNeeded && totalItemsNeeded > 0;

            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-creme-dark shadow-soft p-6 space-y-4"
              >
                {/* Kit Order Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-creme-dark">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-2xl bg-rose-faint text-rose-dark flex items-center justify-center font-bold">
                      <Tag className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => onOpenOrder(order.id)}
                          className="font-mono text-sm font-bold text-rose hover:underline"
                        >
                          {order.order_number}
                        </button>
                        <span className="font-bold text-sm text-grafite">{order.customer_name}</span>
                        <span className="text-xs text-grafite-muted">• {order.birthday_person} ({order.age} anos)</span>
                      </div>
                      <p className="text-xs text-grafite-muted">
                        Tema: <b className="text-grafite">{order.theme}</b> • Retirada/Entrega: {order.pickup_date ? new Date(order.pickup_date + 'T00:00:00').toLocaleDateString('pt-BR') : ''} às {order.pickup_time || '14:00'}
                      </p>
                    </div>
                  </div>

                  {/* Actions & Status */}
                  <div className="flex items-center space-x-3">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full flex items-center space-x-1 ${
                        allSeparated
                          ? 'bg-verde-faint text-verde-dark border border-verde/40'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {allSeparated ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      <span>{allSeparated ? 'Kit 100% Conferido' : 'Separação em Andamento'}</span>
                    </span>

                    <button
                      onClick={() => handlePrintLabel(order)}
                      className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-creme-light hover:bg-creme border border-creme-dark text-grafite text-xs font-semibold"
                      title="Imprimir Etiquetas para Caixas"
                    >
                      <Printer className="w-3.5 h-3.5 text-rose" />
                      <span>Imprimir Etiqueta</span>
                    </button>
                  </div>
                </div>

                {/* Items Checklist Table */}
                <div className="divide-y divide-creme-dark">
                  {items.map((item) => {
                    const isItemComplete = item.separated_quantity >= item.quantity;

                    return (
                      <div
                        key={item.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center space-x-3">
                          <button
                            onClick={() => handleToggleComplete(item)}
                            className={`p-1 rounded-lg border transition-all ${
                              isItemComplete
                                ? 'bg-verde text-white border-verde'
                                : 'bg-creme-light text-grafite-muted border-creme-dark'
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <div>
                            <span className="font-bold text-grafite">{item.item_name}</span>
                            <span className="text-[11px] text-grafite-muted ml-2">
                              (Necessário: <b>{item.quantity}</b> un)
                            </span>
                          </div>
                        </div>

                        {/* Quantity Counter */}
                        <div className="flex items-center space-x-3 self-end sm:self-auto">
                          <div className="flex items-center space-x-2">
                            <span className="text-[11px] text-grafite-muted">Separados:</span>
                            <input
                              type="number"
                              min="0"
                              max={item.quantity}
                              value={item.separated_quantity || 0}
                              onChange={(e) => handleUpdateSeparated(item.id, Number(e.target.value))}
                              className="w-16 px-2 py-1 rounded-lg border border-creme-dark text-center font-bold text-xs"
                            />
                            <span className="text-grafite-muted">/ {item.quantity}</span>
                          </div>

                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isItemComplete ? 'bg-verde-faint text-verde-dark' : 'bg-creme text-grafite-muted'
                            }`}
                          >
                            {isItemComplete ? 'Completo' : `${(item.quantity - item.separated_quantity)} pendentes`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Print-Only Sticker Labels */}
      {printingLabelOrder && (
        <div className="hidden print-only p-4">
          <div className="border-2 border-dashed border-gray-400 p-6 rounded-2xl max-w-md mx-auto space-y-4 text-center">
            <div className="border-b-2 border-gray-300 pb-3">
              <h2 className="font-serif text-2xl font-bold text-gray-900">DOCE ENCANTO</h2>
              <p className="text-xs uppercase tracking-widest text-gray-600">Confeitaria & Papelaria Artesanal</p>
            </div>

            <div className="space-y-1 text-left text-xs text-gray-800">
              <p><b>Número do Pedido:</b> <span className="text-sm font-bold font-mono">{printingLabelOrder.order_number}</span></p>
              <p><b>Cliente:</b> {printingLabelOrder.customer_name}</p>
              <p><b>Aniversariante:</b> {printingLabelOrder.birthday_person} ({printingLabelOrder.age} anos)</p>
              <p><b>Tema:</b> {printingLabelOrder.theme}</p>
              <p><b>Data de Retirada/Entrega:</b> {printingLabelOrder.pickup_date} às {printingLabelOrder.pickup_time || '14:00'}</p>
              <p><b>Modalidade:</b> {printingLabelOrder.modality.toUpperCase()}</p>
              {printingLabelOrder.delivery_address && (
                <p><b>Endereço:</b> {printingLabelOrder.delivery_address}</p>
              )}
            </div>

            <div className="pt-3 border-t-2 border-gray-300 text-[10px] text-gray-500">
              Organização em cada detalhe. • www.doceencanto.com.br
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
