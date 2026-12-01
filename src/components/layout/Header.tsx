import React, { useState } from 'react';
import { 
  Bell, 
  Wifi, 
  WifiOff, 
  Download, 
  Database, 
  User, 
  LogOut, 
  CheckCircle2, 
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSync } from '../../contexts/SyncContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { AppNotification } from '../../types';

interface HeaderProps {
  notifications: AppNotification[];
  onOpenNotifications: () => void;
  onOpenSupabaseConfig: () => void;
  onOpenPwaInstall: () => void;
  canInstallPwa: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  notifications,
  onOpenNotifications,
  onOpenSupabaseConfig,
  onOpenPwaInstall,
  canInstallPwa,
}) => {
  const { profile, role, logout, switchAccount, isOnline } = useAuth();
  const { realtimeConnected, triggerSync } = useSync();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const roleLabels: Record<string, { label: string; color: string }> = {
    admin: { label: 'Administrador', color: 'bg-rose text-white' },
    confeitaria: { label: 'Confeitaria', color: 'bg-lavanda text-white' },
    papelaria: { label: 'Papelaria', color: 'bg-verde text-white' },
  };

  const currentRoleBadge = role ? roleLabels[role] : { label: 'Convidado', color: 'bg-grafite-muted text-white' };

  return (
    <header className="sticky top-0 z-30 bg-creme-light/95 backdrop-blur-md border-b border-creme-dark px-4 lg:px-8 py-3 transition-all duration-200">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        {/* Left: Brand info */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-rose flex items-center justify-center text-white shadow-card">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" viewBox="0 0 100 100" fill="none">
              <path d="M30 65 C30 61, 70 61, 70 65 L68 76 C68 78, 32 78, 32 76 Z" fill="#FAF6F2" />
              <path d="M35 52 C35 48, 65 48, 65 52 L64 62 C64 63, 36 63, 36 62 Z" fill="#F0E7DD" />
              <path d="M40 40 C40 37, 60 37, 60 40 L59 49 C59 50, 41 50, 41 49 Z" fill="#FAF6F2" />
              <circle cx="50" cy="31" r="3.5" fill="#FAF6F2" />
            </svg>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="font-serif text-xl lg:text-2xl font-bold text-grafite tracking-tight">
                Doce Encanto
              </h1>
              <span className="hidden sm:inline-block text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-faint text-rose-dark border border-rose-light/40">
                Gestão & Produção
              </span>
            </div>
            <p className="text-xs text-grafite-muted italic hidden md:block">
              Organização em cada detalhe.
            </p>
          </div>
        </div>

        {/* Right: Status indicators and User controls */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          {/* Supabase status / config button */}
          <button
            onClick={onOpenSupabaseConfig}
            className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              isSupabaseConfigured
                ? 'bg-verde-faint text-verde-dark border-verde-light/50 hover:bg-verde/10'
                : 'bg-rose-faint text-rose-dark border-rose/40 animate-pulse'
            }`}
            title={isSupabaseConfigured ? 'Banco de dados Supabase Conectado' : 'Configurar Banco de Dados'}
          >
            <Database className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {isSupabaseConfigured ? 'Supabase Ativo' : 'Configurar DB'}
            </span>
          </button>

          {/* Connection & live sync status indicator */}
          <button
            type="button"
            onClick={() => triggerSync(false)}
            className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium transition-colors ${
              isOnline
                ? 'text-verde bg-verde-faint hover:bg-verde/15'
                : 'text-rose-dark bg-rose-faint animate-pulse'
            }`}
            title={
              isOnline
                ? realtimeConnected
                  ? 'Sincronizado em tempo real (clique para atualizar agora)'
                  : 'Sincronização automática ativa (clique para atualizar agora)'
                : 'Sincronização indisponível (Offline)'
            }
          >
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-verde" />
                <span className="hidden md:inline">
                  {realtimeConnected ? 'Sincronizado' : 'Online'}
                </span>
                <RefreshCw className="w-3 h-3 text-verde/80 hidden sm:inline" />
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-rose-dark" />
                <span className="hidden md:inline">Sem Conexão</span>
              </>
            )}
          </button>

          {/* PWA Install Button */}
          {canInstallPwa && (
            <button
              onClick={onOpenPwaInstall}
              className="flex items-center space-x-1.5 bg-rose text-white px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-rose-dark shadow-sm transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Instalar App</span>
            </button>
          )}

          {/* Notifications button */}
          <button
            onClick={onOpenNotifications}
            className="relative p-2 text-grafite-light hover:text-rose hover:bg-creme rounded-lg transition-colors"
            title="Notificações internas"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose text-white text-[10px] font-bold flex items-center justify-center animate-bounce">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* User profile dropdown */}
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-creme border border-transparent hover:border-creme-dark transition-all"
            >
              <div className="w-8 h-8 rounded-full bg-rose-light text-white flex items-center justify-center font-bold text-sm shadow-sm">
                {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="hidden lg:block text-left">
                <p className="text-xs font-semibold text-grafite line-clamp-1">
                  {profile?.full_name || 'Usuário'}
                </p>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${currentRoleBadge.color}`}>
                  {currentRoleBadge.label}
                </span>
              </div>
            </button>

            {/* Dropdown Menu */}
            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-dropdown border border-creme-dark py-2 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="px-4 py-2.5 border-b border-creme-dark">
                  <p className="text-xs font-bold text-grafite">{profile?.full_name}</p>
                  <p className="text-xs text-grafite-muted truncate">{profile?.email}</p>
                  <div className="mt-1 flex items-center justify-between">
                    <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${currentRoleBadge.color}`}>
                      Perfil: {currentRoleBadge.label}
                    </span>
                    <span className="text-[10px] text-verde font-semibold">Conta Ativa</span>
                  </div>
                </div>

                {/* Alternar entre contas da equipe */}
                <div className="px-3 py-2 border-b border-creme-dark bg-creme-light/40">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-grafite-muted mb-1.5">
                    Alternar Conta da Equipe:
                  </p>
                  <div className="space-y-1">
                    <button
                      onClick={() => {
                        switchAccount('admin');
                        setUserMenuOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs flex items-center justify-between transition-colors ${
                        role === 'admin' ? 'bg-rose text-white font-bold' : 'hover:bg-creme text-grafite'
                      }`}
                    >
                      <div className="flex items-center space-x-1.5">
                        <span>👑</span>
                        <span>Nathalia Leite (Confeiteira & Admin)</span>
                      </div>
                      {role === 'admin' && <span className="text-[9px]">Ativo</span>}
                    </button>

                    <button
                      onClick={() => {
                        switchAccount('papelaria');
                        setUserMenuOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs flex items-center justify-between transition-colors ${
                        role === 'papelaria' ? 'bg-verde text-white font-bold' : 'hover:bg-creme text-grafite'
                      }`}
                    >
                      <div className="flex items-center space-x-1.5">
                        <span>🌸</span>
                        <span>Lívia (Papelaria & Topos)</span>
                      </div>
                      {role === 'papelaria' && <span className="text-[9px]">Ativo</span>}
                    </button>
                  </div>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      onOpenSupabaseConfig();
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-grafite hover:bg-creme flex items-center space-x-2"
                  >
                    <Database className="w-4 h-4 text-rose" />
                    <span>Configuração do Banco</span>
                  </button>
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      onOpenPwaInstall();
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-grafite hover:bg-creme flex items-center space-x-2"
                  >
                    <Download className="w-4 h-4 text-lavanda" />
                    <span>Instalação do Aplicativo</span>
                  </button>
                </div>

                <div className="border-t border-creme-dark pt-1">
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout();
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-rose-dark hover:bg-rose-faint flex items-center space-x-2 font-medium"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sair do Sistema</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
