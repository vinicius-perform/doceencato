import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SyncProvider, useSync } from './contexts/SyncContext';
import { Header } from './components/layout/Header';
import { Sidebar, TabKey } from './components/layout/Sidebar';
import { BottomBar } from './components/layout/BottomBar';
import { DashboardView } from './components/dashboard/DashboardView';
import { WeeklyCalendarView } from './components/calendar/WeeklyCalendarView';
import { StationeryKanbanView } from './components/stationery/StationeryKanbanView';
import { OrdersView } from './components/orders/OrdersView';
import { KitSeparationView } from './components/kits/KitSeparationView';
import { WeeklyProductionSummaryView } from './components/production/WeeklyProductionSummaryView';
import { DeliveriesView } from './components/logistics/DeliveriesView';
import { CatalogView } from './components/catalog/CatalogView';
import { FinanceView } from './components/finance/FinanceView';
import { MaterialExpensesView } from './components/materials/MaterialExpensesView';
import { CommunicationView } from './components/communication/CommunicationView';
import { TrashArchiveView } from './components/trash/TrashArchiveView';
import { SettingsView } from './components/settings/SettingsView';
import { OrderFormModal } from './components/orders/OrderFormModal';
import { OrderDetailsModal } from './components/orders/OrderDetailsModal';
import { SupabaseConfigModal } from './components/modals/SupabaseConfigModal';
import { PwaInstallModal } from './components/modals/PwaInstallModal';
import { NotificationsDrawer } from './components/modals/NotificationsDrawer';
import { LoginView } from './components/auth/LoginView';
import { Order, AppNotification } from './types';
import { communicationService } from './services/communicationService';
import { isSupabaseConfigured } from './lib/supabase';

