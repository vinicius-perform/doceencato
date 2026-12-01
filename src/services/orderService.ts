import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Order, Cake, OrderItem, PaperworkDemand } from '../types';
import { logActivity } from './activityLogService';

export interface OrderPayload {
  order_number?: string;
  customer_id?: string;
  customer_name: string;
  customer_phone: string;
  birthday_person: string;
  age?: number;
  event_type: string;
  theme: string;
  colors?: string;
  event_date: string;
  event_time?: string;
  pickup_date?: string;
  pickup_time?: string;
  dispatch_date?: string;
  dispatch_time?: string;
  estimated_arrival_time?: string;
  actual_dispatch_time?: string;
  actual_arrival_time?: string;
  delivery_address?: string;
  modality: 'retirada' | 'entrega';
  assigned_to?: string;
  sectors: 'confeitaria' | 'papelaria' | 'ambos';
  general_notes?: string;
  reference_images?: string[];
  priority: 'baixa' | 'normal' | 'alta' | 'urgente';
  status: any;
  total_amount: number;
  discount_amount: number;
  delivery_fee: number;
  cakes?: Partial<Cake>[];
  items?: Partial<OrderItem>[];
}

// Clean storage key for local offline/dev orders (NO MOCKS)
const DEV_STORAGE_KEY = 'doce_encanto_dev_orders';

// Purge any mock orders from previous runs
try {
  const existing = localStorage.getItem(DEV_STORAGE_KEY);
  if (existing && (existing.includes('ord-1001') || existing.includes('Mariana Silveira'))) {
    const parsed = JSON.parse(existing);
    if (Array.isArray(parsed)) {
      const sanitized = parsed.filter((o: any) => o.id !== 'ord-1001' && o.customer_name !== 'Mariana Silveira');
      localStorage.setItem(DEV_STORAGE_KEY, JSON.stringify(sanitized));
    }
  }
} catch {
  // ignore
}

function getInitialDevOrders(): Order[] {
  const stored = localStorage.getItem(DEV_STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (o) => o.id !== 'ord-1001' && o.customer_name !== 'Mariana Silveira'
        );
      }
    } catch {
      // ignore
    }
  }

  return [];
}

function saveDevOrders(orders: Order[]) {
  const clean = orders.filter((o) => o.id !== 'ord-1001' && o.customer_name !== 'Mariana Silveira');
  localStorage.setItem(DEV_STORAGE_KEY, JSON.stringify(clean));
}

// Filtra apenas colunas válidas da tabela public.cakes no Supabase
function sanitizeCakeForDb(cake: Partial<Cake>, orderId: string) {
  return {
    order_id: orderId,
    cake_type: cake.cake_type || 'Bolo Tradicional',
    weight_kg: Number(cake.weight_kg) || 1,
    quantity: Number(cake.quantity) || 1,
    tier_count: Number(cake.tier_count) || 1,
    shape: cake.shape || 'Redondo',
    batter: cake.batter || 'Baunilha',
    fillings: cake.fillings || 'Brigadeiro',
    frosting: cake.frosting || 'Chantininho',
    chantininho: Boolean(cake.chantininho),
    pasta_americana: Boolean(cake.pasta_americana),
    colors: cake.colors ?? null,
    decoration: cake.decoration ?? null,
    modelings: cake.modelings ?? null,
    name_and_age: cake.name_and_age ?? null,
    cake_topper: Boolean(cake.cake_topper),
    topper_notes: cake.topper_notes || cake.paperwork_instructions || null,
    reference_images: cake.reference_images || [],
    special_notes: cake.special_notes ?? null,
    production_start: cake.production_start ?? null,
    production_deadline: cake.production_deadline ?? null,
    unit_price: Number(cake.unit_price) || 0,
    ...(cake.checklist ? { checklist: cake.checklist } : {}),
  };
}

// Filtra apenas colunas válidas da tabela public.order_items no Supabase
function sanitizeOrderItemForDb(item: Partial<OrderItem>, orderId: string) {
  return {
    order_id: orderId,
    product_id: item.product_id || null,
    kit_id: item.kit_id || null,
    item_name: item.item_name || 'Item',
    category: item.category ?? null,
    sector: item.sector || 'confeitaria',
    quantity: Number(item.quantity) || 1,
    unit_price: Number(item.unit_price) || 0,
    cost: Number(item.cost) || 0,
    produced_quantity: Number(item.produced_quantity) || 0,
    separated_quantity: Number(item.separated_quantity) || 0,
    notes: item.notes ?? null,
    custom_details: item.custom_details || {},
  };
}

