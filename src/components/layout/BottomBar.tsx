import React, { useState } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Palette,
  ShoppingBag,
  Menu,
  PlusCircle,
  X,
  PackageCheck,
  Calculator,
  Truck,
  BookOpen,
  DollarSign,
  MessageSquare,
  Settings,
  Archive,
  TrendingDown,
} from 'lucide-react';
import { TabKey } from './Sidebar';
import { useAuth } from '../../contexts/AuthContext';

interface BottomBarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onNewOrder: () => void;
}

export const BottomBar: React.FC<BottomBarProps> = ({ activeTab, onSelectTab, onNewOrder }) => {
  const { role } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const primaryItems: { id: TabKey; label: string; icon: React.ElementType; allowedRoles?: string[] }[] = [
    { id: 'dashboard' as TabKey, label: 'Início', icon: LayoutDashboard },
    { id: 'agenda' as TabKey, label: 'Agenda', icon: CalendarDays },
    { id: 'papelaria' as TabKey, label: 'Papelaria', icon: Palette, allowedRoles: ['papelaria'] },
    { id: 'pedidos' as TabKey, label: 'Pedidos', icon: ShoppingBag },
  ];

  const moreItems: { id: TabKey; label: string; icon: React.ElementType; allowedRoles?: string[] }[] = [
    { id: 'materiais_gastos', label: 'Materiais Gastos', icon: TrendingDown },
    { id: 'separacao', label: 'Separação de Kits', icon: PackageCheck },
    { id: 'producao_semanal', label: 'Produção Semanal', icon: Calculator },
    { id: 'entregas', label: 'Entregas & Saídas', icon: Truck },
    { id: 'catalogo', label: 'Catálogo & Kits', icon: BookOpen },
    { id: 'financeiro', label: 'Financeiro', icon: DollarSign, allowedRoles: ['admin', 'confeitaria'] },
    { id: 'comunicacao', label: 'Mural & Tarefas', icon: MessageSquare },
    { id: 'lixeira', label: 'Lixeira / Arquivo', icon: Archive, allowedRoles: ['admin'] },
    { id: 'configuracoes', label: 'Configurações', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Bottom Bar Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-creme-dark px-2 py-1.5 shadow-dropdown select-none">
        <div className="flex items-center justify-around">
          {primaryItems.map((item) => {
            if (item.allowedRoles && (!role || !item.allowedRoles.includes(role))) {
              return null;
            }
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all ${
                  isActive ? 'text-rose font-bold' : 'text-grafite-muted hover:text-grafite'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-rose stroke-[2.5]' : 'text-grafite-muted'}`} />
                <span className="text-[10px] mt-0.5">{item.label}</span>
              </button>
            );
          })}

          {/* Quick Floating Action Button for New Order */}
          <button
            onClick={onNewOrder}
            className="flex flex-col items-center justify-center p-2 rounded-full bg-rose text-white shadow-card -mt-4 active:scale-95 transition-transform"
            title="Nova Encomenda"
          >
            <PlusCircle className="w-6 h-6" />
          </button>

          {/* More menu drawer trigger */}
          <button
            onClick={() => setDrawerOpen(true)}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all ${
              drawerOpen ? 'text-rose font-bold' : 'text-grafite-muted hover:text-grafite'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span className="text-[10px] mt-0.5">Mais</span>
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-grafite/50 backdrop-blur-sm flex flex-col justify-end">
          <div className="bg-white rounded-t-3xl p-6 shadow-dropdown max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-creme-dark">
              <div>
                <h3 className="font-serif text-lg font-bold text-grafite">Menu Completo</h3>
                <p className="text-xs text-grafite-muted">Doce Encanto — Gestão & Produção</p>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-full bg-creme text-grafite hover:bg-creme-dark"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 py-4">
              {moreItems.map((item) => {
                if (item.allowedRoles && (!role || !item.allowedRoles.includes(role))) {
                  return null;
                }
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelectTab(item.id);
                      setDrawerOpen(false);
                    }}
                    className={`flex items-center space-x-3 p-3 rounded-2xl border text-left transition-all ${
                      isActive
                        ? 'bg-rose text-white border-rose font-bold shadow-soft'
                        : 'bg-creme-light hover:bg-creme text-grafite border-creme-dark'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-rose'}`} />
                    <span className="text-xs">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2">
              <button
                onClick={() => {
                  onNewOrder();
                  setDrawerOpen(false);
                }}
                className="w-full flex items-center justify-center space-x-2 bg-rose hover:bg-rose-dark text-white font-medium py-3 rounded-xl shadow-card"
              >
                <PlusCircle className="w-5 h-5" />
                <span>Nova Encomenda</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
