import React from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Palette,
  ShoppingBag,
  PackageCheck,
  Calculator,
  Truck,
  BookOpen,
  DollarSign,
  MessageSquare,
  Settings,
  PlusCircle,
  Archive,
  TrendingDown,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export type TabKey =
  | 'dashboard'
  | 'agenda'
  | 'papelaria'
  | 'pedidos'
  | 'novo_pedido'
  | 'separacao'
  | 'producao_semanal'
  | 'entregas'
  | 'catalogo'
  | 'financeiro'
  | 'materiais_gastos'
  | 'comunicacao'
  | 'lixeira'
  | 'configuracoes';

interface SidebarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onNewOrder: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onSelectTab, onNewOrder }) => {
  const { role, hasRole } = useAuth();

  const menuItems: { id: TabKey; label: string; icon: React.ElementType; allowedRoles?: string[]; badge?: string }[] = [
    { id: 'dashboard', label: 'Painel Geral', icon: LayoutDashboard },
    { id: 'agenda', label: 'Agenda Semanal', icon: CalendarDays, badge: 'Prioritário' },
    { id: 'papelaria', label: 'Agenda Papelaria', icon: Palette, allowedRoles: ['papelaria'], badge: 'Produção' },
    { id: 'pedidos', label: 'Encomendas', icon: ShoppingBag },
    { id: 'separacao', label: 'Separação de Kits', icon: PackageCheck },
    { id: 'producao_semanal', label: 'Produção Semanal', icon: Calculator },
    { id: 'entregas', label: 'Entregas & Saídas', icon: Truck },
    { id: 'catalogo', label: 'Catálogo & Kits', icon: BookOpen },
    { id: 'financeiro', label: 'Financeiro', icon: DollarSign, allowedRoles: ['admin', 'confeitaria'] },
    { id: 'materiais_gastos', label: 'Materiais Gastos', icon: TrendingDown, badge: 'Insumos' },
    { id: 'comunicacao', label: 'Mural & Tarefas', icon: MessageSquare },
    { id: 'lixeira', label: 'Lixeira / Arquivo', icon: Archive, allowedRoles: ['admin'] },
    { id: 'configuracoes', label: 'Configurações', icon: Settings },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-creme-light border-r border-creme-dark min-h-[calc(100vh-61px)] p-4 select-none">
      {/* Quick Action: New Order */}
      <div className="mb-6">
        <button
          onClick={onNewOrder}
          className="w-full flex items-center justify-center space-x-2 bg-rose hover:bg-rose-dark text-white font-medium py-2.5 px-4 rounded-xl shadow-card hover:shadow-dropdown transition-all active:scale-[0.98]"
        >
          <PlusCircle className="w-5 h-5" />
          <span>Nova Encomenda</span>
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1">
        {menuItems.map((item) => {
          // Check role restrictions
          if (item.allowedRoles && (!role || !item.allowedRoles.includes(role))) {
            return null;
          }

          const isActive = activeTab === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-rose text-white shadow-soft font-semibold'
                  : 'text-grafite hover:bg-creme hover:text-rose-dark'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-grafite-muted'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    isActive ? 'bg-white/20 text-white' : 'bg-rose-faint text-rose-dark'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Branding Info */}
      <div className="pt-4 border-t border-creme-dark text-center">
        <p className="text-[11px] text-grafite-muted font-medium">Doce Encanto • v1.0</p>
        <p className="text-[10px] text-grafite-muted">Organização em cada detalhe.</p>
      </div>
    </aside>
  );
};
