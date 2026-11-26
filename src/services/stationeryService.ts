import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { PaperworkDemand, PaperworkStatus } from '../types';
import { logActivity } from './activityLogService';
import { orderService } from './orderService';

export const stationeryService = {
  // Fetch all paperwork demands with associated order info
  async getDemands(filters?: {
    status?: string;
    startDate?: string;
    endDate?: string;
    orderId?: string;
    assignedTo?: string;
  }): Promise<{ data: PaperworkDemand[]; error?: string }> {
    if (!isSupabaseConfigured) {
      const ordersRes = await orderService.getOrders();
      let allDemands: PaperworkDemand[] = [];

      ordersRes.data.forEach((ord) => {
        if (ord.paperwork_demands && ord.paperwork_demands.length > 0) {
          ord.paperwork_demands.forEach((d) => {
            const linkedCake = ord.cakes?.find((c) => c.id === d.cake_id) || ord.cakes?.[0];
            const cakePhoto =
              d.cake_info?.model_photo ||
              d.art_urls?.[0] ||
              linkedCake?.reference_images?.[0] ||
              ord.reference_images?.[0] ||
              'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80';

            const cakeInfo = d.cake_info || (linkedCake
              ? {
                  cake_type: linkedCake.cake_type || 'Bolo Artístico',
                  weight_kg: linkedCake.weight_kg,
                  tier_count: linkedCake.tier_count,
                  shape: linkedCake.shape,
                  frosting: linkedCake.frosting,
                  name_and_age: linkedCake.name_and_age || ord.birthday_person,
                  model_photo: cakePhoto,
                  instructions: d.notes || linkedCake.paperwork_instructions || linkedCake.topper_notes || 'Produzir topo conforme modelo do bolo',
                }
              : undefined);

            const assigned = d.assigned_to || linkedCake?.paperwork_responsible || 'Lívia';

            const defaultTasks = [
              { id: `t1-${d.id}`, title: `Tema "${ord.theme}" já feito / vetorizado`, done: d.status !== 'aguardando_arte' },
              { id: `t2-${d.id}`, title: `Impressão no papel (${d.paper_type || 'Color Plus 180g'})`, done: ['corte', 'montagem', 'conferencia', 'kit_separado', 'pronto_envio', 'enviado', 'recebido_confeitaria'].includes(d.status) },
              { id: `t3-${d.id}`, title: 'Corte e vinco das camadas 3D na plotter / tesoura', done: ['montagem', 'conferencia', 'kit_separado', 'pronto_envio', 'enviado', 'recebido_confeitaria'].includes(d.status) },
              { id: `t4-${d.id}`, title: 'Montagem 3D, apliques e canudos de fixação', done: ['conferencia', 'kit_separado', 'pronto_envio', 'enviado', 'recebido_confeitaria'].includes(d.status) },
              { id: `t5-${d.id}`, title: `Conferência do nome e idade (${ord.birthday_person} ${ord.age ? ord.age + ' anos' : ''})`, done: ['kit_separado', 'pronto_envio', 'enviado', 'recebido_confeitaria'].includes(d.status) },
              { id: `t6-${d.id}`, title: `Task de Concluído: Entregue à bancada (${d.delivery_to_kitchen_time || '12:00'})`, done: ['pronto_envio', 'enviado', 'recebido_confeitaria'].includes(d.status) },
            ];

            allDemands.push({
              ...d,
              assigned_to: assigned,
              art_urls: d.art_urls?.length ? d.art_urls : (cakePhoto ? [cakePhoto] : []),
              cake_info: cakeInfo,
              checklist: d.checklist && d.checklist.length > 0 ? d.checklist : defaultTasks,
              order: d.order || {
                order_number: ord.order_number,
                customer_name: ord.customer_name,
                birthday_person: ord.birthday_person,
                age: ord.age,
                theme: ord.theme,
                event_date: ord.event_date,
                reference_images: cakePhoto ? [cakePhoto] : ord.reference_images,
              },
            });
          });
        }
      });

      if (filters?.status && filters.status !== 'todos') {
        allDemands = allDemands.filter((d) => d.status === filters.status);
      }

      if (filters?.orderId) {
        allDemands = allDemands.filter((d) => d.order_id === filters.orderId);
      }

      if (filters?.assignedTo && filters.assignedTo !== 'todos') {
        allDemands = allDemands.filter(
          (d) => (d.assigned_to || 'Lívia').toLowerCase().includes(filters.assignedTo!.toLowerCase())
        );
      }

      return { data: allDemands };
    }

    try {
      let query = supabase
        .from('paperwork_demands')
        .select(`
          *,
          order:orders (
            order_number,
            customer_name,
            birthday_person,
            age,
            theme,
            event_date,
            reference_images
          )
        `)
        .order('internal_deadline', { ascending: true })
        .order('created_at', { ascending: false });

      if (filters?.status && filters.status !== 'todos') {
        query = query.eq('status', filters.status);
      }

      if (filters?.orderId) {
        query = query.eq('order_id', filters.orderId);
      }

      if (filters?.assignedTo && filters.assignedTo !== 'todos') {
        query = query.eq('assigned_to', filters.assignedTo);
      }

      const { data, error } = await query;
      if (error) {
        return { data: [], error: error.message };
      }

      return { data: (data as PaperworkDemand[]) || [] };
    } catch (err: any) {
      return { data: [], error: err.message };
    }
  },

  // Update demand status (Kanban drag-and-drop or mobile select)
  async updateStatus(
    demandId: string,
    newStatus: PaperworkStatus,
    userProfile?: { id: string; name: string }
  ): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      await orderService.updatePaperworkDemandStatus(demandId, newStatus);
      return { success: true };
    }

    try {
      const updateData: any = {
        status: newStatus,
        updated_at: new Date().toISOString(),
      };

      if (newStatus === 'enviado') {
        updateData.dispatched_at = new Date().toISOString();
        if (userProfile) updateData.dispatched_by = userProfile.id;
      }

      if (newStatus === 'recebido_confeitaria') {
        updateData.received_at = new Date().toISOString();
        if (userProfile) updateData.received_by = userProfile.id;
      }

      const { data, error } = await supabase
        .from('paperwork_demands')
        .update(updateData)
        .eq('id', demandId)
        .select('*, order:orders(order_number)')
        .single();

      if (error) return { success: false, error: error.message };

      if (userProfile && data) {
        await logActivity({
          order_id: data.order_id,
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'PAPELARIA_STATUS',
          details: `Demanda "${data.title}" alterada para "${newStatus}"`,
        });
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Update produced and separated quantities
  async updateQuantities(
    demandId: string,
    producedQuantity: number,
    separatedQuantity: number,
    userProfile?: { id: string; name: string }
  ): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      const orders = (await orderService.getOrders()).data;
      for (const ord of orders) {
        const d = ord.paperwork_demands?.find((dem) => dem.id === demandId);
        if (d) {
          d.produced_quantity = producedQuantity;
          d.separated_quantity = separatedQuantity;
          break;
        }
      }
      localStorage.setItem('doce_encanto_dev_orders', JSON.stringify(orders));
      return { success: true };
    }

    try {
      const { data, error } = await supabase
        .from('paperwork_demands')
        .update({
          produced_quantity: producedQuantity,
          separated_quantity: separatedQuantity,
          updated_at: new Date().toISOString(),
        })
        .eq('id', demandId)
        .select('*, order:orders(order_number)')
        .single();

      if (error) return { success: false, error: error.message };

      if (userProfile && data) {
        await logActivity({
          order_id: data.order_id,
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'PAPELARIA_QUANTIDADES',
          details: `Produção parcial: ${producedQuantity}/${data.quantity} produzidos, ${separatedQuantity} separados`,
        });
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Create manual paperwork demand
  async createManualDemand(
    demand: Partial<PaperworkDemand>,
    userProfile?: { id: string; name: string }
  ): Promise<{ data: PaperworkDemand | null; error?: string }> {
    if (!isSupabaseConfigured) {
      const orders = (await orderService.getOrders()).data;
      const targetOrder = orders[0];
      if (targetOrder) {
        const newDemand: PaperworkDemand = {
          id: `dem-manual-${Date.now()}`,
          order_id: targetOrder.id,
          title: demand.title || 'Demanda Avulsa',
          element_type: demand.element_type || 'manual',
          quantity: demand.quantity || 1,
          produced_quantity: 0,
          separated_quantity: 0,
          paper_type: demand.paper_type || 'Offset 180g',
          status: 'aguardando_arte',
          priority: demand.priority || 'normal',
          notes: demand.notes || '',
          assigned_to: demand.assigned_to || 'Lívia',
          delivery_to_kitchen_time: demand.delivery_to_kitchen_time || '12:00',
        };
        targetOrder.paperwork_demands = [...(targetOrder.paperwork_demands || []), newDemand];
        localStorage.setItem('doce_encanto_dev_orders', JSON.stringify(orders));
        return { data: newDemand };
      }
    }

    try {
      const { data, error } = await supabase
        .from('paperwork_demands')
        .insert({
          ...demand,
          produced_quantity: 0,
          separated_quantity: 0,
          status: 'aguardando_arte',
        })
        .select()
        .single();

      if (error) return { data: null, error: error.message };

      if (userProfile && data) {
        await logActivity({
          order_id: data.order_id,
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'PAPELARIA_DEMANDA_MANUAL',
          details: `Nova demanda avulsa criada: "${data.title}"`,
        });
      }

      return { data: data as PaperworkDemand };
    } catch (err: any) {
      return { data: null, error: err.message };
    }
  },

  // Update paperwork demand tasks checklist
  async updateChecklist(
    demandId: string,
    checklist: any[],
    userProfile?: { id: string; name: string }
  ): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      await orderService.updatePaperworkChecklist(demandId, checklist);
      return { success: true };
    }

    try {
      const { data, error } = await supabase
        .from('paperwork_demands')
        .update({
          checklist,
          updated_at: new Date().toISOString(),
        })
        .eq('id', demandId)
        .select('*, order:orders(order_number)')
        .single();

      if (error) return { success: false, error: error.message };

      if (userProfile && data) {
        await logActivity({
          order_id: data.order_id,
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'PAPELARIA_CHECKLIST',
          details: `Checklist atualizado para a demanda "${data.title}"`,
        });
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },
};
