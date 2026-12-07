import React, { useState, useEffect, useMemo } from 'react';
import {
  DollarSign,
  Plus,
  Calendar,
  Filter,
  Search,
  Trash2,
  Edit2,
  Cake,
  Palette,
  TrendingDown,
  Package,
  Layers,
  X,
  Check,
  Tag,
  AlertCircle
} from 'lucide-react';
import { MaterialExpense, UserProfile } from '../../types';
import { materialExpenseService } from '../../services/materialExpenseService';
import { useSync } from '../../contexts/SyncContext';
import { StationeryMaterialsPanel } from '../stationery/StationeryMaterialsPanel';

interface MaterialExpensesViewProps {
  currentUser: UserProfile | null;
}

export const MaterialExpensesView: React.FC<MaterialExpensesViewProps> = ({
  currentUser,
}) => {
  const { syncTick, triggerSync } = useSync();
  const isAdmin = currentUser?.role === 'admin';
  const isPapelaria = currentUser?.role === 'papelaria';

  // Active sector tab
  const [activeSector, setActiveSector] = useState<'confeitaria' | 'papelaria' | 'todos'>(
    isPapelaria ? 'papelaria' : 'confeitaria'
  );

  const [expenses, setExpenses] = useState<MaterialExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Month filter (defaults to current month: YYYY-MM)
  const currentMonthStr = useMemo(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }, []);

  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthStr);
  const [allMonths, setAllMonths] = useState<boolean>(false);

  // Modal State for New / Edit Expense
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [formSector, setFormSector] = useState<'confeitaria' | 'papelaria'>(
    isPapelaria ? 'papelaria' : 'confeitaria'
  );
  const [formName, setFormName] = useState('');
  const [formQty, setFormQty] = useState<number>(1);
  const [formUnit, setFormUnit] = useState('un');
  const [formUnitPrice, setFormUnitPrice] = useState<number>(0);
  const [formTotalAmount, setFormTotalAmount] = useState<number>(0);
  const [formDate, setFormDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [formNotes, setFormNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadExpenses = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await materialExpenseService.getExpenses();
      setExpenses(res.data || []);
    } catch (err) {
      console.error('Erro ao carregar gastos com materiais:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses(syncTick > 0);
  }, [syncTick]);

  // Filtered expenses based on active tab, month and search
  const filteredExpenses = useMemo(() => {
    return expenses.filter((item) => {
      // Sector filter
      if (activeSector !== 'todos' && item.sector !== activeSector) {
        return false;
      }

      // If user is papelaria, cannot see confeitaria
      if (isPapelaria && item.sector !== 'papelaria') {
        return false;
      }

      // Month filter
      if (!allMonths && selectedMonth) {
        if (!item.expense_date.startsWith(selectedMonth)) {
          return false;
        }
      }

      // Search term filter
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchName = item.material_name.toLowerCase().includes(term);
        const matchNotes = item.notes ? item.notes.toLowerCase().includes(term) : false;
        if (!matchName && !matchNotes) return false;
      }

      return true;
    });
  }, [expenses, activeSector, isPapelaria, allMonths, selectedMonth, searchTerm]);

  // Calculations for summary cards
  const summary = useMemo(() => {
    const relevantExpenses = expenses.filter((item) => {
      if (activeSector !== 'todos' && item.sector !== activeSector) return false;
      if (isPapelaria && item.sector !== 'papelaria') return false;
      return true;
    });

    const totalGeneral = relevantExpenses.reduce((sum, item) => sum + (Number(item.total_amount) || 0), 0);

    const monthExpenses = relevantExpenses.filter((item) => item.expense_date.startsWith(currentMonthStr));
    const totalCurrentMonth = monthExpenses.reduce((sum, item) => sum + (Number(item.total_amount) || 0), 0);

    const totalFiltered = filteredExpenses.reduce((sum, item) => sum + (Number(item.total_amount) || 0), 0);

    return {
      totalGeneral,
      totalCurrentMonth,
      totalFiltered,
      countFiltered: filteredExpenses.length,
      countGeneral: relevantExpenses.length,
    };
  }, [expenses, activeSector, isPapelaria, currentMonthStr, filteredExpenses]);

  // Open modal for new expense
  const handleOpenCreateModal = () => {
    setEditingExpenseId(null);
    setFormSector(isPapelaria ? 'papelaria' : activeSector === 'todos' ? 'confeitaria' : activeSector);
    setFormName('');
    setFormQty(1);
    setFormUnit('un');
    setFormUnitPrice(0);
    setFormTotalAmount(0);
    setFormDate(new Date().toISOString().split('T')[0]);
    setFormNotes('');
    setModalOpen(true);
  };

  // Open modal for editing expense
  const handleOpenEditModal = (expense: MaterialExpense) => {
    setEditingExpenseId(expense.id);
    setFormSector(expense.sector);
    setFormName(expense.material_name);
    setFormQty(expense.quantity);
    setFormUnit(expense.unit || 'un');
    setFormUnitPrice(expense.unit_price);
    setFormTotalAmount(expense.total_amount);
    setFormDate(expense.expense_date);
    setFormNotes(expense.notes || '');
    setModalOpen(true);
  };

  // Auto calculate total when qty or unit price changes
  const handleQtyChange = (val: number) => {
    setFormQty(val);
    setFormTotalAmount(Number((val * formUnitPrice).toFixed(2)));
  };

  const handleUnitPriceChange = (val: number) => {
    setFormUnitPrice(val);
    setFormTotalAmount(Number((formQty * val).toFixed(2)));
  };

  const handleTotalAmountChange = (val: number) => {
    setFormTotalAmount(val);
    if (formQty > 0) {
      setFormUnitPrice(Number((val / formQty).toFixed(2)));
    }
  };

  // Save Expense (Create or Update)
  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert('Por favor, informe o nome do material gasto.');
      return;
    }
    if (formTotalAmount <= 0) {
      alert('Por favor, informe um valor total válido para a despesa.');
      return;
    }

    setSaving(true);
    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;

    const payload = {
      sector: formSector,
      material_name: formName.trim(),
      quantity: Number(formQty) || 1,
      unit: formUnit.trim() || 'un',
      unit_price: Number(formUnitPrice) || 0,
      total_amount: Number(formTotalAmount) || 0,
      expense_date: formDate,
      notes: formNotes.trim(),
    };

    try {
      if (editingExpenseId) {
        await materialExpenseService.updateExpense(editingExpenseId, payload, userProfile);
      } else {
        await materialExpenseService.createExpense(payload, userProfile);
      }
      setModalOpen(false);
      triggerSync();
      await loadExpenses(true);
    } catch (err: any) {
      alert('Erro ao salvar gasto: ' + (err.message || 'Falha inesperada.'));
    } finally {
      setSaving(false);
    }
  };

  // Delete Expense
  const handleDeleteExpense = async (id: string, name: string) => {
    if (confirm(`Tem certeza que deseja excluir o registro de gasto de "${name}"?`)) {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;
      await materialExpenseService.deleteExpense(id, userProfile);
      triggerSync();
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-creme-dark shadow-soft">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 bg-rose/10 text-rose-dark rounded-xl">
              <TrendingDown className="w-5 h-5" />
            </span>
            <h1 className="font-serif text-2xl font-bold text-grafite tracking-tight">
              Controle de Materiais Gastos
            </h1>
          </div>
          <p className="text-xs text-grafite-muted mt-1">
            Registro detalhado e somatório automático de insumos, papéis, ingredientes e compras da confeitaria e papelaria.
          </p>
        </div>

        {/* Action Button: + Registrar Gasto (para Confeitaria / Geral) */}
        {activeSector !== 'papelaria' && (
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-2xl bg-rose-dark hover:bg-rose text-white text-xs font-semibold shadow-soft hover:shadow transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>+ Registrar Material Gasto</span>
          </button>
        )}
      </div>

      {/* Sector Navigation Tabs (Confeitaria vs Papelaria) */}
      <div className="flex flex-wrap items-center gap-2 border-b border-creme-dark pb-1">
        {/* Confeitaria Tab (Admin only) */}
        {isAdmin && (
          <button
            onClick={() => setActiveSector('confeitaria')}
            className={`flex items-center space-x-2 px-5 py-2.5 rounded-2xl font-semibold text-xs transition-all ${
              activeSector === 'confeitaria'
                ? 'bg-rose-dark text-white shadow-soft'
                : 'bg-white text-grafite-muted border border-creme-dark hover:bg-creme hover:text-grafite'
            }`}
          >
            <Cake className="w-4 h-4" />
            <span>Materiais — Confeitaria</span>
          </button>
        )}

        {/* Papelaria Tab (Admin and Papelaria) */}
        <button
          onClick={() => setActiveSector('papelaria')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-2xl font-semibold text-xs transition-all ${
            activeSector === 'papelaria'
              ? 'bg-rose-dark text-white shadow-soft'
              : 'bg-white text-grafite-muted border border-creme-dark hover:bg-creme hover:text-grafite'
          }`}
        >
          <Palette className="w-4 h-4" />
          <span>Materiais — Papelaria</span>
        </button>

        {/* Visão Geral (Admin only) */}
        {isAdmin && (
          <button
            onClick={() => setActiveSector('todos')}
            className={`flex items-center space-x-2 px-5 py-2.5 rounded-2xl font-semibold text-xs transition-all ${
              activeSector === 'todos'
                ? 'bg-grafite text-white shadow-soft'
                : 'bg-white text-grafite-muted border border-creme-dark hover:bg-creme hover:text-grafite'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Todos os Setores (Geral)</span>
          </button>
        )}
      </div>

      {activeSector === 'papelaria' ? (
        <StationeryMaterialsPanel currentUser={currentUser} defaultSubTab="estoque" />
      ) : (
        <>
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Current Month */}
        <div className="bg-white p-5 rounded-3xl border border-creme-dark shadow-soft space-y-2">
          <div className="flex items-center justify-between text-grafite-muted">
            <span className="text-xs font-semibold">Total do Mês Atual</span>
            <span className="p-1.5 bg-rose/10 text-rose-dark rounded-xl">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <p className="font-serif text-2xl font-bold text-grafite">
            R$ {summary.totalCurrentMonth.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-grafite-muted">
            Despesas registradas em {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
          </p>
        </div>

        {/* Total Filtered */}
        <div className="bg-white p-5 rounded-3xl border border-creme-dark shadow-soft space-y-2">
          <div className="flex items-center justify-between text-grafite-muted">
            <span className="text-xs font-semibold">Total do Período Filtrado</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-xl">
              <Filter className="w-4 h-4" />
            </span>
          </div>
          <p className="font-serif text-2xl font-bold text-blue-700">
            R$ {summary.totalFiltered.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-grafite-muted">
            {summary.countFiltered} itens no filtro atual
          </p>
        </div>

        {/* Total General */}
        <div className="bg-white p-5 rounded-3xl border border-creme-dark shadow-soft space-y-2">
          <div className="flex items-center justify-between text-grafite-muted">
            <span className="text-xs font-semibold">Total Geral Acumulado</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-xl">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <p className="font-serif text-2xl font-bold text-emerald-700">
            R$ {summary.totalGeneral.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-grafite-muted">
            {summary.countGeneral} despesas registradas no histórico
          </p>
        </div>

        {/* Sector badge indicator */}
        <div className="bg-white p-5 rounded-3xl border border-creme-dark shadow-soft space-y-2">
          <div className="flex items-center justify-between text-grafite-muted">
            <span className="text-xs font-semibold">Área Ativa</span>
            <span className="p-1.5 bg-creme text-grafite rounded-xl">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <p className="font-serif text-lg font-bold text-grafite capitalize">
            {activeSector === 'todos' ? 'Geral (Ambos)' : activeSector}
          </p>
          <p className="text-[11px] text-grafite-muted">
            {isPapelaria ? 'Acesso restrito à Papelaria' : 'Visualização por setor ou consolidada'}
          </p>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-creme-dark shadow-soft">
        {/* Month Selector & All Months Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-semibold text-grafite flex items-center space-x-1.5">
            <Calendar className="w-3.5 h-3.5 text-rose-dark" />
            <span>Mês:</span>
          </label>
          <input
            type="month"
            value={selectedMonth}
            disabled={allMonths}
            onChange={(e) => {
              setSelectedMonth(e.target.value);
              setAllMonths(false);
            }}
            className="p-1.5 bg-white border border-creme-dark rounded-xl text-xs text-grafite disabled:opacity-40 focus:ring-1 focus:ring-rose"
          />

          <button
            onClick={() => setAllMonths(!allMonths)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              allMonths
                ? 'bg-grafite text-white shadow-soft'
                : 'bg-creme/60 text-grafite-muted hover:bg-creme hover:text-grafite'
            }`}
          >
            {allMonths ? '✓ Todo o Período' : 'Ver Todo o Período'}
          </button>
        </div>

        {/* Search Input */}
        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 text-grafite-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar material gasto..."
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

      {/* Table / List of Expenses */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-rose-dark mb-2"></div>
          <p className="text-xs text-grafite-muted">Carregando despesas de materiais...</p>
        </div>
      ) : filteredExpenses.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-creme-dark shadow-soft">
          <Package className="w-12 h-12 text-creme-dark mx-auto mb-3" />
          <h3 className="font-serif text-lg font-bold text-grafite">Nenhum gasto registrado</h3>
          <p className="text-xs text-grafite-muted max-w-sm mx-auto mt-1 mb-4">
            {searchTerm || !allMonths
              ? 'Nenhum registro encontrado para os filtros selecionados.'
              : 'Nenhum material gasto foi registrado para esta área ainda.'}
          </p>
          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-rose-dark text-white text-xs font-semibold hover:bg-rose shadow-soft"
          >
            <Plus className="w-4 h-4" />
            <span>Registrar Primeiro Material</span>
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-creme-dark shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-creme/60 border-b border-creme-dark text-grafite font-bold">
                  <th className="py-3 px-4">Data</th>
                  <th className="py-3 px-4">Setor</th>
                  <th className="py-3 px-4">Material / Insumo</th>
                  <th className="py-3 px-4 text-center">Qtd / Unidade</th>
                  <th className="py-3 px-4 text-right">Valor Unitário</th>
                  <th className="py-3 px-4 text-right">Valor Total</th>
                  <th className="py-3 px-4">Observações</th>
                  <th className="py-3 px-4 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-creme-dark">
                {filteredExpenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-creme/20 transition-colors">
                    {/* Date */}
                    <td className="py-3 px-4 font-mono font-medium text-grafite whitespace-nowrap">
                      {expense.expense_date}
                    </td>

                    {/* Sector */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold ${
                          expense.sector === 'confeitaria'
                            ? 'bg-rose/10 text-rose-dark border border-rose/20'
                            : 'bg-purple-50 text-purple-700 border border-purple-200'
                        }`}
                      >
                        {expense.sector === 'confeitaria' ? (
                          <>
                            <Cake className="w-3 h-3" />
                            <span>Confeitaria</span>
                          </>
                        ) : (
                          <>
                            <Palette className="w-3 h-3" />
                            <span>Papelaria</span>
                          </>
                        )}
                      </span>
                    </td>

                    {/* Material Name */}
                    <td className="py-3 px-4 font-bold text-grafite">
                      {expense.material_name}
                    </td>

                    {/* Quantity & Unit */}
                    <td className="py-3 px-4 text-center font-mono">
                      {expense.quantity} {expense.unit}
                    </td>

                    {/* Unit Price */}
                    <td className="py-3 px-4 text-right font-mono text-grafite-muted">
                      R$ {expense.unit_price.toFixed(2)}
                    </td>

                    {/* Total Amount */}
                    <td className="py-3 px-4 text-right font-mono font-bold text-grafite">
                      R$ {expense.total_amount.toFixed(2)}
                    </td>

                    {/* Notes */}
                    <td className="py-3 px-4 text-grafite-muted text-[11px] max-w-xs truncate">
                      {expense.notes || '—'}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center space-x-1">
                        <button
                          onClick={() => handleOpenEditModal(expense)}
                          title="Editar gasto"
                          className="p-1.5 text-grafite-muted hover:text-grafite hover:bg-creme rounded-lg transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteExpense(expense.id, expense.material_name)}
                          title="Excluir gasto"
                          className="p-1.5 text-grafite-muted hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-creme/40 border-t border-creme-dark font-bold text-grafite">
                  <td colSpan={5} className="py-3 px-4 text-right">
                    Subtotal Filtrado ({filteredExpenses.length} itens):
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-sm text-rose-dark">
                    R$ {summary.totalFiltered.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
        </>
      )}

      {/* Modal: Novo / Editar Gasto */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-creme-dark">
            <div className="flex items-center justify-between border-b border-creme-dark pb-3">
              <div className="flex items-center space-x-2">
                <TrendingDown className="w-5 h-5 text-rose-dark" />
                <h3 className="font-serif text-lg font-bold text-grafite">
                  {editingExpenseId ? 'Editar Material Gasto' : 'Registrar Novo Material Gasto'}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-full text-grafite-muted hover:text-grafite hover:bg-creme"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="space-y-3 text-xs">
              {/* Sector Selector */}
              {isAdmin && (
                <div>
                  <label className="font-bold text-grafite block mb-1">Setor do Gasto:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormSector('confeitaria')}
                      className={`p-2 rounded-xl font-semibold border flex items-center justify-center space-x-1.5 transition-all ${
                        formSector === 'confeitaria'
                          ? 'bg-rose-dark text-white border-rose-dark shadow-soft'
                          : 'bg-white text-grafite border-creme-dark hover:bg-creme'
                      }`}
                    >
                      <Cake className="w-3.5 h-3.5" />
                      <span>Confeitaria</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormSector('papelaria')}
                      className={`p-2 rounded-xl font-semibold border flex items-center justify-center space-x-1.5 transition-all ${
                        formSector === 'papelaria'
                          ? 'bg-rose-dark text-white border-rose-dark shadow-soft'
                          : 'bg-white text-grafite border-creme-dark hover:bg-creme'
                      }`}
                    >
                      <Palette className="w-3.5 h-3.5" />
                      <span>Papelaria</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Material Name */}
              <div>
                <label className="font-bold text-grafite block mb-1">Nome do Material / Insumo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Papel Color Plus 180g Amarelo, Fita Banana, Chocolate Sicao..."
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                />
              </div>

              {/* Qty & Unit */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-grafite block mb-1">Quantidade:</label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    value={formQty}
                    onChange={(e) => handleQtyChange(Number(e.target.value) || 0)}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                  />
                </div>
                <div>
                  <label className="font-semibold text-grafite block mb-1">Unidade:</label>
                  <select
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                  >
                    <option value="un">un (unidades)</option>
                    <option value="pct">pct (pacote)</option>
                    <option value="folha">folhas</option>
                    <option value="kg">kg (quilos)</option>
                    <option value="g">g (gramas)</option>
                    <option value="m">m (metros)</option>
                    <option value="rolo">rolo</option>
                    <option value="cx">caixa</option>
                  </select>
                </div>
              </div>

              {/* Unit Price & Total Price */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-grafite block mb-1">Valor Unitário (R$):</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formUnitPrice}
                    onChange={(e) => handleUnitPriceChange(Number(e.target.value) || 0)}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                  />
                </div>
                <div>
                  <label className="font-bold text-grafite block mb-1">Valor Total (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={formTotalAmount}
                    onChange={(e) => handleTotalAmountChange(Number(e.target.value) || 0)}
                    className="w-full p-2 bg-white border border-rose rounded-xl text-xs font-bold focus:ring-1 focus:ring-rose"
                  />
                </div>
              </div>

              {/* Expense Date */}
              <div>
                <label className="font-semibold text-grafite block mb-1">Data da Compra / Uso:</label>
                <input
                  type="date"
                  required
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="font-semibold text-grafite block mb-1">Observações (opcional):</label>
                <textarea
                  rows={2}
                  placeholder="Loja onde comprou, lote, aplicação específica..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full p-2 bg-white border border-creme-dark rounded-xl text-xs focus:ring-1 focus:ring-rose"
                />
              </div>

              {/* Footer Buttons */}
              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-creme-dark">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-creme-dark text-grafite text-xs hover:bg-creme"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-rose-dark hover:bg-rose text-white text-xs font-semibold shadow-soft disabled:opacity-50 flex items-center space-x-1.5"
                >
                  {saving ? (
                    <span>Salvando...</span>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{editingExpenseId ? 'Salvar Alterações' : 'Registrar Gasto'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
