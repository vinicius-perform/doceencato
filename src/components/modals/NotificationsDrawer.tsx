import React from 'react';
import { X, Bell, Check, Clock, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';
import { AppNotification } from '../../types';
import { communicationService } from '../../services/communicationService';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onNotificationClick: (orderId?: string) => void;
  onRefresh: () => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  onClose,
  notifications,
  onNotificationClick,
  onRefresh,
}) => {
  if (!isOpen) return null;

  const handleMarkAsRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await communicationService.markNotificationAsRead(id);
    onRefresh();
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'warning':
      case 'alert':
        return <AlertTriangle className="w-4 h-4 text-rose-dark" />;
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-verde" />;
      default:
        return <Info className="w-4 h-4 text-lavanda" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-grafite/50 backdrop-blur-sm flex justify-end">
      <div className="bg-white w-full max-w-md h-full shadow-dropdown flex flex-col animate-in slide-in-from-right duration-200">
        <div className="p-4 border-b border-creme-dark flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Bell className="w-5 h-5 text-rose" />
            <h2 className="font-serif text-lg font-bold text-grafite">Central de Notificações</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-creme text-grafite-muted">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {notifications.length === 0 ? (
            <div className="text-center py-12 text-grafite-muted">
              <Bell className="w-10 h-10 mx-auto text-creme-dark mb-2" />
              <p className="text-xs">Nenhuma notificação recente.</p>
            </div>
          ) : (
            notifications.map((notif) => (
              <div
                key={notif.id}
                onClick={() => {
                  if (notif.order_id) {
                    onNotificationClick(notif.order_id);
                    onClose();
                  }
                }}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                  notif.is_read
                    ? 'bg-white border-creme-dark opacity-75'
                    : 'bg-rose-faint/40 border-rose-light/50 shadow-soft'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-2.5">
                    <div className="mt-0.5">{getIcon(notif.type)}</div>
                    <div>
                      <h4 className="text-xs font-bold text-grafite">{notif.title}</h4>
                      <p className="text-xs text-grafite-light mt-0.5">{notif.message}</p>
                      <span className="text-[10px] text-grafite-muted flex items-center space-x-1 mt-1.5">
                        <Clock className="w-3 h-3" />
                        <span>
                          {notif.created_at ? new Date(notif.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : 'Agora'}
                        </span>
                      </span>
                    </div>
                  </div>
                  {!notif.is_read && (
                    <button
                      onClick={(e) => handleMarkAsRead(notif.id, e)}
                      title="Marcar como lida"
                      className="p-1.5 rounded-lg text-grafite-muted hover:text-verde hover:bg-verde-faint"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
