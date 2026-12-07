import React, { useState, useEffect, useMemo } from 'react';
import {
  Package,
  ShoppingCart,
  BarChart3,
  Plus,
  Minus,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Search,
  DollarSign,
  RefreshCw,
  X,
  Check,
  Calendar,
  TrendingDown,
  Layers,
} from 'lucide-react';
import { MaterialExpense, StationeryMaterial, UserProfile } from '../../types';
import { stationeryInventoryService } from '../../services/stationeryInventoryService';
import { materialExpenseService } from '../../services/materialExpenseService';
import { useSync } from '../../contexts/SyncContext';

interface StationeryMaterialsPanelProps {
  currentUser: UserProfile | null;
  defaultSubTab?: 'estoque' | 'compras' | 'comparativo';
}

const CATEGORIES = [
  'Papéis',
  'Adesivos & Fitas',
  'Corte & Plotter',
  'Tintas & Impressão',
  'Outros',
];

const UNITS = ['un', 'pct', 'folha', 'rolo', 'frasco', 'cx', 'kit'];

export const StationeryMaterialsPanel: React.FC<StationeryMaterialsPanelProps> = ({
  currentUser,
  defaultSubTab = 'estoque',
}) => {
  const { syncTick, triggerSync } = useSync();
  const [subTab, setSubTab] = useState<'estoque' | 'compras' | 'comparativo'>(defaultSubTab);
  const [materials, setMaterials] = useState<StationeryMaterial[]>([]);
  const [purchases, setPurchases] = useState<MaterialExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [needsTableSetup, setNeedsTableSetup] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('todos');
  const [onlyNeedsRestock, setOnlyNeedsRestock] = useState(false);

  // Month filter for purchases
  const currentMonthStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, []);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);
  const [allMonths, setAllMonths] = useState(false);

  // Modal: Add/Edit Catalog Material
  const [materialModalOpen, setMaterialModalOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<StationeryMaterial | null>(null);
  const [matName, setMatName] = useState('');
  const [matCategory, setMatCategory] = useState('Papéis');
  const [matUnit, setMatUnit] = useState('un');
  const [matStock, setMatStock] = useState<number>(0);
  const [matMin, setMatMin] = useState<number>(1);
  const [matReorder, setMatReorder] = useState<number>(2);
  const [matPrice, setMatPrice] = useState<number>(0);
  const [matNotes, setMatNotes] = useState('');
  const [savingMaterial, setSavingMaterial] = useState(false);

  // Modal: Register Purchase (O que comprei)
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [purchaseMaterialId, setPurchaseMaterialId] = useState<string>('');
  const [purchaseCustomName, setPurchaseCustomName] = useState('');
  const [purchaseQty, setPurchaseQty] = useState<number>(1);
  const [purchaseUnit, setPurchaseUnit] = useState('un');
  const [purchaseUnitPrice, setPurchaseUnitPrice] = useState<number>(0);
  const [purchaseTotal, setPurchaseTotal] = useState<number>(0);
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [purchaseNotes, setPurchaseNotes] = useState('');
  const [addToStock, setAddToStock] = useState(true);
  const [savingPurchase, setSavingPurchase] = useState(false);

  const userProfile = currentUser
    ? { id: currentUser.id, name: currentUser.full_name }
    : undefined;

  const loadData = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const [matRes, expRes] = await Promise.all([
        stationeryInventoryService.getMaterials(),
        materialExpenseService.getExpenses({ sector: 'papelaria' }),
      ]);
      setMaterials(matRes.data || []);
      setNeedsTableSetup(Boolean(matRes.needsTableSetup));
      setPurchases(expRes.data || []);
    } catch (err) {
      console.error('Erro ao carregar estoque e compras da papelaria:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(syncTick > 0);
  }, [syncTick]);

  // Helper: computes restock needs & matched purchase history per material
  const enrichedMaterials = useMemo(() => {
    return materials.map((mat) => {
      const matNameLower = mat.name.trim().toLowerCase();
      const matchedPurchases = purchases.filter(
        (p) => p.material_name.trim().toLowerCase() === matNameLower
      );
      const historyQty = matchedPurchases.reduce((s, p) => s + (Number(p.quantity) || 0), 0);
      const historySpent = matchedPurchases.reduce((s, p) => s + (Number(p.total_amount) || 0), 0);

      const purchasedQty = Math.max(Number(mat.purchased_quantity) || 0, historyQty);
      const totalSpent = Math.max(Number(mat.total_spent) || 0, historySpent);
      const stockQty = Number(mat.stock_quantity) || 0;
      const minQty = Number(mat.min_quantity) || 0;
      const reorderQty = Math.max(Number(mat.reorder_quantity) || 1, 1);

      const latestPurchase = matchedPurchases[0];
      const unitPrice =
        Number(mat.last_unit_price) > 0
          ? Number(mat.last_unit_price)
          : latestPurchase
          ? Number(latestPurchase.unit_price) || 0
          : 0;

      const needsRestock = stockQty <= minQty;
      const isOut = stockQty <= 0;
      const qtyToRestock = needsRestock
        ? Math.max(reorderQty, Math.ceil(minQty - stockQty + (stockQty === minQty ? 1 : 0)))
        : 0;
      const estimatedRestockCost = Number((qtyToRestock * unitPrice).toFixed(2));

      return {
        ...mat,
        stockQty,
        minQty,
        reorderQty,
        purchasedQty,
        totalSpent,
        unitPrice,
        needsRestock,
        isOut,
        qtyToRestock,
        estimatedRestockCost,
      };
    });
  }, [materials, purchases]);

  // Summary metrics for Comparative & Header cards
  const metrics = useMemo(() => {
    const totalPurchasesSpent = purchases.reduce((sum, p) => sum + (Number(p.total_amount) || 0), 0);
    const currentMonthSpent = purchases
      .filter((p) => p.expense_date.startsWith(currentMonthStr))
      .reduce((sum, p) => sum + (Number(p.total_amount) || 0), 0);
    const totalUnitsPurchased = purchases.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0);

    const totalStockUnits = enrichedMaterials.reduce((sum, m) => sum + m.stockQty, 0);
    const restockItems = enrichedMaterials.filter((m) => m.needsRestock);
    const outOfStockCount = enrichedMaterials.filter((m) => m.isOut).length;
    const totalEstimatedRestockCost = restockItems.reduce(
      (sum, m) => sum + m.estimatedRestockCost,
      0
    );
    const itemsMissingPriceCount = restockItems.filter((m) => m.unitPrice <= 0).length;

    const catalogNames = new Set(materials.map((m) => m.name.trim().toLowerCase()));
    const extraPurchases = purchases.filter(
      (p) => !catalogNames.has(p.material_name.trim().toLowerCase())
    );
    const extraPurchasesSpent = extraPurchases.reduce(
      (sum, p) => sum + (Number(p.total_amount) || 0),
      0
    );

    const combinedTotal = totalPurchasesSpent + totalEstimatedRestockCost;
    const spentPercent = combinedTotal > 0 ? Math.round((totalPurchasesSpent / combinedTotal) * 100) : 100;
    const restockPercent = combinedTotal > 0 ? 100 - spentPercent : 0;

    return {
      totalPurchasesSpent,
      currentMonthSpent,
      totalUnitsPurchased,
      totalStockUnits,
      restockCount: restockItems.length,
      outOfStockCount,
      totalEstimatedRestockCost,
      itemsMissingPriceCount,
      extraPurchases,
      extraPurchasesSpent,
      spentPercent,
      restockPercent,
    };
  }, [enrichedMaterials, purchases, materials, currentMonthStr]);

  // Filtered catalog items
  const filteredMaterials = useMemo(() => {
    return enrichedMaterials.filter((m) => {
      if (categoryFilter !== 'todos' && m.category !== categoryFilter) return false;
      if (onlyNeedsRestock && !m.needsRestock) return false;
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        if (
          !m.name.toLowerCase().includes(term) &&
          !m.category.toLowerCase().includes(term) &&
          !(m.notes || '').toLowerCase().includes(term)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [enrichedMaterials, categoryFilter, onlyNeedsRestock, searchTerm]);

  // Filtered purchases
  const filteredPurchases = useMemo(() => {
    return purchases.filter((p) => {
      if (!allMonths && selectedMonth && !p.expense_date.startsWith(selectedMonth)) return false;
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        if (
          !p.material_name.toLowerCase().includes(term) &&
          !(p.notes || '').toLowerCase().includes(term)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [purchases, allMonths, selectedMonth, searchTerm]);

  // Quick stock adjustment (-1 / +1)
  const handleAdjustStock = async (mat: StationeryMaterial, delta: number) => {
    const nextQty = Math.max(0, Number(((Number(mat.stock_quantity) || 0) + delta).toFixed(2)));
    setMaterials((prev) =>
      prev.map((item) => (item.id === mat.id ? { ...item, stock_quantity: nextQty } : item))
    );
    await stationeryInventoryService.updateMaterial(mat.id, { stock_quantity: nextQty }, userProfile);
    triggerSync();
  };

  // Open Material Modal
  const openCreateMaterialModal = () => {
    setEditingMaterial(null);
    setMatName('');
    setMatCategory('Papéis');
    setMatUnit('un');
    setMatStock(0);
    setMatMin(1);
    setMatReorder(2);
    setMatPrice(0);
    setMatNotes('');
    setMaterialModalOpen(true);
  };

  const openEditMaterialModal = (mat: StationeryMaterial) => {
    setEditingMaterial(mat);
    setMatName(mat.name);
    setMatCategory(mat.category || 'Papéis');
    setMatUnit(mat.unit || 'un');
    setMatStock(Number(mat.stock_quantity) || 0);
    setMatMin(Number(mat.min_quantity) || 1);
    setMatReorder(Number(mat.reorder_quantity) || 1);
    setMatPrice(Number(mat.last_unit_price) || 0);
    setMatNotes(mat.notes || '');
    setMaterialModalOpen(true);
  };

  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matName.trim()) {
      alert('Informe o nome do material.');
      return;
    }

    setSavingMaterial(true);
    try {
      const payload = {
        name: matName.trim(),
        category: matCategory,
        unit: matUnit.trim() || 'un',
        stock_quantity: Math.max(0, Number(matStock) || 0),
        min_quantity: Math.max(0, Number(matMin) || 0),
        reorder_quantity: Math.max(1, Number(matReorder) || 1),
        last_unit_price: Math.max(0, Number(matPrice) || 0),
        notes: matNotes.trim(),
      };

      const res = editingMaterial
        ? await stationeryInventoryService.updateMaterial(editingMaterial.id, payload, userProfile)
        : await stationeryInventoryService.createMaterial(
            {
              ...payload,
              purchased_quantity: 0,
              total_spent: 0,
              is_active: true,
            },
            userProfile
          );

      if (res.error) {
        alert('Erro ao salvar material: ' + res.error);
        return;
      }

      setMaterialModalOpen(false);
      triggerSync();
      await loadData(true);
    } finally {
      setSavingMaterial(false);
    }
  };

  const handleDeleteMaterial = async (mat: StationeryMaterial) => {
    if (!confirm(`Remover "${mat.name}" do catálogo de reposição da papelaria?`)) return;
    setMaterials((prev) => prev.filter((m) => m.id !== mat.id));
    await stationeryInventoryService.deleteMaterial(mat.id);
    triggerSync();
  };

  // Open Purchase Modal (optionally pre-selecting a catalog item)
  const openPurchaseModal = (preselectedMaterial?: (typeof enrichedMaterials)[0]) => {
    if (preselectedMaterial) {
      setPurchaseMaterialId(preselectedMaterial.id);
      setPurchaseCustomName(preselectedMaterial.name);
      const suggestedQty = preselectedMaterial.needsRestock
        ? preselectedMaterial.qtyToRestock
        : preselectedMaterial.reorderQty || 1;
      setPurchaseQty(suggestedQty);
      setPurchaseUnit(preselectedMaterial.unit || 'un');
      setPurchaseUnitPrice(preselectedMaterial.unitPrice || 0);
      setPurchaseTotal(Number((suggestedQty * (preselectedMaterial.unitPrice || 0)).toFixed(2)));
    } else if (enrichedMaterials.length > 0) {
      const first = enrichedMaterials[0];
      setPurchaseMaterialId(first.id);
      setPurchaseCustomName(first.name);
      setPurchaseQty(1);
      setPurchaseUnit(first.unit || 'un');
      setPurchaseUnitPrice(first.unitPrice || 0);
      setPurchaseTotal(first.unitPrice || 0);
    } else {
      setPurchaseMaterialId('custom');
      setPurchaseCustomName('');
      setPurchaseQty(1);
      setPurchaseUnit('un');
      setPurchaseUnitPrice(0);
      setPurchaseTotal(0);
    }
    setPurchaseDate(new Date().toISOString().split('T')[0]);
    setPurchaseNotes('');
    setAddToStock(true);
    setPurchaseModalOpen(true);
  };

  const handleSelectPurchaseMaterial = (selectedId: string) => {
    setPurchaseMaterialId(selectedId);
    if (selectedId === 'custom') {
      setPurchaseCustomName('');
      return;
    }
    const found = enrichedMaterials.find((m) => m.id === selectedId);
    if (found) {
      setPurchaseCustomName(found.name);
      setPurchaseUnit(found.unit || 'un');
      const suggestedQty = found.needsRestock ? found.qtyToRestock : 1;
      setPurchaseQty(suggestedQty);
      setPurchaseUnitPrice(found.unitPrice || 0);
      setPurchaseTotal(Number((suggestedQty * (found.unitPrice || 0)).toFixed(2)));
    }
  };

  const handlePurchaseQtyChange = (val: number) => {
    setPurchaseQty(val);
    setPurchaseTotal(Number((val * purchaseUnitPrice).toFixed(2)));
  };

  const handlePurchaseUnitPriceChange = (val: number) => {
    setPurchaseUnitPrice(val);
    setPurchaseTotal(Number((purchaseQty * val).toFixed(2)));
  };

  const handlePurchaseTotalChange = (val: number) => {
    setPurchaseTotal(val);
    if (purchaseQty > 0) {
      setPurchaseUnitPrice(Number((val / purchaseQty).toFixed(2)));
    }
  };

  const handleSavePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetMat = enrichedMaterials.find((m) => m.id === purchaseMaterialId);
    const finalName =
      purchaseMaterialId === 'custom'
        ? purchaseCustomName.trim()
        : targetMat?.name || purchaseCustomName.trim();

    if (!finalName) {
      alert('Selecione ou informe o material comprado.');
      return;
    }
    if (purchaseTotal <= 0) {
      alert('Informe o valor total gasto na compra.');
      return;
    }

    setSavingPurchase(true);
    try {
      const res = await stationeryInventoryService.registerPurchase({
        material: targetMat,
        materialName: finalName,
        quantity: Number(purchaseQty) || 1,
        unit: purchaseUnit.trim() || 'un',
        unitPrice: Number(purchaseUnitPrice) || 0,
        totalAmount: Number(purchaseTotal) || 0,
        purchaseDate,
        notes: purchaseNotes.trim(),
        addToStock,
        userProfile,
      });

      if (!res.success) {
        alert('Erro ao registrar compra: ' + (res.error || 'Falha inesperada.'));
        return;
      }

      setPurchaseModalOpen(false);
      triggerSync();
      await loadData(true);
    } finally {
      setSavingPurchase(false);
    }
  };

  const handleDeletePurchase = async (expense: MaterialExpense) => {
    if (!confirm(`Excluir o registro da compra "${expense.material_name}" (R$ ${Number(expense.total_amount).toFixed(2)})?`)) {
      return;
    }
    setPurchases((prev) => prev.filter((p) => p.id !== expense.id));
    await materialExpenseService.deleteExpense(expense.id, userProfile);
    triggerSync();
    await loadData(true);
  };

  return (
    <div className="space-y-5">
      {needsTableSetup && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            <b>Modo de catálogo local ativo:</b> Execute o script{' '}
            <code className="bg-white/80 px-1.5 py-0.5 rounded font-mono">supabase/stationery_materials.sql</code>{' '}
            no SQL Editor do Supabase para sincronizar o estoque entre celular e computador.
          </span>
        </div>
      )}

      {/* Top Action & Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-3xl border border-creme-dark shadow-soft space-y-1">
          <div className="flex items-center justify-between text-xs text-grafite-muted">
            <span className="font-semibold">Em Estoque (Catálogo)</span>
            <span className="p-1.5 bg-verde-faint text-verde rounded-xl">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <p className="font-serif text-2xl font-bold text-grafite">
            {materials.length} <span className="text-xs font-sans font-normal text-grafite-muted">itens ({metrics.totalStockUnits} un)</span>
          </p>
          <p className="text-[11px] text-grafite-muted">
            {metrics.outOfStockCount > 0
              ? `${metrics.outOfStockCount} zerados no estoque`
              : 'Nenhum item zerado'}
          </p>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-creme-dark shadow-soft space-y-1">
          <div className="flex items-center justify-between text-xs text-grafite-muted">
            <span className="font-semibold">O que Já Comprei (Total)</span>
            <span className="p-1.5 bg-rose/10 text-rose-dark rounded-xl">
              <ShoppingCart className="w-4 h-4" />
            </span>
          </div>
          <p className="font-serif text-2xl font-bold text-rose-dark">
            R$ {metrics.totalPurchasesSpent.toFixed(2)}
          </p>
          <p className="text-[11px] text-grafite-muted">
            Mês atual: R$ {metrics.currentMonthSpent.toFixed(2)} • {purchases.length} compra(s)
          </p>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-amber-200 bg-amber-50/30 shadow-soft space-y-1">
          <div className="flex items-center justify-between text-xs text-amber-800">
            <span className="font-semibold">Precisa Repor Agora</span>
            <span className="p-1.5 bg-amber-100 text-amber-800 rounded-xl">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <p className="font-serif text-2xl font-bold text-amber-900">
            R$ {metrics.totalEstimatedRestockCost.toFixed(2)}
          </p>
          <p className="text-[11px] text-amber-800">
            {metrics.restockCount} {metrics.restockCount === 1 ? 'material' : 'materiais'} abaixo do mínimo
          </p>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-creme-dark shadow-soft flex flex-col justify-between gap-2">
          <button
            type="button"
            onClick={() => openPurchaseModal()}
            className="w-full flex items-center justify-center space-x-1.5 px-4 py-2 rounded-xl bg-rose-dark hover:bg-rose text-white text-xs font-semibold shadow-soft transition-all"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>+ Registrar Compra</span>
          </button>
          <button
            type="button"
            onClick={openCreateMaterialModal}
            className="w-full flex items-center justify-center space-x-1.5 px-4 py-2 rounded-xl bg-creme hover:bg-creme-dark text-grafite text-xs font-semibold border border-creme-dark transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Novo Item no Catálogo</span>
          </button>
        </div>
      </div>

      {/* Sub-tabs: Estoque vs O que Comprei vs Comparativo */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-creme-dark shadow-soft">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('estoque')}
            className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              subTab === 'estoque'
                ? 'bg-grafite text-white shadow-soft'
                : 'bg-creme/60 text-grafite-muted hover:bg-creme hover:text-grafite'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>O que Tenho em Estoque ({materials.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('compras')}
            className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              subTab === 'compras'
                ? 'bg-rose-dark text-white shadow-soft'
                : 'bg-creme/60 text-grafite-muted hover:bg-creme hover:text-grafite'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>O que Eu Comprei ({purchases.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('comparativo')}
            className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              subTab === 'comparativo'
                ? 'bg-verde text-white shadow-soft'
                : 'bg-creme/60 text-grafite-muted hover:bg-creme hover:text-grafite'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Comparativo: Gasto vs Reposição</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative min-w-[200px] flex-1 sm:flex-initial">
          <Search className="w-3.5 h-3.5 text-grafite-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar material..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-creme/40 border border-creme-dark rounded-xl text-xs text-grafite placeholder:text-grafite-muted focus:bg-white focus:outline-none focus:ring-1 focus:ring-rose"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-rose-dark mb-2" />
          <p className="text-xs text-grafite-muted">Carregando catálogo e estoque da papelaria...</p>
        </div>
      ) : (
        <>
          {/* SUB-TAB 1: O QUE TENHO EM ESTOQUE (CATÁLOGO DE REPOSIÇÃO) */}
          {subTab === 'estoque' && (
            <div className="space-y-3">
              {/* Category & Restock filter */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('todos')}
                    className={`px-3 py-1 rounded-xl text-xs font-semibold ${
                      categoryFilter === 'todos'
                        ? 'bg-rose-dark text-white'
                        : 'bg-white border border-creme-dark text-grafite-muted hover:text-grafite'
                    }`}
                  >
                    Todos
                  </button>
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1 rounded-xl text-xs font-semibold ${
                        categoryFilter === cat
                          ? 'bg-rose-dark text-white'
                          : 'bg-white border border-creme-dark text-grafite-muted hover:text-grafite'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <label className="flex items-center space-x-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyNeedsRestock}
                    onChange={(e) => setOnlyNeedsRestock(e.target.checked)}
                    className="rounded text-rose-dark focus:ring-rose"
                  />
                  <span>Mostrar apenas o que precisa repor ({metrics.restockCount})</span>
                </label>
              </div>

              {filteredMaterials.length === 0 ? (
                <div className="py-14 text-center bg-white rounded-3xl border border-creme-dark shadow-soft">
                  <Package className="w-10 h-10 text-creme-dark mx-auto mb-2" />
                  <p className="text-sm font-bold text-grafite">Nenhum material encontrado</p>
                  <p className="text-xs text-grafite-muted mt-1">
                    Ajuste os filtros ou adicione um novo item no catálogo.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredMaterials.map((mat) => (
                    <div
                      key={mat.id}
                      className={`bg-white rounded-2xl border p-4 shadow-soft flex flex-col justify-between gap-3 ${
                        mat.isOut
                          ? 'border-red-300 bg-red-50/20'
                          : mat.needsRestock
                          ? 'border-amber-300 bg-amber-50/20'
                          : 'border-creme-dark'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-creme text-grafite-muted">
                              {mat.category}
                            </span>
                            {mat.isOut ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                                Acabou • Repor {mat.qtyToRestock} {mat.unit}
                              </span>
                            ) : mat.needsRestock ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                Acabando • Repor {mat.qtyToRestock} {mat.unit}
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center space-x-1">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Estoque OK</span>
                              </span>
                            )}
                          </div>
                          <h3 className="font-bold text-sm text-grafite">{mat.name}</h3>
                          <p className="text-[11px] text-grafite-muted mt-0.5">
                            Mínimo: <b>{mat.minQty} {mat.unit}</b> • Preço ref.:{' '}
                            <b>{mat.unitPrice > 0 ? `R$ ${mat.unitPrice.toFixed(2)}/${mat.unit}` : 'Não informado'}</b>
                          </p>
                        </div>

                        <div className="flex items-center space-x-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditMaterialModal(mat)}
                            className="p-1.5 rounded-lg text-grafite-muted hover:text-grafite hover:bg-creme"
                            title="Editar material e estoque mínimo"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMaterial(mat)}
                            className="p-1.5 rounded-lg text-grafite-muted hover:text-red-600 hover:bg-red-50"
                            title="Remover do catálogo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Stock counter & Quick purchase */}
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-creme-dark">
                        <div className="flex items-center space-x-2">
                          <span className="text-[11px] font-semibold text-grafite-muted">Em estoque:</span>
                          <div className="flex items-center space-x-1 bg-creme/60 rounded-xl p-1 border border-creme-dark">
                            <button
                              type="button"
                              onClick={() => handleAdjustStock(mat, -1)}
                              disabled={mat.stockQty <= 0}
                              className="w-7 h-7 rounded-lg bg-white hover:bg-rose-faint text-grafite flex items-center justify-center disabled:opacity-40 shadow-sm"
                              title="Dar baixa (-1)"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-bold text-grafite min-w-[52px] text-center">
                              {mat.stockQty} {mat.unit}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAdjustStock(mat, 1)}
                              className="w-7 h-7 rounded-lg bg-white hover:bg-verde-faint text-grafite flex items-center justify-center shadow-sm"
                              title="Adicionar (+1)"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openPurchaseModal(mat)}
                          className="px-3 py-1.5 rounded-xl bg-rose-dark hover:bg-rose text-white text-[11px] font-semibold flex items-center space-x-1 shadow-soft shrink-0"
                        >
                          <ShoppingCart className="w-3 h-3" />
                          <span>+ Comprar</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB 2: O QUE EU COMPREI (HISTÓRICO DE COMPRAS DA PAPELARIA) */}
          {subTab === 'compras' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3.5 rounded-2xl border border-creme-dark shadow-soft">
                <div className="flex items-center space-x-2 text-xs">
                  <Calendar className="w-4 h-4 text-rose-dark" />
                  <span className="font-semibold text-grafite">Período:</span>
                  <input
                    type="month"
                    value={selectedMonth}
                    disabled={allMonths}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="px-2.5 py-1 bg-creme/40 border border-creme-dark rounded-xl text-xs disabled:opacity-50"
                  />
                  <label className="flex items-center space-x-1.5 cursor-pointer font-medium text-grafite-muted">
                    <input
                      type="checkbox"
                      checked={allMonths}
                      onChange={(e) => setAllMonths(e.target.checked)}
                      className="rounded text-rose-dark"
                    />
                    <span>Todos os meses</span>
                  </label>
                </div>

                <div className="text-xs font-bold text-rose-dark">
                  Total comprado no filtro: R${' '}
                  {filteredPurchases
                    .reduce((s, p) => s + (Number(p.total_amount) || 0), 0)
                    .toFixed(2)}
                </div>
              </div>

              {filteredPurchases.length === 0 ? (
                <div className="py-14 text-center bg-white rounded-3xl border border-creme-dark shadow-soft">
                  <ShoppingCart className="w-10 h-10 text-creme-dark mx-auto mb-2" />
                  <p className="text-sm font-bold text-grafite">Nenhuma compra registrada neste período</p>
                  <p className="text-xs text-grafite-muted mt-1 mb-4">
                    Registre o que você comprou para controlar o gasto e atualizar o estoque automaticamente.
                  </p>
                  <button
                    type="button"
                    onClick={() => openPurchaseModal()}
                    className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-rose-dark text-white text-xs font-semibold hover:bg-rose"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Registrar Primeira Compra</span>
                  </button>
                </div>
              ) : (
                <div className="bg-white rounded-3xl border border-creme-dark shadow-soft overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-creme/60 border-b border-creme-dark text-grafite-muted">
                          <th className="py-3 px-4 font-semibold">Data</th>
                          <th className="py-3 px-4 font-semibold">Material Comprado</th>
                          <th className="py-3 px-4 font-semibold">Qtd</th>
                          <th className="py-3 px-4 font-semibold">Valor Unit.</th>
                          <th className="py-3 px-4 font-semibold">Total Gasto</th>
                          <th className="py-3 px-4 font-semibold text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-creme-dark">
                        {filteredPurchases.map((exp) => (
                          <tr key={exp.id} className="hover:bg-creme/20">
                            <td className="py-3 px-4 font-mono text-grafite-muted whitespace-nowrap">
                              {exp.expense_date.split('-').reverse().join('/')}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-bold text-grafite">{exp.material_name}</p>
                              {exp.notes && (
                                <p className="text-[11px] text-grafite-muted">{exp.notes}</p>
                              )}
                            </td>
                            <td className="py-3 px-4 font-semibold text-grafite whitespace-nowrap">
                              {exp.quantity} {exp.unit}
                            </td>
                            <td className="py-3 px-4 text-grafite-muted whitespace-nowrap">
                              R$ {Number(exp.unit_price || 0).toFixed(2)}
                            </td>
                            <td className="py-3 px-4 font-bold text-rose-dark whitespace-nowrap">
                              R$ {Number(exp.total_amount || 0).toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeletePurchase(exp)}
                                className="p-1.5 rounded-lg text-grafite-muted hover:text-red-600 hover:bg-red-50"
                                title="Excluir compra"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB 3: COMPARATIVO DO QUE GASTEI COM O QUE PRECISA REPOR */}
          {subTab === 'comparativo' && (
            <div className="space-y-4">
              {/* Visual Progress Bar Comparison */}
              <div className="bg-white rounded-3xl border border-creme-dark p-5 shadow-soft space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-grafite flex items-center space-x-2">
                      <BarChart3 className="w-5 h-5 text-verde" />
                      <span>Comparativo: Já Gasto vs Falta Repor</span>
                    </h3>
                    <p className="text-xs text-grafite-muted">
                      Compare tudo que já foi comprado na papelaria com a previsão de custo para repor o estoque em falta.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadData(false)}
                    className="self-start flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-creme hover:bg-creme-dark text-xs font-semibold text-grafite"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Atualizar</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-rose-faint/50 border border-rose/20">
                    <p className="text-[11px] font-bold uppercase text-rose-dark">Já Gasto (Compras)</p>
                    <p className="font-serif text-2xl font-bold text-rose-dark mt-1">
                      R$ {metrics.totalPurchasesSpent.toFixed(2)}
                    </p>
                    <p className="text-[11px] text-grafite-muted mt-0.5">
                      {metrics.totalUnitsPurchased} itens comprados ({metrics.spentPercent}% do total)
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
                    <p className="text-[11px] font-bold uppercase text-amber-800">Precisa Repor (Estimado)</p>
                    <p className="font-serif text-2xl font-bold text-amber-900 mt-1">
                      R$ {metrics.totalEstimatedRestockCost.toFixed(2)}
                    </p>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      {metrics.restockCount} itens em falta/baixo ({metrics.restockPercent}% do total)
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-creme border border-creme-dark">
                    <p className="text-[11px] font-bold uppercase text-grafite-muted">Total (Gasto + Reposição)</p>
                    <p className="font-serif text-2xl font-bold text-grafite mt-1">
                      R$ {(metrics.totalPurchasesSpent + metrics.totalEstimatedRestockCost).toFixed(2)}
                    </p>
                    <p className="text-[11px] text-grafite-muted mt-0.5">
                      {metrics.itemsMissingPriceCount > 0
                        ? `${metrics.itemsMissingPriceCount} item(ns) a repor ainda sem preço de referência`
                        : 'Todos os itens a repor têm preço calculado'}
                    </p>
                  </div>
                </div>

                {/* Comparison Stacked Bar */}
                <div className="space-y-1.5">
                  <div className="h-4 w-full rounded-full bg-creme overflow-hidden flex border border-creme-dark">
                    <div
                      className="bg-rose-dark h-full transition-all"
                      style={{ width: `${metrics.spentPercent}%` }}
                      title={`Já Gasto: ${metrics.spentPercent}%`}
                    />
                    <div
                      className="bg-amber-500 h-full transition-all"
                      style={{ width: `${metrics.restockPercent}%` }}
                      title={`Precisa Repor: ${metrics.restockPercent}%`}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-grafite-muted">
                    <span className="flex items-center space-x-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-dark inline-block" />
                      <span>Já Gasto ({metrics.spentPercent}%)</span>
                    </span>
                    <span className="flex items-center space-x-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
                      <span>A Repor ({metrics.restockPercent}%)</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Item-by-Item Comparison Table */}
              <div className="bg-white rounded-3xl border border-creme-dark shadow-soft overflow-hidden">
                <div className="px-5 py-3.5 border-b border-creme-dark flex items-center justify-between">
                  <h4 className="font-bold text-xs text-grafite uppercase tracking-wider flex items-center space-x-1.5">
                    <Layers className="w-4 h-4 text-rose-dark" />
                    <span>Comparativo Item a Item (Catálogo da Papelaria)</span>
                  </h4>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-creme/60 border-b border-creme-dark text-grafite-muted">
                        <th className="py-3 px-4 font-semibold">Material</th>
                        <th className="py-3 px-4 font-semibold">Em Estoque</th>
                        <th className="py-3 px-4 font-semibold">Já Comprei (Gasto)</th>
                        <th className="py-3 px-4 font-semibold">Falta Repor</th>
                        <th className="py-3 px-4 font-semibold">Custo p/ Repor</th>
                        <th className="py-3 px-4 font-semibold text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-creme-dark">
                      {[...enrichedMaterials]
                        .sort((a, b) => Number(b.needsRestock) - Number(a.needsRestock))
                        .map((mat) => (
                          <tr
                            key={mat.id}
                            className={mat.needsRestock ? 'bg-amber-50/40' : 'hover:bg-creme/20'}
                          >
                            <td className="py-3 px-4">
                              <p className="font-bold text-grafite">{mat.name}</p>
                              <p className="text-[10px] text-grafite-muted">
                                {mat.category} • Preço ref.:{' '}
                                {mat.unitPrice > 0 ? `R$ ${mat.unitPrice.toFixed(2)}/${mat.unit}` : 'Sem preço'}
                              </p>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`font-bold ${
                                  mat.isOut
                                    ? 'text-red-700'
                                    : mat.needsRestock
                                    ? 'text-amber-800'
                                    : 'text-verde-dark'
                                }`}
                              >
                                {mat.stockQty} {mat.unit}
                              </span>
                              <span className="text-[10px] text-grafite-muted block">
                                Mín: {mat.minQty} {mat.unit}
                              </span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className="font-bold text-rose-dark">
                                R$ {mat.totalSpent.toFixed(2)}
                              </span>
                              <span className="text-[10px] text-grafite-muted block">
                                {mat.purchasedQty} {mat.unit} comprados
                              </span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {mat.needsRestock ? (
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                                  Repor {mat.qtyToRestock} {mat.unit}
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                                  OK (0)
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {mat.needsRestock ? (
                                mat.unitPrice > 0 ? (
                                  <span className="font-bold text-amber-900">
                                    R$ {mat.estimatedRestockCost.toFixed(2)}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => openEditMaterialModal(mat)}
                                    className="text-[11px] font-semibold text-rose-dark underline"
                                  >
                                    Definir preço
                                  </button>
                                )
                              ) : (
                                <span className="text-grafite-muted">R$ 0,00</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openPurchaseModal(mat)}
                                className="px-2.5 py-1 rounded-lg bg-rose-dark hover:bg-rose text-white text-[11px] font-semibold"
                              >
                                + Comprar
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                {metrics.extraPurchases.length > 0 && (
                  <div className="px-5 py-3 bg-creme/40 border-t border-creme-dark text-[11px] text-grafite-muted flex items-center justify-between">
                    <span>
                      Outras compras registradas fora do catálogo fixo ({metrics.extraPurchases.length} registro(s)):
                    </span>
                    <span className="font-bold text-grafite">
                      R$ {metrics.extraPurchasesSpent.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* MODAL: Novo / Editar Material do Catálogo */}
      {materialModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-creme-dark max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-creme-dark pb-3">
              <h3 className="font-serif text-lg font-bold text-grafite">
                {editingMaterial ? 'Editar Material do Catálogo' : 'Novo Material de Reposição'}
              </h3>
              <button
                type="button"
                onClick={() => setMaterialModalOpen(false)}
                className="p-1 rounded-full text-grafite-muted hover:bg-creme"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMaterial} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-grafite block mb-1">Nome do Material *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Papel Color Plus 180g"
                  value={matName}
                  onChange={(e) => setMatName(e.target.value)}
                  className="w-full p-2.5 bg-white border border-creme-dark rounded-xl focus:ring-1 focus:ring-rose"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-grafite block mb-1">Categoria:</label>
                  <select
                    value={matCategory}
                    onChange={(e) => setMatCategory(e.target.value)}
                    className="w-full p-2.5 bg-white border border-creme-dark rounded-xl"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-grafite block mb-1">Unidade:</label>
                  <select
                    value={matUnit}
                    onChange={(e) => setMatUnit(e.target.value)}
                    className="w-full p-2.5 bg-white border border-creme-dark rounded-xl"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold text-grafite block mb-1">Em Estoque:</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={matStock}
                    onChange={(e) => setMatStock(Number(e.target.value))}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-grafite block mb-1">Mínimo Alerta:</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={matMin}
                    onChange={(e) => setMatMin(Number(e.target.value))}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-grafite block mb-1">Qtd Repor:</label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    value={matReorder}
                    onChange={(e) => setMatReorder(Number(e.target.value))}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-grafite block mb-1">
                  Preço Unitário de Referência (R$):
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={matPrice}
                  onChange={(e) => setMatPrice(Number(e.target.value))}
                  className="w-full p-2.5 bg-white border border-creme-dark rounded-xl"
                />
                <p className="text-[10px] text-grafite-muted mt-1">
                  Usado no comparativo para estimar quanto custará repor este item.
                </p>
              </div>

              <div>
                <label className="font-semibold text-grafite block mb-1">Observações:</label>
                <input
                  type="text"
                  placeholder="Fornecedor, gramatura, cor preferida..."
                  value={matNotes}
                  onChange={(e) => setMatNotes(e.target.value)}
                  className="w-full p-2.5 bg-white border border-creme-dark rounded-xl"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-creme-dark">
                <button
                  type="button"
                  onClick={() => setMaterialModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-creme-dark text-grafite hover:bg-creme"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingMaterial}
                  className="px-5 py-2 rounded-xl bg-rose-dark hover:bg-rose text-white font-semibold flex items-center space-x-1 disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{savingMaterial ? 'Salvando...' : 'Salvar'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Registrar Compra (O que Comprei) */}
      {purchaseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-creme-dark max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-creme-dark pb-3">
              <div className="flex items-center space-x-2">
                <ShoppingCart className="w-5 h-5 text-rose-dark" />
                <h3 className="font-serif text-lg font-bold text-grafite">Registrar Compra (Papelaria)</h3>
              </div>
              <button
                type="button"
                onClick={() => setPurchaseModalOpen(false)}
                className="p-1 rounded-full text-grafite-muted hover:bg-creme"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePurchase} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-grafite block mb-1">Material do Catálogo:</label>
                <select
                  value={purchaseMaterialId}
                  onChange={(e) => handleSelectPurchaseMaterial(e.target.value)}
                  className="w-full p-2.5 bg-white border border-creme-dark rounded-xl"
                >
                  {enrichedMaterials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (Estoque: {m.stockQty} {m.unit})
                    </option>
                  ))}
                  <option value="custom">+ Outro material (digitar nome)</option>
                </select>
              </div>

              {purchaseMaterialId === 'custom' && (
                <div>
                  <label className="font-bold text-grafite block mb-1">Nome do Material *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Cola quente / Acetato"
                    value={purchaseCustomName}
                    onChange={(e) => setPurchaseCustomName(e.target.value)}
                    className="w-full p-2.5 bg-white border border-creme-dark rounded-xl"
                  />
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold text-grafite block mb-1">Quantidade:</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    required
                    value={purchaseQty}
                    onChange={(e) => handlePurchaseQtyChange(Number(e.target.value))}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-grafite block mb-1">Unidade:</label>
                  <input
                    type="text"
                    value={purchaseUnit}
                    onChange={(e) => setPurchaseUnit(e.target.value)}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-grafite block mb-1">Data:</label>
                  <input
                    type="date"
                    required
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full p-2 bg-white border border-creme-dark rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-grafite block mb-1">Valor Unitário (R$):</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={purchaseUnitPrice}
                    onChange={(e) => handlePurchaseUnitPriceChange(Number(e.target.value))}
                    className="w-full p-2.5 bg-white border border-creme-dark rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-rose-dark block mb-1">Total Gasto (R$) *:</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={purchaseTotal}
                    onChange={(e) => handlePurchaseTotalChange(Number(e.target.value))}
                    className="w-full p-2.5 bg-white border border-rose/40 rounded-xl font-bold text-rose-dark"
                  />
                </div>
              </div>

              {purchaseMaterialId !== 'custom' && (
                <label className="flex items-center space-x-2 p-2.5 rounded-xl bg-verde-faint/60 border border-verde/20 cursor-pointer text-verde-dark font-semibold">
                  <input
                    type="checkbox"
                    checked={addToStock}
                    onChange={(e) => setAddToStock(e.target.checked)}
                    className="rounded text-verde"
                  />
                  <span>Somar automaticamente +{purchaseQty} {purchaseUnit} ao estoque atual</span>
                </label>
              )}

              <div>
                <label className="font-semibold text-grafite block mb-1">Observações / Loja:</label>
                <input
                  type="text"
                  placeholder="Ex: Papelaria Central / NF"
                  value={purchaseNotes}
                  onChange={(e) => setPurchaseNotes(e.target.value)}
                  className="w-full p-2.5 bg-white border border-creme-dark rounded-xl"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-creme-dark">
                <button
                  type="button"
                  onClick={() => setPurchaseModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-creme-dark text-grafite hover:bg-creme"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingPurchase}
                  className="px-5 py-2 rounded-xl bg-rose-dark hover:bg-rose text-white font-semibold flex items-center space-x-1 disabled:opacity-50"
                >
                  <DollarSign className="w-4 h-4" />
                  <span>{savingPurchase ? 'Salvando...' : 'Salvar Compra'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