// Enriquece demandas de papelaria geradas via RPC com responsável, horário e foto do modelo
async function syncCakePaperworkMetadata(
  orderId: string,
  insertedCakes: any[],
  inputCakes: Partial<Cake>[]
) {
  for (let i = 0; i < insertedCakes.length; i++) {
    const dbCake = insertedCakes[i];
    const inputCake = inputCakes[i];
    if (!dbCake?.id || !inputCake?.cake_topper) continue;

    const modelPhoto = inputCake.reference_images?.[0] || '';
    const instructions = inputCake.paperwork_instructions || inputCake.topper_notes || 'Produzir topo conforme modelo do bolo';

    await supabase
      .from('paperwork_demands')
      .update({
        assigned_to: inputCake.paperwork_responsible || 'Lívia',
        notes: instructions,
        delivery_to_kitchen_time: inputCake.delivery_to_kitchen_time || '12:00',
        art_urls: inputCake.reference_images || [],
        cake_info: {
          cake_type: inputCake.cake_type || 'Bolo Artístico',
          weight_kg: inputCake.weight_kg,
          tier_count: inputCake.tier_count,
          shape: inputCake.shape,
          frosting: inputCake.frosting,
          name_and_age: inputCake.name_and_age,
          model_photo: modelPhoto || undefined,
          instructions,
        },
      })
      .eq('order_id', orderId)
      .eq('cake_id', dbCake.id)
      .eq('element_type', 'topo');
  }
}

