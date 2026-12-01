import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Clock,
  Plus,
  AlertCircle,
  CheckCircle2,
  Receipt,
  CreditCard,
  QrCode
} from 'lucide-react';
import { OrderPayment, Expense, Order } from '../../types';
import { financeService } from '../../services/financeService';
import { orderService } from '../../services/orderService';
import { useAuth } from '../../contexts/AuthContext';
import { useSync } from '../../contexts/SyncContext';

export const FinanceView: React.FC = () => {
  const { role } = useAuth();
  const { syncTick, triggerSync } = useSync();
  const [overview, setOverview] = useState<{
    totalContracted: number;
    totalReceived: number;
    pendingToReceive: number;
    totalExpenses: number;
    estimatedProfit: number;
    hasIncompleteCosts: boolean;
  }>({
    totalContracted: 0,
    totalReceived: 0,
    pendingToReceive: 0,
    totalExpenses: 0,
    estimatedProfit: 0,
    hasIncompleteCosts: true,
  });

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal new payment
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'cartao_credito' | 'cartao_debito' | 'dinheiro' | 'transferencia'>('pix');
  const [paymentNotes, setPaymentNotes] = useState('');

  // Modal new expense
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expenseCategory, setExpenseCategory] = useState('Ingredientes & Embalagens');
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseAmount, setExpenseAmount] = useState<number>(0);

  const loadFinanceData = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const [ov, exp, ord] = await Promise.all([
        financeService.getFinancialOverview(),
        financeService.getExpenses(),
        orderService.getOrders(),
      ]);
      setOverview(ov);
      setExpenses(exp);
      setOrders(ord.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinanceData(syncTick > 0);
  }, [syncTick]);

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderId || paymentAmount <= 0) return;

    await financeService.addPayment({
      order_id: selectedOrderId,
      amount: paymentAmount,
      payment_method: paymentMethod,
      notes: paymentNotes,
      payment_date: new Date().toISOString().split('T')[0],
      status: 'confirmado',
    });

    setPaymentModalOpen(false);
    setSelectedOrderId('');
    setPaymentAmount(0);
    setPaymentNotes('');
    triggerSync();
    loadFinanceData(true);
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseDesc.trim() || expenseAmount <= 0) return;

    await financeService.addExpense({
      category: expenseCategory,
      description: expenseDesc.trim(),
      amount: expenseAmount,
      expense_date: new Date().toISOString().split('T')[0],
    });

    setExpenseModalOpen(false);
    setExpenseDesc('');
    setExpenseAmount(0);
    triggerSync();
    loadFinanceData(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-grafite tracking-tight flex items-center space-x-2">
            <DollarSign className="w-6 h-6 text-verde" />
            <span>Módulo Financeiro</span>
          </h2>
          <p className="text-xs text-grafite-muted">
            Controle de pagamentos, sinal, saldo pendente em BRL (R$) e fluxo de despesas.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setExpenseModalOpen(true)}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-creme-light hover:bg-creme border border-creme-dark text-grafite text-xs font-semibold shadow-soft"
          >
            <TrendingDown className="w-3.5 h-3.5 text-rose-dark" />
            <span>Registrar Despesa</span>
          </button>

          <button
            onClick={() => setPaymentModalOpen(true)}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-verde hover:bg-verde-dark text-white text-xs font-semibold shadow-card"
          >
            <Plus className="w-4 h-4" />
            <span>Lançar Pagamento</span>
          </button>
        </div>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Contratado */}
        <div className="p-5 bg-white rounded-3xl border border-creme-dark shadow-soft">
          <span className="text-xs font-semibold text-grafite-muted block mb-1">
            Faturamento Contratado
          </span>
          <p className="font-serif text-2xl font-bold text-grafite">
            R$ {overview.totalContracted.toFixed(2)}
          </p>
          <span className="text-[10px] text-grafite-muted">Total de pedidos confirmados</span>
        </div>

        {/* Total Recebido */}
        <div className="p-5 bg-white rounded-3xl border border-creme-dark shadow-soft">
          <span className="text-xs font-semibold text-verde-dark flex items-center space-x-1 mb-1">
            <TrendingUp className="w-4 h-4" />
            <span>Total Recebido</span>
          </span>
          <p className="font-serif text-2xl font-bold text-verde-dark">
            R$ {overview.totalReceived.toFixed(2)}
          </p>
          <span className="text-[10px] text-verde">Valores pagos e confirmados</span>
        </div>

        {/* Saldo Pendente */}
        <div className="p-5 bg-white rounded-3xl border border-creme-dark shadow-soft">
          <span className="text-xs font-semibold text-amber-800 flex items-center space-x-1 mb-1">
            <Clock className="w-4 h-4" />
            <span>Valores a Receber</span>
          </span>
          <p className="font-serif text-2xl font-bold text-amber-800">
            R$ {overview.pendingToReceive.toFixed(2)}
          </p>
          <span className="text-[10px] text-amber-700">Aguardando quitação</span>
        </div>

        {/* Resultado Estimado */}
        <div className="p-5 bg-rose-faint/60 rounded-3xl border border-rose/30 shadow-soft">
          <span className="text-xs font-semibold text-rose-dark block mb-1">
            Resultado Estimado (Lucro)
          </span>
          <p className="font-serif text-2xl font-bold text-rose-dark">
            R$ {overview.estimatedProfit.toFixed(2)}
          </p>
          <span className="text-[10px] text-rose-dark font-medium">
            *Estimativa sujeita aos custos cadastrados
          </span>
        </div>
      </div>

      {/* Expenses List */}
      <div className="bg-white rounded-3xl border border-creme-dark p-6 shadow-soft space-y-4">
        <h3 className="font-serif text-base font-bold text-grafite pb-3 border-b border-creme-dark">
          Despesas e Custos Registrados
        </h3>

        {expenses.length === 0 ? (
          <p className="text-xs text-grafite-muted italic text-center py-6">
            Nenhuma despesa registrada ainda.
          </p>
        ) : (
          <div className="divide-y divide-creme-dark">
            {expenses.map((exp) => (
              <div key={exp.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-grafite">{exp.description}</span>
                  <p className="text-[11px] text-grafite-muted">
                    {exp.category} • {exp.expense_date}
                  </p>
                </div>
                <span className="font-bold text-rose-dark">- R$ {Number(exp.amount).toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Lançar Pagamento */}
      {paymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-grafite/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-dropdown border border-creme-dark animate-in fade-in">
            <h3 className="font-serif text-lg font-bold text-grafite mb-1">Registrar Pagamento</h3>
            <p className="text-xs text-grafite-muted mb-4">Lançamento de sinal ou quitação de pedido</p>

            <form onSubmit={handleAddPayment} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">Selecione o Pedido *</label>
                <select
                  required
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
                >
                  <option value="">Selecione um pedido...</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.order_number} — {o.customer_name} (Total: R$ {o.total_amount?.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Valor Pago (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={paymentAmount || ''}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Forma de Pagamento</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
                  >
                    <option value="pix">PIX</option>
                    <option value="cartao_credito">Cartão de Crédito</option>
                    <option value="cartao_debito">Cartão de Débito</option>
                    <option value="dinheiro">Dinheiro</option>
                    <option value="transferencia">Transferência</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">Observações do Pagamento</label>
                <input
                  type="text"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="Ex: Sinal de 50%, pago via Pix Nubank"
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  className="px-3 py-2 text-xs font-semibold text-grafite-muted"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-verde hover:bg-verde-dark text-white text-xs font-semibold shadow-card"
                >
                  Salvar Pagamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Nova Despesa */}
      {expenseModalOpen && (
        <div className="fixed inset-0 z-50 bg-grafite/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-dropdown border border-creme-dark animate-in fade-in">
            <h3 className="font-serif text-lg font-bold text-grafite mb-1">Registrar Nova Despesa</h3>
            <p className="text-xs text-grafite-muted mb-4">Custos operacionais, insumos e embalagens</p>

            <form onSubmit={handleAddExpense} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">Categoria</label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
                >
                  <option value="Ingredientes & Insumos">Ingredientes & Insumos</option>
                  <option value="Embalagens & Caixas">Embalagens & Caixas</option>
                  <option value="Papéis & Vinis Papelaria">Papéis & Vinis Papelaria</option>
                  <option value="Combustível & Transporte">Combustível & Transporte</option>
                  <option value="Utensílios & Ferramentas">Utensílios & Ferramentas</option>
                  <option value="Outras Despesas">Outras Despesas</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">Descrição *</label>
                <input
                  type="text"
                  required
                  value={expenseDesc}
                  onChange={(e) => setExpenseDesc(e.target.value)}
                  placeholder="Ex: Compra de chocolate nobre e chantilly"
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">Valor (R$) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={expenseAmount || ''}
                  onChange={(e) => setExpenseAmount(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs font-bold"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setExpenseModalOpen(false)}
                  className="px-3 py-2 text-xs font-semibold text-grafite-muted"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose hover:bg-rose-dark text-white text-xs font-semibold shadow-card"
                >
                  Salvar Despesa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
