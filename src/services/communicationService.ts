import { supabase } from '../lib/supabase';
import { OrderMessage, ProductionTask, AppNotification } from '../types';

export const communicationService = {
  // Get messages for an order
  async getOrderMessages(orderId: string): Promise<OrderMessage[]> {
    try {
      const { data, error } = await supabase
        .from('order_messages')
        .select('*')
        .eq('order_id', orderId)
        .order('created_at', { ascending: true });

      if (error) return [];
      return (data as OrderMessage[]) || [];
    } catch {
      return [];
    }
  },

  // Send message to order wall
  async sendMessage(message: {
    order_id: string;
    sender_id?: string;
    sender_name: string;
    sender_role: any;
    content: string;
    attachments?: string[];
  }): Promise<{ data: OrderMessage | null; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('order_messages')
        .insert(message)
        .select()
        .single();

      if (error) return { data: null, error: error.message };
      return { data };
    } catch (err: any) {
      return { data: null, error: err.message };
    }
  },

  // Get standalone tasks
  async getTasks(): Promise<ProductionTask[]> {
    try {
      const { data, error } = await supabase
        .from('production_tasks')
        .select('*')
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) return [];
      return (data as ProductionTask[]) || [];
    } catch {
      return [];
    }
  },

  // Create or update task
  async saveTask(task: Partial<ProductionTask>): Promise<{ data: ProductionTask | null; error?: string }> {
    try {
      if (task.id) {
        const { data, error } = await supabase
          .from('production_tasks')
          .update(task)
          .eq('id', task.id)
          .select()
          .single();

        if (error) return { data: null, error: error.message };
        return { data };
      } else {
        const { data, error } = await supabase
          .from('production_tasks')
          .insert(task)
          .select()
          .single();

        if (error) return { data: null, error: error.message };
        return { data };
      }
    } catch (err: any) {
      return { data: null, error: err.message };
    }
  },

  // Get notifications
  async getNotifications(role?: string): Promise<AppNotification[]> {
    try {
      let query = supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);

      const { data, error } = await query;
      if (error) return [];
      return (data as AppNotification[]) || [];
    } catch {
      return [];
    }
  },

  // Mark notification as read
  async markNotificationAsRead(id: string): Promise<void> {
    try {
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    } catch (err) {
      console.error(err);
    }
  },

  // Create notification
  async createNotification(notification: {
    user_id?: string;
    target_role?: any;
    order_id?: string;
    title: string;
    message: string;
    type?: 'info' | 'warning' | 'success' | 'alert';
  }): Promise<void> {
    try {
      await supabase.from('notifications').insert(notification);
    } catch (err) {
      console.error('Erro ao emitir notificação:', err);
    }
  },
};