export const orderService = {
  // Fetch active orders (non-archived) with optional filters
  async getOrders(filters?: {
    status?: string;
    sector?: string;
    startDate?: string;
    endDate?: string;
    searchTerm?: string;
    includeArchived?: boolean;
  }): Promise<{ data: Order[]; error?: string }> {
    if (!isSupabaseConfigured) {
      let orders = getInitialDevOrders();
      if (!filters?.includeArchived) {
        orders = orders.filter((o) => !o.is_archived);
      } else {
        orders = orders.filter((o) => o.is_archived);
      }
      if (filters?.status && filters.status !== 'todos') {
        orders = orders.filter((o) => o.status === filters.status);
      }
      if (filters?.sector && filters.sector !== 'todos') {
        orders = orders.filter((o) => o.sectors === filters.sector || o.sectors === 'ambos');
      }
      if (filters?.startDate) {
        orders = orders.filter((o) => o.event_date >= filters.startDate!);
      }
      if (filters?.endDate) {
        orders = orders.filter((o) => o.event_date <= filters.endDate!);
      }
      if (filters?.searchTerm) {
        const term = filters.searchTerm.toLowerCase();
        orders = orders.filter((o) =>
          o.customer_name.toLowerCase().includes(term) ||
          o.theme.toLowerCase().includes(term) ||
          o.birthday_person.toLowerCase().includes(term) ||
          o.order_number.toLowerCase().includes(term)
        );
      }
      return { data: orders };
    }

    try {
      let query = supabase
        .from('orders')
        .select(`
          *,
          cakes (*),
          items:order_items (*),
          paperwork_demands (*),
          payments:order_payments (*)
        `)
        .order('event_date', { ascending: true })
        .order('event_time', { ascending: true });

      if (!filters?.includeArchived) {
        query = query.eq('is_archived', false);
      } else {
        query = query.eq('is_archived', true);
      }

      if (filters?.status && filters.status !== 'todos') {
        query = query.eq('status', filters.status);
      }

      if (filters?.sector && filters.sector !== 'todos') {
        query = query.or(`sectors.eq.${filters.sector},sectors.eq.ambos`);
      }

      if (filters?.startDate) {
        query = query.gte('event_date', filters.startDate);
      }

      if (filters?.endDate) {
        query = query.lte('event_date', filters.endDate);
      }

      if (filters?.searchTerm) {
        const term = `%${filters.searchTerm.toLowerCase()}%`;
        query = query.or(`customer_name.ilike.${term},theme.ilike.${term},birthday_person.ilike.${term},order_number.ilike.${term}`);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Erro ao buscar pedidos:', error);
        return { data: [], error: error.message };
      }

      return { data: (data as Order[]) || [] };
    } catch (err: any) {
      return { data: [], error: err.message || 'Falha de conexão com o banco de dados.' };
    }
  },

  // Fetch single order by ID
  async getOrderById(id: string): Promise<{ data: Order | null; error?: string }> {
    if (!isSupabaseConfigured) {
      const orders = getInitialDevOrders();
      const order = orders.find((o) => o.id === id) || null;
      return { data: order };
    }

    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          cakes (*),
          items:order_items (*),
          paperwork_demands (*),
          payments:order_payments (*),
          deliveries (*)
        `)
        .eq('id', id)
        .single();

      if (error) {
        return { data: null, error: error.message };
      }

      return { data: data as Order };
    } catch (err: any) {
      return { data: null, error: err.message };
    }
  },

  // Create new order
  async createOrder(
    payload: OrderPayload,
    userProfile?: { id: string; name: string }
  ): Promise<{ data: Order | null; error?: string }> {
    if (!isSupabaseConfigured) {
      const orders = getInitialDevOrders();
      const nextNum = 1000 + orders.length + 1;
      const orderId = `ord-${Date.now()}`;

      // Build cakes
      const cakes: Cake[] = (payload.cakes || []).map((c, i) => ({
        id: `cake-${Date.now()}-${i}`,
        order_id: orderId,
        cake_type: c.cake_type || 'Bolo Tradicional',
        weight_kg: Number(c.weight_kg) || 2,
        quantity: Number(c.quantity) || 1,
        tier_count: Number(c.tier_count) || 1,
        shape: c.shape || 'Redondo',
        batter: c.batter || 'Baunilha',
        fillings: c.fillings || 'Brigadeiro',
        frosting: c.frosting || 'Chantininho',
        chantininho: Boolean(c.chantininho),
        pasta_americana: Boolean(c.pasta_americana),
        colors: c.colors || payload.colors,
        decoration: c.decoration || '',
        modelings: c.modelings || '',
        name_and_age: c.name_and_age || '',
        cake_topper: Boolean(c.cake_topper),
        topper_notes: c.topper_notes || '',
        reference_images: c.reference_images || [],
        special_notes: c.special_notes || '',
        unit_price: Number(c.unit_price) || 150,
        checklist: c.checklist || [
          { id: 'compra', title: 'Compra de ingredientes', done: false },
          { id: 'massa', title: 'Preparo da massa', done: false },
          { id: 'recheios', title: 'Preparo dos recheios', done: false },
          { id: 'montagem', title: 'Montagem', done: false },
          { id: 'blindagem', title: 'Blindagem', done: false },
          { id: 'cobertura', title: 'Cobertura', done: false },
          { id: 'decoracao', title: 'Decoração', done: false },
          { id: 'topo', title: 'Aplicação do topo', done: false },
          { id: 'conferencia', title: 'Conferência', done: false },
          { id: 'embalagem', title: 'Embalagem', done: false },
        ]
      }));

      // Build items
      const items: OrderItem[] = (payload.items || []).map((item, i) => ({
        id: `item-${Date.now()}-${i}`,
        order_id: orderId,
        product_id: item.product_id,
        item_name: item.item_name || 'Doce',
        category: item.category || 'Doces Personalizados',
        sector: item.sector || 'confeitaria',
        quantity: Number(item.quantity) || 1,
        unit_price: Number(item.unit_price) || 0,
        cost: Number(item.cost) || 0,
        produced_quantity: 0,
        separated_quantity: 0,
        notes: item.notes || '',
      }));

      // Build stationery demands automatically if cake has topper or paperwork sector
      const paperwork_demands: PaperworkDemand[] = [];
      cakes.forEach((c, idx) => {
        if (c.cake_topper) {
          const responsible = c.paperwork_responsible || 'Lívia';
          const instructions = c.paperwork_instructions || c.topper_notes || `Topo temático: ${payload.theme}`;
          paperwork_demands.push({
            id: `dem-${Date.now()}-${idx}-${Math.random().toString(36).substring(7)}`,
            order_id: orderId,
            cake_id: c.id,
            title: `Topo de Bolo — ${c.name_and_age || payload.birthday_person} (${responsible})`,
            element_type: 'topo_bolo',
            quantity: 1,
            produced_quantity: 0,
            separated_quantity: 0,
            paper_type: 'Color Plus 180g + Lamicote',
            delivery_to_kitchen_time: c.delivery_to_kitchen_time || '12:00',
            priority: payload.priority || 'normal',
            status: 'aguardando_arte',
            assigned_to: responsible,
            notes: instructions,
            art_urls: c.reference_images || [],
            order: {
              order_number: String(nextNum),
              customer_name: payload.customer_name,
              birthday_person: payload.birthday_person,
              age: payload.age,
              theme: payload.theme,
              event_date: payload.event_date,
              reference_images: c.reference_images && c.reference_images.length > 0 ? c.reference_images : payload.reference_images,
            },
            cake_info: {
              cake_type: c.cake_type || 'Bolo Artístico',
              weight_kg: c.weight_kg,
              tier_count: c.tier_count,
              shape: c.shape,
              frosting: c.frosting,
              name_and_age: c.name_and_age,
              model_photo: c.reference_images?.[0] || undefined,
              instructions: instructions,
            }
          });
        }
      });

      const newOrder: Order = {
        id: orderId,
        order_number: String(nextNum),
        customer_name: payload.customer_name,
        customer_phone: payload.customer_phone,
        birthday_person: payload.birthday_person,
        age: payload.age,
        event_type: payload.event_type,
        theme: payload.theme,
        colors: payload.colors,
        event_date: payload.event_date,
        event_time: payload.event_time,
        pickup_date: payload.pickup_date,
        pickup_time: payload.pickup_time,
        dispatch_date: payload.dispatch_date,
        dispatch_time: payload.dispatch_time,
        estimated_arrival_time: payload.estimated_arrival_time,
        delivery_address: payload.delivery_address,
        modality: payload.modality,
        assigned_to: payload.assigned_to,
        sectors: payload.sectors,
        general_notes: payload.general_notes,
        reference_images: payload.reference_images || [],
        priority: payload.priority,
        status: payload.status,
        total_amount: payload.total_amount,
        discount_amount: payload.discount_amount,
        delivery_fee: payload.delivery_fee,
        version: 1,
        is_archived: false,
        cakes,
        items,
        paperwork_demands,
      };

      orders.unshift(newOrder);
      saveDevOrders(orders);
      return { data: newOrder };
    }

    try {
      const { cakes, items, ...orderData } = payload;

      const { data: newOrder, error: orderError } = await supabase
        .from('orders')
        .insert({
          ...orderData,
          version: 1,
          is_archived: false,
        })
        .select()
        .single();

      if (orderError || !newOrder) {
        return { data: null, error: orderError?.message || 'Falha ao cadastrar pedido.' };
      }

      const orderId = newOrder.id;
      let insertedCakes: any[] = [];

      if (cakes && cakes.length > 0) {
        const cakesToInsert = cakes.map((c) => sanitizeCakeForDb(c, orderId));
        const { data: cakesData, error: cakesError } = await supabase
          .from('cakes')
          .insert(cakesToInsert)
          .select();
        if (cakesError) {
          return { data: null, error: `Erro ao salvar bolo(s): ${cakesError.message}` };
        }
        insertedCakes = cakesData || [];
      }

      if (items && items.length > 0) {
        const itemsToInsert = items.map((i) => sanitizeOrderItemForDb(i, orderId));
        const { error: itemsError } = await supabase.from('order_items').insert(itemsToInsert);
        if (itemsError) {
          return { data: null, error: `Erro ao salvar itens do pedido: ${itemsError.message}` };
        }
      }

      try {
        await supabase.rpc('sync_paperwork_demands_for_order', { p_order_id: orderId });
        if (cakes && cakes.length > 0 && insertedCakes.length > 0) {
          await syncCakePaperworkMetadata(orderId, insertedCakes, cakes);
        }
      } catch (rpcErr) {
        console.warn('RPC sync_paperwork_demands_for_order não disponível:', rpcErr);
      }

      if (userProfile) {
        await logActivity({
          order_id: orderId,
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'CADASTRO_PEDIDO',
          details: `Pedido #${newOrder.order_number} cadastrado para ${newOrder.customer_name}`,
        });
      }

      return await this.getOrderById(orderId);
    } catch (err: any) {
      return { data: null, error: err.message || 'Erro inesperado ao salvar pedido.' };
    }
  },

  // Update existing order
  async updateOrder(
    id: string,
    currentVersion: number,
    payload: Partial<OrderPayload>,
    userProfile?: { id: string; name: string }
  ): Promise<{ data: Order | null; error?: string; conflict?: boolean }> {
    if (!isSupabaseConfigured) {
      const orders = getInitialDevOrders();
      const index = orders.findIndex((o) => o.id === id);
      if (index === -1) return { data: null, error: 'Pedido não encontrado.' };

      const existing = orders[index];
      const updatedOrder: Order = {
        ...existing,
        ...payload,
        version: currentVersion + 1,
        cakes: payload.cakes ? (payload.cakes as Cake[]) : existing.cakes,
        items: payload.items ? (payload.items as OrderItem[]) : existing.items,
      };

      if (payload.cakes) {
        const existingOtherDemands = (existing.paperwork_demands || []).filter((d) => !d.cake_id);
        const newCakeDemands: PaperworkDemand[] = [];
        (payload.cakes as Cake[]).forEach((c, cIdx) => {
          if (c.cake_topper) {
            const responsible = c.paperwork_responsible || 'Lívia';
            const instructions = c.paperwork_instructions || c.topper_notes || `Topo temático: ${updatedOrder.theme}`;
            newCakeDemands.push({
              id: `dem-${Date.now()}-${cIdx}-${Math.random().toString(36).substring(7)}`,
              order_id: id,
              cake_id: c.id,
              title: `Topo de Bolo — ${c.name_and_age || updatedOrder.birthday_person} (${responsible})`,
              element_type: 'topo_bolo',
              quantity: 1,
              produced_quantity: 0,
              separated_quantity: 0,
              paper_type: 'Color Plus 180g + Lamicote',
              delivery_to_kitchen_time: c.delivery_to_kitchen_time || '12:00',
              priority: updatedOrder.priority || 'normal',
              status: 'aguardando_arte',
              assigned_to: responsible,
              notes: instructions,
              art_urls: c.reference_images || [],
              order: {
                order_number: updatedOrder.order_number,
                customer_name: updatedOrder.customer_name,
                birthday_person: updatedOrder.birthday_person,
                age: updatedOrder.age,
                theme: updatedOrder.theme,
                event_date: updatedOrder.event_date,
                reference_images: c.reference_images && c.reference_images.length > 0 ? c.reference_images : updatedOrder.reference_images,
              },
              cake_info: {
                cake_type: c.cake_type || 'Bolo Artístico',
                weight_kg: c.weight_kg,
                tier_count: c.tier_count,
                shape: c.shape,
                frosting: c.frosting,
                name_and_age: c.name_and_age,
                model_photo: c.reference_images?.[0] || undefined,
                instructions: instructions,
              }
            });
          }
        });
        updatedOrder.paperwork_demands = [...existingOtherDemands, ...newCakeDemands];
      }

      orders[index] = updatedOrder;
      saveDevOrders(orders);
      return { data: updatedOrder };
    }

    try {
      const { data: check, error: checkError } = await supabase
        .from('orders')
        .select('version, customer_name, theme')
        .eq('id', id)
        .single();

      if (checkError) {
        return { data: null, error: 'Pedido não encontrado.' };
      }

      if (check.version !== currentVersion) {
        return {
          data: null,
          conflict: true,
          error: 'Conflito de edição: Outro usuário alterou este pedido recentemente.',
        };
      }

      const { cakes, items, ...orderData } = payload;

      const { data: updatedOrder, error: updateError } = await supabase
        .from('orders')
        .update({
          ...orderData,
          version: currentVersion + 1,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('version', currentVersion)
        .select()
        .single();

      if (updateError || !updatedOrder) {
        return { data: null, error: updateError?.message || 'Erro ao atualizar dados do pedido.' };
      }

      let insertedCakes: any[] = [];

      if (cakes) {
        await supabase.from('cakes').delete().eq('order_id', id);
        if (cakes.length > 0) {
          const cakesToInsert = cakes.map((c) => sanitizeCakeForDb(c, id));
          const { data: cakesData, error: cakesError } = await supabase
            .from('cakes')
            .insert(cakesToInsert)
            .select();
          if (cakesError) {
            return { data: null, error: `Erro ao atualizar bolo(s): ${cakesError.message}` };
          }
          insertedCakes = cakesData || [];
        }
      }

      if (items) {
        await supabase.from('order_items').delete().eq('order_id', id);
        if (items.length > 0) {
          const itemsToInsert = items.map((i) => sanitizeOrderItemForDb(i, id));
          const { error: itemsError } = await supabase.from('order_items').insert(itemsToInsert);
          if (itemsError) {
            return { data: null, error: `Erro ao atualizar itens: ${itemsError.message}` };
          }
        }
      }

      try {
        await supabase.rpc('sync_paperwork_demands_for_order', { p_order_id: id });
        if (cakes && cakes.length > 0 && insertedCakes.length > 0) {
          await syncCakePaperworkMetadata(id, insertedCakes, cakes);
        }
      } catch (rpcErr) {
        console.warn('Falha na sincronização de papelaria:', rpcErr);
      }

      return await this.getOrderById(id);
    } catch (err: any) {
      return { data: null, error: err.message || 'Erro inesperado ao salvar alterações.' };
    }
  },

  // Update cake checklist step directly
  async updateCakeChecklist(cakeId: string, checklist: any[]): Promise<void> {
    if (!isSupabaseConfigured) {
      const orders = getInitialDevOrders();
      for (const ord of orders) {
        if (ord.cakes) {
          const c = ord.cakes.find((k) => k.id === cakeId);
          if (c) {
            c.checklist = checklist;
            saveDevOrders(orders);
            return;
          }
        }
      }
      return;
    }
    await supabase.from('cakes').update({ checklist }).eq('id', cakeId);
  },

  // Update paperwork demand status directly
  async updatePaperworkDemandStatus(demandId: string, status: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const orders = getInitialDevOrders();
      for (const ord of orders) {
        if (ord.paperwork_demands) {
          const d = ord.paperwork_demands.find((dem) => dem.id === demandId);
          if (d) {
            d.status = status as any;
            saveDevOrders(orders);
            return;
          }
        }
      }
      return;
    }
    await supabase.from('paperwork_demands').update({ status }).eq('id', demandId);
  },

  // Update paperwork demand checklist tasks directly
  async updatePaperworkChecklist(demandId: string, checklist: any[]): Promise<void> {
    if (!isSupabaseConfigured) {
      const orders = getInitialDevOrders();
      for (const ord of orders) {
        if (ord.paperwork_demands) {
          const d = ord.paperwork_demands.find((dem) => dem.id === demandId);
          if (d) {
            d.checklist = checklist;
            saveDevOrders(orders);
            return;
          }
        }
      }
      return;
    }
    await supabase.from('paperwork_demands').update({ checklist }).eq('id', demandId);
  },

  // Update order status directly
  async updateOrderStatus(
    orderId: string,
    newStatus: string,
    userProfile?: { id: string; name: string }
  ): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      const orders = getInitialDevOrders();
      const ord = orders.find((o) => o.id === orderId);
      if (ord) {
        ord.status = newStatus as any;
        saveDevOrders(orders);
      }
      return { success: true };
    }

    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', orderId);

      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Duplicate an existing order
  async duplicateOrder(
    sourceOrderId: string,
    userProfile?: { id: string; name: string }
  ): Promise<{ data: Order | null; error?: string }> {
    const { data: source, error } = await this.getOrderById(sourceOrderId);
    if (error || !source) {
      return { data: null, error: 'Pedido original não encontrado para duplicação.' };
    }

    const newPayload: OrderPayload = {
      customer_id: source.customer_id,
      customer_name: source.customer_name,
      customer_phone: source.customer_phone,
      birthday_person: source.birthday_person,
      age: source.age,
      event_type: source.event_type,
      theme: `${source.theme} (Cópia)`,
      colors: source.colors,
      event_date: new Date().toISOString().split('T')[0],
      event_time: source.event_time,
      pickup_date: source.pickup_date,
      pickup_time: source.pickup_time,
      delivery_address: source.delivery_address,
      modality: source.modality,
      assigned_to: source.assigned_to,
      sectors: source.sectors,
      general_notes: source.general_notes,
      reference_images: source.reference_images,
      priority: 'normal',
      status: 'pendente',
      total_amount: source.total_amount,
      discount_amount: 0,
      delivery_fee: source.delivery_fee,
      cakes: source.cakes?.map((c) => ({
        cake_type: c.cake_type,
        weight_kg: c.weight_kg,
        quantity: c.quantity,
        tier_count: c.tier_count,
        shape: c.shape,
        batter: c.batter,
        fillings: c.fillings,
        frosting: c.frosting,
        chantininho: c.chantininho,
        pasta_americana: c.pasta_americana,
        colors: c.colors,
        decoration: c.decoration,
        modelings: c.modelings,
        name_and_age: c.name_and_age,
        cake_topper: c.cake_topper,
        topper_notes: c.topper_notes,
        special_notes: c.special_notes,
        unit_price: c.unit_price,
        checklist: c.checklist.map((item) => ({ ...item, done: false })),
      })),
      items: source.items?.map((i) => ({
        product_id: i.product_id,
        kit_id: i.kit_id,
        item_name: i.item_name,
        category: i.category,
        sector: i.sector,
        quantity: i.quantity,
        unit_price: i.unit_price,
        cost: i.cost,
        produced_quantity: 0,
        separated_quantity: 0,
        notes: i.notes,
      })),
    };

    return await this.createOrder(newPayload, userProfile);
  },

  // Archive order
  async archiveOrder(orderId: string, userProfile?: { id: string; name: string }): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      const orders = getInitialDevOrders();
      const ord = orders.find((o) => o.id === orderId);
      if (ord) {
        ord.is_archived = true;
        saveDevOrders(orders);
      }
      return { success: true };
    }

    try {
      const { error } = await supabase
        .from('orders')
        .update({
          is_archived: true,
          archived_at: new Date().toISOString(),
        })
        .eq('id', orderId);

      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Restore order
  async restoreOrder(orderId: string, userProfile?: { id: string; name: string }): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      const orders = getInitialDevOrders();
      const ord = orders.find((o) => o.id === orderId);
      if (ord) {
        ord.is_archived = false;
        saveDevOrders(orders);
      }
      return { success: true };
    }

    try {
      const { error } = await supabase
        .from('orders')
        .update({
          is_archived: false,
          archived_at: null,
        })
        .eq('id', orderId);

      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Delete order (either soft delete to trash or hard delete permanently)
  async deleteOrder(
    orderId: string,
    hardDelete: boolean = false,
    userProfile?: { id: string; name: string }
  ): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      let orders = getInitialDevOrders();
      if (hardDelete) {
        orders = orders.filter((o) => o.id !== orderId);
      } else {
        const ord = orders.find((o) => o.id === orderId);
        if (ord) {
          ord.is_archived = true;
          ord.archived_at = new Date().toISOString();
        }
      }
      saveDevOrders(orders);
      return { success: true };
    }

    try {
      if (hardDelete) {
        await supabase.from('paperwork_demands').delete().eq('order_id', orderId);
        await supabase.from('order_items').delete().eq('order_id', orderId);
        await supabase.from('cakes').delete().eq('order_id', orderId);
        await supabase.from('order_payments').delete().eq('order_id', orderId);
        await supabase.from('order_messages').delete().eq('order_id', orderId);
        const { error } = await supabase.from('orders').delete().eq('id', orderId);
        if (error) return { success: false, error: error.message };
      } else {
        const { error } = await supabase
          .from('orders')
          .update({
            is_archived: true,
            archived_at: new Date().toISOString(),
          })
          .eq('id', orderId);
        if (error) return { success: false, error: error.message };
      }

      if (userProfile) {
        await logActivity({
          order_id: orderId,
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: hardDelete ? 'EXCLUSAO_DEFINITIVA_PEDIDO' : 'ARQUIVAMENTO_PEDIDO',
          details: hardDelete ? `Pedido ${orderId} excluído definitivamente` : `Pedido ${orderId} movido para a lixeira`,
        });
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },
};
