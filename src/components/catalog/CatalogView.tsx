import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  Layers,
  Palette,
  CheckCircle2,
  Package,
  DollarSign
} from 'lucide-react';
import { Product, Kit } from '../../types';
import { catalogService } from '../../services/catalogService';
import { useSync } from '../../contexts/SyncContext';

export const CatalogView: React.FC = () => {
  const { syncTick, triggerSync } = useSync();
  const [activeTab, setActiveTab] = useState<'produtos' | 'kits'>('produtos');
  const [products, setProducts] = useState<Product[]>([]);
  const [kits, setKits] = useState<Kit[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal new product
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);

  const loadData = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const [p, k] = await Promise.all([
        catalogService.getProducts(),
        catalogService.getKits(),
      ]);
      setProducts(p);
      setKits(k);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(syncTick > 0);
  }, [syncTick]);

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct?.name || !editingProduct?.price) return;

    await catalogService.saveProduct(editingProduct);
    setProductModalOpen(false);
    setEditingProduct(null);
    triggerSync();
    loadData(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-grafite tracking-tight flex items-center space-x-2">
            <BookOpen className="w-6 h-6 text-rose" />
            <span>Catálogo de Produtos & Kits</span>
          </h2>
          <p className="text-xs text-grafite-muted">
            Gerencie o catálogo de doces artesanais, kits de festa e regras automáticas de papelaria.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex bg-creme-light p-1 rounded-xl border border-creme-dark text-xs">
            <button
              onClick={() => setActiveTab('produtos')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                activeTab === 'produtos' ? 'bg-rose text-white shadow-soft' : 'text-grafite-muted'
              }`}
            >
              Doces & Produtos ({products.length})
            </button>
            <button
              onClick={() => setActiveTab('kits')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                activeTab === 'kits' ? 'bg-rose text-white shadow-soft' : 'text-grafite-muted'
              }`}
            >
              Kits de Festa ({kits.length})
            </button>
          </div>

          <button
            onClick={() => {
              setEditingProduct({
                name: '',
                category: 'Doces Personalizados',
                sector: 'confeitaria',
                unit: 'unidade',
                price: 10.0,
                cost: 4.0,
                is_active: true,
              });
              setProductModalOpen(true);
            }}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-rose hover:bg-rose-dark text-white text-xs font-semibold shadow-card"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Item</span>
          </button>
        </div>
      </div>

      {/* Products Tab */}
      {activeTab === 'produtos' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((prod) => (
            <div
              key={prod.id}
              className="p-5 bg-white rounded-3xl border border-creme-dark shadow-soft hover:shadow-card transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-[10px] text-grafite-muted mb-2">
                  <span className="font-semibold uppercase tracking-wider">{prod.category}</span>
                  <span className="px-2 py-0.5 rounded-full bg-creme text-grafite capitalize">
                    {prod.sector}
                  </span>
                </div>

                <h3 className="font-bold text-sm text-grafite mb-1">{prod.name}</h3>
                {prod.description && (
                  <p className="text-xs text-grafite-muted line-clamp-2">{prod.description}</p>
                )}

                {/* Paperwork dependency preview */}
                {prod.paperwork_dependencies && prod.paperwork_dependencies.length > 0 && (
                  <div className="mt-3 p-2 bg-lavanda-faint rounded-xl border border-lavanda/30 text-[10px] text-lavanda-dark">
                    <b>Papelaria vinculada:</b> {prod.paperwork_dependencies[0].element_name}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-creme-dark flex items-center justify-between">
                <div>
                  <span className="font-bold text-sm text-grafite">R$ {prod.price.toFixed(2)}</span>
                  <span className="text-[10px] text-grafite-muted block">Custo: R$ {prod.cost?.toFixed(2) || '0.00'}</span>
                </div>

                <button
                  onClick={() => {
                    setEditingProduct(prod);
                    setProductModalOpen(true);
                  }}
                  className="p-2 hover:bg-creme text-grafite-muted hover:text-rose rounded-xl"
                  title="Editar Produto"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Kits Tab */}
      {activeTab === 'kits' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {kits.map((kit) => (
            <div
              key={kit.id}
              className="p-6 bg-white rounded-3xl border border-creme-dark shadow-soft space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-creme-dark">
                <div>
                  <h3 className="font-serif text-base font-bold text-grafite">{kit.name}</h3>
                  <span className="text-xs text-rose-dark font-semibold">
                    Capacidade: {kit.item_count} doces
                  </span>
                </div>
                <span className="font-serif text-lg font-bold text-grafite">
                  R$ {kit.price.toFixed(2)}
                </span>
              </div>

              <p className="text-xs text-grafite-muted">{kit.description}</p>

              {/* Composition items */}
              {kit.kit_items && kit.kit_items.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <span className="text-[10px] font-bold text-grafite-muted uppercase block">
                    Composição Padrão:
                  </span>
                  {kit.kit_items.map((ki) => (
                    <div key={ki.id} className="flex justify-between text-xs text-grafite">
                      <span>• {ki.product?.name || 'Doce'}</span>
                      <span className="font-bold">{ki.default_quantity} un</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal Editar/Novo Produto */}
      {productModalOpen && editingProduct && (
        <div className="fixed inset-0 z-50 bg-grafite/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-dropdown border border-creme-dark animate-in fade-in">
            <h3 className="font-serif text-lg font-bold text-grafite mb-1">
              {editingProduct.id ? 'Editar Produto' : 'Novo Produto'}
            </h3>
            <p className="text-xs text-grafite-muted mb-4">Catálogo interno Doce Encanto</p>

            <form onSubmit={handleSaveProduct} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">Nome do Doce/Produto *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  placeholder="Ex: Cupcake Personalizado 3D"
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Categoria</label>
                  <input
                    type="text"
                    value={editingProduct.category || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Setor</label>
                  <select
                    value={editingProduct.sector || 'confeitaria'}
                    onChange={(e) => setEditingProduct({ ...editingProduct, sector: e.target.value as any })}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
                  >
                    <option value="confeitaria">Confeitaria</option>
                    <option value="papelaria">Papelaria</option>
                    <option value="ambos">Ambos</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Preço de Venda (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editingProduct.price || 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Custo Estimado (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingProduct.cost || 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, cost: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">Descrição</label>
                <textarea
                  rows={2}
                  value={editingProduct.description || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-3 py-2 text-xs font-semibold text-grafite-muted"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose hover:bg-rose-dark text-white text-xs font-semibold shadow-card"
                >
                  Salvar no Catálogo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
