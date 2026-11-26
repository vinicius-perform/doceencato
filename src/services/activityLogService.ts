import { supabase } from '../lib/supabase';
import { ActivityLog } from '../types';

export interface LogPayload {
  order_id?: string;
  user_id?: string;
  user_name: string;
  action: string;
  field_affected?: string;
  old_value?: any;
  new_value?: any;
  details?: string;
}

export async function logActivity(payload: LogPayload): Promise<void> {
  try {
    await supabase.from('activity_logs').insert([
      {
        order_id: payload.order_id,
        user_id: payload.user_id,
        user_name: payload.user_name || 'Sistema',
        action: payload.action,
        field_affected: payload.field_affected,
        old_value: payload.old_value ? JSON.stringify(payload.old_value) : null,
        new_value: payload.new_value ? JSON.stringify(payload.new_value) : null,
        details: payload.details,
      },
    ]);
  } catch (err) {
    console.error('Falha ao registrar log de atividade:', err);
  }
}

export async function getOrderActivityLogs(orderId: string): Promise<ActivityLog[]> {
  try {
    const { data, error } = await supabase
      .from('activity_logs')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar histórico:', error);
      return [];
    }

    return (data as ActivityLog[]) || [];
  } catch (err) {
    console.error('Erro ao buscar histórico do pedido:', err);
    return [];
  }
}