const MainAppContent: React.FC = () => {
  const { user, profile, loading } = useAuth();
  const { syncTick, triggerSync } = useSync();

  // Navigation tab state
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');

  // Modals state
  const [orderFormOpen, setOrderFormOpen] = useState(false);
  const [orderToEdit, setOrderToEdit] = useState<Order | null>(null);
  const [orderDetailsOpen, setOrderDetailsOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [supabaseConfigOpen, setSupabaseConfigOpen] = useState(false);
  const [pwaInstallOpen, setPwaInstallOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Notifications list
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // PWA install prompt handler
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [canInstallPwa, setCanInstallPwa] = useState(false);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setCanInstallPwa(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Register service worker and check for updates automatically
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          reg.update().catch(() => {});
        })
        .catch((err) => {
          console.warn('Falha ao registrar Service Worker:', err);
        });
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  // Fetch notifications
  const loadNotifications = async () => {
    const data = await communicationService.getNotifications(profile?.role);
    setNotifications(data);
  };

  useEffect(() => {
    loadNotifications();
  }, [profile, syncTick]);

  // Garante que a aba Agenda Papelaria seja acessível apenas para o perfil papelaria
  useEffect(() => {
    if (profile && profile.role !== 'papelaria' && activeTab === 'papelaria') {
      setActiveTab('dashboard');
    }
  }, [profile, activeTab]);

  const handleInstallPwa = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choice: any) => {
        if (choice.outcome === 'accepted') {
          setCanInstallPwa(false);
        }
        setDeferredPrompt(null);
      });
    } else {
      setPwaInstallOpen(true);
    }
  };

  // Open single order modal
  const handleOpenOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    setOrderDetailsOpen(true);
  };

  // Edit order
  const handleEditOrder = (order: Order) => {
    setOrderDetailsOpen(false);
    setOrderToEdit(order);
    setOrderFormOpen(true);
  };

  // New order
  const handleNewOrder = () => {
    setOrderToEdit(null);
    setOrderFormOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-creme flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-rose text-white flex items-center justify-center font-bold animate-pulse shadow-card mb-3">
          <span className="font-serif text-lg">DE</span>
        </div>
        <p className="font-serif text-lg font-bold text-grafite">Doce Encanto</p>
        <p className="text-xs text-grafite-muted mt-0.5">Carregando aplicação...</p>
      </div>
    );
  }

  // If user is not logged in, show login screen
  if (!user) {
    return (
      <>
        <LoginView onOpenSupabaseConfig={() => setSupabaseConfigOpen(true)} />
        <SupabaseConfigModal
          isOpen={supabaseConfigOpen}
          onClose={() => setSupabaseConfigOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-creme text-grafite flex flex-col">
      {/* Top Header */}
      <Header
        notifications={notifications}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onOpenSupabaseConfig={() => setSupabaseConfigOpen(true)}
        onOpenPwaInstall={() => setPwaInstallOpen(true)}
        canInstallPwa={canInstallPwa}
      />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Desktop Sidebar Navigation */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onNewOrder={handleNewOrder}
        />

        {/* Main Content Area */}
        <main className="flex-1 p-4 lg:p-8 pb-24 lg:pb-8 max-w-full overflow-x-hidden">
          {activeTab === 'dashboard' && (
            <DashboardView
              onOpenOrder={handleOpenOrder}
              onNavigateTab={setActiveTab}
              currentUser={profile}
            />
          )}

          {activeTab === 'agenda' && (
            <WeeklyCalendarView
              onOpenOrder={handleOpenOrder}
              currentUser={profile}
            />
          )}

          {activeTab === 'papelaria' && profile?.role === 'papelaria' && (
            <StationeryKanbanView
              onOpenOrder={handleOpenOrder}
              currentUser={profile}
            />
          )}

          {activeTab === 'pedidos' && (
            <OrdersView
              onOpenOrder={handleOpenOrder}
              onEditOrder={handleEditOrder}
              onNewOrder={handleNewOrder}
              currentUser={profile}
            />
          )}

          {activeTab === 'separacao' && (
            <KitSeparationView
              onOpenOrder={handleOpenOrder}
              currentUser={profile}
            />
          )}

          {activeTab === 'producao_semanal' && (
            <WeeklyProductionSummaryView />
          )}

          {activeTab === 'entregas' && (
            <DeliveriesView
              onOpenOrder={handleOpenOrder}
            />
          )}

          {activeTab === 'catalogo' && (
            <CatalogView />
          )}

          {activeTab === 'financeiro' && (
            <FinanceView />
          )}

          {activeTab === 'materiais_gastos' && (
            <MaterialExpensesView
              currentUser={profile}
            />
          )}

          {activeTab === 'comunicacao' && (
            <CommunicationView
              currentUser={profile}
            />
          )}

          {activeTab === 'lixeira' && (
            <TrashArchiveView
              onOpenOrder={handleOpenOrder}
              currentUser={profile}
            />
          )}

          {activeTab === 'configuracoes' && (
            <SettingsView
              onOpenSupabaseConfig={() => setSupabaseConfigOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Bar */}
      <BottomBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewOrder={handleNewOrder}
      />

      {/* Modals */}
      <OrderFormModal
        isOpen={orderFormOpen}
        onClose={() => setOrderFormOpen(false)}
        orderToEdit={orderToEdit}
        onOrderSaved={(savedOrderId?: string) => {
          triggerSync();
          // Immediately open order details / comanda view for the created/edited order
          if (savedOrderId) {
            handleOpenOrder(savedOrderId);
          }
        }}
        currentUser={profile}
      />

      <OrderDetailsModal
        isOpen={orderDetailsOpen}
        onClose={() => {
          setOrderDetailsOpen(false);
          setSelectedOrderId(null);
        }}
        orderId={selectedOrderId}
        onEdit={handleEditOrder}
        onOrderUpdated={() => triggerSync()}
        currentUser={profile}
      />

      <SupabaseConfigModal
        isOpen={supabaseConfigOpen}
        onClose={() => setSupabaseConfigOpen(false)}
      />

      <PwaInstallModal
        isOpen={pwaInstallOpen}
        onClose={() => setPwaInstallOpen(false)}
        onInstall={handleInstallPwa}
        canInstallDirectly={canInstallPwa}
      />

      <NotificationsDrawer
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={notifications}
        onNotificationClick={(orderId) => {
          if (orderId) handleOpenOrder(orderId);
        }}
        onRefresh={loadNotifications}
      />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <SyncProvider>
        <MainAppContent />
      </SyncProvider>
    </AuthProvider>
  );
}
