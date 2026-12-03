import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { PaperworkDemand, PaperworkStatus, PaperworkChecklistItem } from '../types';
import { logActivity } from './activityLogService';
import { orderService } from './orderService';

const DEV_STANDALONE_DEMANDS_KEY = 'doce_encanto_dev_standalone_demands';

function getDevStandaloneDemands(): PaperworkDemand[] {
  try {
    const raw = localStorage.getItem(DEV_STANDALONE_DEMANDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function saveDevStandaloneDemands(demands: PaperworkDemand[]): void {
  try {
    localStorage.setItem(DEV_STANDALONE_DEMANDS_KEY, JSON.stringify(demands));
  } catch (err) {
    console.error('Erro ao salvar demandas avulsas no localStorage:', err);
  }
}

export const stationeryService = {
  // Fetch all paperwork demands (linked to orders and standalone)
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

      // 1. Demands from orders
      ordersRes.data.forEach((ord) => {
        if (ord.paperwork_demands && ord.paperwork_demands.length > 0) {
          ord.paperwork_demands.forEach((d) => {
            const linkedCake = ord.cakes?.find((c) => c.id === d.cake_id) || ord.cakes?.[0];
            const cakePhoto =
              d.cake_info?.model_photo ||
              d.art_urls?.[0] ||
              linkedCake?.reference_images?.[0] ||
              ord.reference_images?.[0] ||
              '';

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

            const defaultTasks: PaperworkChecklistItem[] = [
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

      // 2. Standalone demands
      const standalone = getDevStandaloneDemands();
      standalone.forEach((d) => {
        allDemands.push({
          ...d,
          checklist: d.checklist && d.checklist.length > 0 ? d.checklist : [
            { id: `t1-${d.id}`, title: `Arte da papelaria: ${d.title}`, done: false },
            { id: `t2-${d.id}`, title: `Impressão e corte (${d.paper_type || 'Offset 180g'})`, done: false },
            { id: `t3-${d.id}`, title: 'Montagem e acabamento', done: false },
            { id: `t4-${d.id}`, title: 'Embalagem e entrega', done: false },
          ],
          order: d.order || {
            order_number: 'AVULSO',
            customer_name: d.standalone_client || 'Demanda Direta da Papelaria',
            birthday_person: d.standalone_client || 'Direto Papelaria',
            age: undefined,
            theme: d.standalone_theme || d.title,
            event_date: (d as any).delivery_date || new Date().toISOString().split('T')[0],
            reference_images: d.art_urls || [],
          },
        });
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

      // Sort chronologically by date/time
      allDemands.sort((a, b) => {
        const dateA = a.order?.event_date || (a as any).delivery_date || '9999-12-31';
        const dateB = b.order?.event_date || (b as any).delivery_date || '9999-12-31';
        if (dateA !== dateB) return dateA.localeCompare(dateB);
        const timeA = a.delivery_to_kitchen_time || '12:00';
        const timeB = b.delivery_to_kitchen_time || '12:00';
        return timeA.localeCompare(timeB);
      });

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
            reference_images,
            status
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

      let { data, error } = await query;
      if (error) {
        // Fallback sem join em orders caso haja restrição na tabela orders
        let fallbackQuery = supabase
          .from('paperwork_demands')
          .select('*')
          .order('internal_deadline', { ascending: true })
          .order('created_at', { ascending: false });

        if (filters?.status && filters.status !== 'todos') {
          fallbackQuery = fallbackQuery.eq('status', filters.status);
        }
        if (filters?.orderId) {
          fallbackQuery = fallbackQuery.eq('order_id', filters.orderId);
        }
        if (filters?.assignedTo && filters.assignedTo !== 'todos') {
          fallbackQuery = fallbackQuery.eq('assigned_to', filters.assignedTo);
        }

        const fallbackRes = await fallbackQuery;
        if (fallbackRes.error) {
          return { data: [], error: fallbackRes.error.message };
        }
        data = fallbackRes.data;
      }

      // Normalize demands so standalone ones have fallback order data for UI rendering
      const normalizedDemands = ((data as PaperworkDemand[]) || []).map((d) => {
        if (!d.order) {
          d.order = {
            order_number: 'AVULSO',
            customer_name: d.standalone_client || 'Demanda Direta da Papelaria',
            birthday_person: d.standalone_client || 'Cliente Papelaria',
            age: undefined,
            theme: d.standalone_theme || d.title,
            event_date: (d as any).event_date || (d as any).delivery_date || (d.internal_deadline ? d.internal_deadline.split('T')[0] : new Date().toISOString().split('T')[0]),
            reference_images: d.art_urls || [],
          };
        }
        return d;
      });

      return { data: normalizedDemands };
    } catch (err: any) {
      return { data: [], error: err.message };
    }
  },

  // Update demand status
  async updateStatus(
    demandId: string,
    newStatus: PaperworkStatus,
    userProfile?: { id: string; name: string }
  ): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      // 1. Check in orders
      await orderService.updatePaperworkDemandStatus(demandId, newStatus);
      // 2. Check in standalone demands
      const standalone = getDevStandaloneDemands();
      const stDemand = standalone.find((d) => d.id === demandId);
      if (stDemand) {
        stDemand.status = newStatus;
        stDemand.updated_at = new Date().toISOString();
        saveDevStandaloneDemands(standalone);
      }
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
          order_id: data.order_id || undefined,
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
      let foundInOrders = false;
      for (const ord of orders) {
        const d = ord.paperwork_demands?.find((dem) => dem.id === demandId);
        if (d) {
          d.produced_quantity = producedQuantity;
          d.separated_quantity = separatedQuantity;
          foundInOrders = true;
          break;
        }
      }
      if (foundInOrders) {
        localStorage.setItem('doce_encanto_dev_orders', JSON.stringify(orders));
      } else {
        const standalone = getDevStandaloneDemands();
        const d = standalone.find((dem) => dem.id === demandId);
        if (d) {
          d.produced_quantity = producedQuantity;
          d.separated_quantity = separatedQuantity;
          saveDevStandaloneDemands(standalone);
        }
      }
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
          order_id: data.order_id || undefined,
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'PAPELARIA_QUANTIDADES',
          details: `Produção: ${producedQuantity}/${data.quantity} produzidos, ${separatedQuantity} separados`,
        });
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Create manual paperwork demand (standalone or linked to order)
  async createManualDemand(
    demand: Partial<PaperworkDemand>,
    userProfile?: { id: string; name: string }
  ): Promise<{ data: PaperworkDemand | null; error?: string }> {
    const demandId = `dem-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    const newDemand: PaperworkDemand = {
      id: demandId,
      order_id: demand.order_id || undefined,
      title: demand.title || 'Demanda de Papelaria',
      element_type: demand.element_type || 'manual',
      quantity: demand.quantity || 1,
      produced_quantity: 0,
      separated_quantity: 0,
      paper_type: demand.paper_type || 'Color Plus 180g + Lamicote',
      status: demand.status || 'aguardando_arte',
      priority: demand.priority || 'normal',
      notes: demand.notes || '',
      assigned_to: demand.assigned_to || 'Lívia',
      delivery_to_kitchen_time: demand.delivery_to_kitchen_time || '12:00',
      art_urls: demand.art_urls || [],
      cake_info: demand.cake_info,
      standalone_client: demand.standalone_client,
      standalone_theme: demand.standalone_theme,
      checklist: demand.checklist && demand.checklist.length > 0 ? demand.checklist : [
        { id: `t1-${demandId}`, title: `Criar / vetorizar arte: ${demand.title || 'Demanda'}`, done: false },
        { id: `t2-${demandId}`, title: `Impressão (${demand.paper_type || 'Color Plus 180g'})`, done: false },
        { id: `t3-${demandId}`, title: 'Corte e vincagem das camadas', done: false },
        { id: `t4-${demandId}`, title: 'Montagem e colagem 3D', done: false },
        { id: `t5-${demandId}`, title: 'Conferência final de detalhes e nome', done: false },
        { id: `t6-${demandId}`, title: `Entregar até ${demand.delivery_to_kitchen_time || '12:00'}`, done: false },
      ],
      created_at: new Date().toISOString(),
    };

    if (!isSupabaseConfigured) {
      if (demand.order_id) {
        const orders = (await orderService.getOrders()).data;
        const targetOrder = orders.find((o) => o.id === demand.order_id);
        if (targetOrder) {
          targetOrder.paperwork_demands = [...(targetOrder.paperwork_demands || []), newDemand];
          localStorage.setItem('doce_encanto_dev_orders', JSON.stringify(orders));
          return { data: newDemand };
        }
      }

      // Standalone dev demand
      const standalone = getDevStandaloneDemands();
      standalone.unshift(newDemand);
      saveDevStandaloneDemands(standalone);
      return { data: newDemand };
    }

    try {
      const payload: any = {
        title: newDemand.title,
        element_type: newDemand.element_type,
        quantity: newDemand.quantity,
        produced_quantity: 0,
        separated_quantity: 0,
        paper_type: newDemand.paper_type,
        status: newDemand.status,
        priority: newDemand.priority,
        notes: newDemand.notes,
        assigned_to: newDemand.assigned_to,
        delivery_to_kitchen_time: newDemand.delivery_to_kitchen_time,
        event_date: (demand as any).event_date || (demand as any).delivery_date || null,
        internal_deadline: demand.internal_deadline || null,
        art_urls: newDemand.art_urls,
        cake_info: newDemand.cake_info,
        standalone_client: newDemand.standalone_client,
        standalone_theme: newDemand.standalone_theme,
        checklist: newDemand.checklist,
      };

      if (demand.order_id) {
        payload.order_id = demand.order_id;
      }

      const { data, error } = await supabase
        .from('paperwork_demands')
        .insert(payload)
        .select('*')
        .single();

      if (error) {
        console.error('Erro ao inserir demanda no Supabase:', error);
        return { data: null, error: error.message };
      }

      if (userProfile && data) {
        await logActivity({
          order_id: data.order_id || undefined,
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'PAPELARIA_DEMANDA_MANUAL',
          details: `Nova demanda criada: "${data.title}"`,
        });
      }

      return { data: data as PaperworkDemand };
    } catch (err: any) {
      return { data: null, error: err.message };
    }
  },

  // Update general demand data
  async updateDemand(
    demandId: string,
    updates: Partial<PaperworkDemand>,
    userProfile?: { id: string; name: string }
  ): Promise<{ success: boolean; data?: PaperworkDemand; error?: string }> {
    if (!isSupabaseConfigured) {
      // 1. Check in orders
      const orders = (await orderService.getOrders()).data;
      let updated: PaperworkDemand | null = null;
      for (const ord of orders) {
        const d = ord.paperwork_demands?.find((dem) => dem.id === demandId);
        if (d) {
          Object.assign(d, updates, { updated_at: new Date().toISOString() });
          updated = d;
          break;
        }
      }
      if (updated) {
        localStorage.setItem('doce_encanto_dev_orders', JSON.stringify(orders));
        return { success: true, data: updated };
      }

      // 2. Check in standalone
      const standalone = getDevStandaloneDemands();
      const st = standalone.find((dem) => dem.id === demandId);
      if (st) {
        Object.assign(st, updates, { updated_at: new Date().toISOString() });
        saveDevStandaloneDemands(standalone);
        return { success: true, data: st };
      }

      return { success: false, error: 'Demanda não encontrada.' };
    }

    try {
      const { delivery_date, order: _order, ...cleanUpdates } = updates as any;
      if (delivery_date && !cleanUpdates.event_date) {
        cleanUpdates.event_date = delivery_date;
      }
      const { data, error } = await supabase
        .from('paperwork_demands')
        .update({
          ...cleanUpdates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', demandId)
        .select('*')
        .single();

      if (error) return { success: false, error: error.message };

      if (userProfile && data) {
        await logActivity({
          order_id: data.order_id || undefined,
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'PAPELARIA_EDICAO',
          details: `Demanda "${data.title}" atualizada`,
        });
      }

      return { success: true, data: data as PaperworkDemand };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Delete demand completely
  async deleteDemand(
    demandId: string,
    userProfile?: { id: string; name: string }
  ): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      // 1. Check in orders
      const orders = (await orderService.getOrders()).data;
      let foundInOrder = false;
      orders.forEach((ord) => {
        if (ord.paperwork_demands) {
          const prevLen = ord.paperwork_demands.length;
          ord.paperwork_demands = ord.paperwork_demands.filter((d) => d.id !== demandId);
          if (ord.paperwork_demands.length !== prevLen) foundInOrder = true;
        }
      });
      if (foundInOrder) {
        localStorage.setItem('doce_encanto_dev_orders', JSON.stringify(orders));
        return { success: true };
      }

      // 2. Check in standalone
      const standalone = getDevStandaloneDemands();
      const filtered = standalone.filter((d) => d.id !== demandId);
      saveDevStandaloneDemands(filtered);
      return { success: true };
    }

    try {
      const { error } = await supabase
        .from('paperwork_demands')
        .delete()
        .eq('id', demandId);

      if (error) return { success: false, error: error.message };

      if (userProfile) {
        await logActivity({
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'PAPELARIA_EXCLUSAO',
          details: `Demanda de papelaria ${demandId} excluída`,
        });
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Update paperwork demand tasks checklist
  async updateChecklist(
    demandId: string,
    checklist: PaperworkChecklistItem[],
    userProfile?: { id: string; name: string }
  ): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      await orderService.updatePaperworkChecklist(demandId, checklist);
      const standalone = getDevStandaloneDemands();
      const st = standalone.find((d) => d.id === demandId);
      if (st) {
        st.checklist = checklist;
        st.updated_at = new Date().toISOString();
        saveDevStandaloneDemands(standalone);
      }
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
          order_id: data.order_id || undefined,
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
