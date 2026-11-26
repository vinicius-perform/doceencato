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

// Initial realistic order for development testing prior to Supabase connection
const DEV_STORAGE_KEY = 'doce_encanto_dev_orders';

function getInitialDevOrders(): Order[] {
  const stored = localStorage.getItem(DEV_STORAGE_KEY);
  if (stored) {
    try {
      if (stored.includes('1535141192574')) {
        const fixed = stored.replaceAll(
          'https://images.unsplash.com/photo-1535141192574-5d4897c13136?auto=format&fit=crop&q=80&w=800',
          'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80'
        );
        localStorage.setItem(DEV_STORAGE_KEY, fixed);
        return JSON.parse(fixed);
      }
      return JSON.parse(stored);
    } catch {
      // ignore
    }
  }

  const initial: Order[] = [
    {
      id: 'ord-1001',
      order_number: '1001',
      customer_name: 'Mariana Silveira',
      customer_phone: '(11) 98765-4321',
      birthday_person: 'Clara',
      age: 5,
      event_type: 'Aniversário Infantil',
      theme: 'Jardim Encantado das Borboletas',
      colors: 'Rosé, Lavanda e Toques Dourados',
      event_date: new Date().toISOString().split('T')[0],
      event_time: '16:00',
      pickup_date: new Date().toISOString().split('T')[0],
      pickup_time: '14:30',
      modality: 'retirada',
      assigned_to: 'Ana Paula (Confeiteira)',
      sectors: 'ambos',
      general_notes: 'Cliente pediu para caprichar nas borboletas vazadas do topo e nas trufas 3D. Embalagem com fita rosé.',
      priority: 'normal',
      status: 'em_producao',
      total_amount: 580.0,
      discount_amount: 0,
      delivery_fee: 0,
      version: 1,
      is_archived: false,
      cakes: [
        {
          id: 'cake-1',
          order_id: 'ord-1001',
          cake_type: 'Bolo Decorado em Chantininho',
          weight_kg: 3.5,
          quantity: 1,
          tier_count: 2,
          shape: 'Redondo 20cm + 15cm',
          batter: 'Massa Chiffon de Baunilha',
          fillings: 'Brigadeiro Branco com Geleia Artesanal de Frutas Vermelhas',
          frosting: 'Chantininho Rosé Suave com Quinas Imperfeitas Douradas',
          chantininho: true,
          pasta_americana: false,
          colors: 'Rosé (#A66D85), Lavanda (#9277AF) e Dourado',
          decoration: 'Bolo com efeito espatulado suave, borboletas em camadas e flores delicadas',
          name_and_age: 'Clara 5 Anos',
          cake_topper: true,
          topper_notes: 'Topo em camadas com borboletas 3D, nome Clara em dourado e silhueta floral',
          reference_images: [
            'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&q=80&w=800'
          ],
          special_notes: 'Cuidado com a estrutura do segundo andar; usar banquinhos de suporte reforçados.',
          unit_price: 280.0,
          checklist: [
            { id: 'compra', title: 'Compra de ingredientes', done: true },
            { id: 'massa', title: 'Preparo da massa', done: true },
            { id: 'recheios', title: 'Preparo dos recheios', done: true },
            { id: 'montagem', title: 'Montagem', done: true },
            { id: 'blindagem', title: 'Blindagem', done: true },
            { id: 'cobertura', title: 'Cobertura', done: false },
            { id: 'decoracao', title: 'Decoração', done: false },
            { id: 'topo', title: 'Aplicação do topo', done: false },
            { id: 'conferencia', title: 'Conferência', done: false },
            { id: 'embalagem', title: 'Embalagem', done: false },
          ]
        }
      ],
      items: [
        { id: 'item-1', order_id: 'ord-1001', item_name: 'Pirulitos', category: 'Doces Personalizados', sector: 'confeitaria', quantity: 10, unit_price: 8.5, cost: 3.0, produced_quantity: 10, separated_quantity: 10, notes: 'Com laço de fita rosé' },
        { id: 'item-2', order_id: 'ord-1001', item_name: 'Cupcake Simples', category: 'Doces Personalizados', sector: 'confeitaria', quantity: 10, unit_price: 9.0, cost: 3.5, produced_quantity: 10, separated_quantity: 0, notes: 'Recheio de doce de leite' },
        { id: 'item-3', order_id: 'ord-1001', item_name: 'Cupcake 3D', category: 'Doces Personalizados', sector: 'confeitaria', quantity: 10, unit_price: 14.0, cost: 5.0, produced_quantity: 5, separated_quantity: 0, notes: 'Com flor e borboleta modelada' },
        { id: 'item-4', order_id: 'ord-1001', item_name: 'Trufas Simples M', category: 'Doces Tradicionais', sector: 'confeitaria', quantity: 10, unit_price: 6.0, cost: 2.0, produced_quantity: 10, separated_quantity: 10, notes: 'Chocolate meio amargo' },
        { id: 'item-5', order_id: 'ord-1001', item_name: 'Trufas M 3D', category: 'Doces Personalizados', sector: 'confeitaria', quantity: 10, unit_price: 11.0, cost: 4.0, produced_quantity: 0, separated_quantity: 0, notes: 'Tema borboletas' },
        { id: 'item-6', order_id: 'ord-1001', item_name: 'Cone Trufado', category: 'Doces Personalizados', sector: 'confeitaria', quantity: 10, unit_price: 10.0, cost: 4.0, produced_quantity: 10, separated_quantity: 0, notes: 'Cone crocante banhado' },
        { id: 'item-7', order_id: 'ord-1001', item_name: 'Cone Trufado 3D', category: 'Doces Personalizados', sector: 'confeitaria', quantity: 10, unit_price: 15.0, cost: 5.5, produced_quantity: 0, separated_quantity: 0, notes: 'Modelagem jardim' },
        { id: 'item-8', order_id: 'ord-1001', item_name: 'Bolo no Palito P', category: 'Doces Personalizados', sector: 'confeitaria', quantity: 10, unit_price: 9.5, cost: 3.5, produced_quantity: 0, separated_quantity: 0, notes: 'Banhado em chocolate branco' },
        { id: 'item-9', order_id: 'ord-1001', item_name: 'Bolo no Palito G', category: 'Doces Personalizados', sector: 'confeitaria', quantity: 10, unit_price: 12.0, cost: 4.5, produced_quantity: 0, separated_quantity: 0, notes: 'Personalizado tema' },
        { id: 'item-10', order_id: 'ord-1001', item_name: 'Maçã', category: 'Doces Personalizados', sector: 'confeitaria', quantity: 10, unit_price: 13.0, cost: 5.0, produced_quantity: 0, separated_quantity: 0, notes: 'Chocolate belga rosé' },
        { id: 'item-11', order_id: 'ord-1001', item_name: 'Porta-Retrato', category: 'Doces Personalizados', sector: 'confeitaria', quantity: 10, unit_price: 16.0, cost: 6.0, produced_quantity: 0, separated_quantity: 0, notes: 'Com nome Clara em relevo' },
        { id: 'item-12', order_id: 'ord-1001', item_name: 'Trufado', category: 'Doces Tradicionais', sector: 'confeitaria', quantity: 10, unit_price: 7.0, cost: 2.5, produced_quantity: 10, separated_quantity: 10, notes: 'Ninho com Nutella' },
        { id: 'item-13', order_id: 'ord-1001', item_name: 'Trufa Quadrada', category: 'Doces Personalizados', sector: 'confeitaria', quantity: 10, unit_price: 10.5, cost: 4.0, produced_quantity: 0, separated_quantity: 0, notes: 'Com aplique floral' },
      ],
      paperwork_demands: [
        {
          id: 'dem-1',
          order_id: 'ord-1001',
          title: 'Topo de Bolo em Camadas — Clara 5 Anos (Lívia)',
          element_type: 'topo_bolo',
          quantity: 1,
          produced_quantity: 1,
          separated_quantity: 1,
          paper_type: 'Color Plus 180g + Lamicote Dourado 250g',
          dimensions: 'Aprox. 18cm de largura',
          delivery_to_kitchen_time: '12:00',
          priority: 'normal',
          status: 'pronto_envio',
          assigned_to: 'Lívia',
          notes: 'Fazer topo em 3 camadas com borboletas 3D vazadas e nome Clara em lamicote dourado. Cores rosé e lavanda para combinar perfeitamente com o modelo do bolo.',
          art_urls: [
            'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80'
          ],
          cake_info: {
            cake_type: 'Bolo Decorado em Chantininho',
            weight_kg: 3.5,
            tier_count: 2,
            shape: 'Redondo 20cm + 15cm',
            frosting: 'Chantininho Rosé',
            name_and_age: 'Clara 5 Anos',
            model_photo: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
            instructions: 'Fazer topo em 3 camadas com borboletas 3D vazadas e nome Clara em lamicote dourado. Cores rosé e lavanda para combinar perfeitamente com o modelo do bolo.'
          }
        },
        {
          id: 'dem-2',
          order_id: 'ord-1001',
          title: 'Saias e Apliques para Cupcakes e Cones',
          element_type: 'apliques',
          quantity: 20,
          produced_quantity: 20,
          separated_quantity: 20,
          paper_type: 'Offset 180g impresso e laminado',
          delivery_to_kitchen_time: '12:00',
          priority: 'normal',
          status: 'kit_separado',
          assigned_to: 'Lívia',
          notes: '10 saias de cupcake + 10 apliques de borboleta para cones'
        }
      ]
    }
  ];

  localStorage.setItem(DEV_STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function saveDevOrders(orders: Order[]) {
  localStorage.setItem(DEV_STORAGE_KEY, JSON.stringify(orders));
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

      if (cakes && cakes.length > 0) {
        const cakesToInsert = cakes.map((c) => ({
          ...c,
          order_id: orderId,
        }));
        await supabase.from('cakes').insert(cakesToInsert);
      }

      if (items && items.length > 0) {
        const itemsToInsert = items.map((i) => ({
          ...i,
          order_id: orderId,
        }));
        await supabase.from('order_items').insert(itemsToInsert);
      }

      try {
        await supabase.rpc('sync_paperwork_demands_for_order', { p_order_id: orderId });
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

      if (cakes) {
        await supabase.from('cakes').delete().eq('order_id', id);
        if (cakes.length > 0) {
          const cakesToInsert = cakes.map((c) => ({
            ...c,
            order_id: id,
          }));
          await supabase.from('cakes').insert(cakesToInsert);
        }
      }

      if (items) {
        await supabase.from('order_items').delete().eq('order_id', id);
        if (items.length > 0) {
          const itemsToInsert = items.map((i) => ({
            ...i,
            order_id: id,
          }));
          await supabase.from('order_items').insert(itemsToInsert);
        }
      }

      try {
        await supabase.rpc('sync_paperwork_demands_for_order', { p_order_id: id });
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
};
