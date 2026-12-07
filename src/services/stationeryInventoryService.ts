import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { StationeryMaterial } from '../types';
import { materialExpenseService } from './materialExpenseService';
import { logActivity } from './activityLogService';

const DEV_MATERIALS_KEY = 'doce_encanto_stationery_materials';

export const DEFAULT_STATIONERY_CATALOG: Omit<StationeryMaterial, 'created_at' | 'updated_at'>[] = [
  {
    id: '33333333-3333-3333-3333-000000000001',
    name: 'Papel Color Plus 180g',
    category: 'Papéis',
    unit: 'pct',
    stock_quantity: 0,
    min_quantity: 2,
    reorder_quantity: 5,
    purchased_quantity: 0,
    last_unit_price: 0,
    total_spent: 0,
    is_active: true,
  },
  {
    id: '33333333-3333-3333-3333-000000000002',
    name: 'Fita Adesiva',
    category: 'Adesivos & Fitas',
    unit: 'rolo',
    stock_quantity: 0,
    min_quantity: 2,
    reorder_quantity: 4,
    purchased_quantity: 0,
    last_unit_price: 0,
    total_spent: 0,
    is_active: true,
  },
  {
    id: '33333333-3333-3333-3333-000000000003',
    name: 'Bases de Corte',
    category: 'Corte & Plotter',
    unit: 'un',
    stock_quantity: 0,
    min_quantity: 1,
    reorder_quantity: 2,
    purchased_quantity: 0,
    last_unit_price: 0,
    total_spent: 0,
    is_active: true,
  },
  {
    id: '33333333-3333-3333-3333-000000000004',
    name: 'Papel Fotográfico 180g',
    category: 'Papéis',
    unit: 'pct',
    stock_quantity: 0,
    min_quantity: 2,
    reorder_quantity: 5,
    purchased_quantity: 0,
    last_unit_price: 0,
    total_spent: 0,
    is_active: true,
  },
  {
    id: '33333333-3333-3333-3333-000000000005',
    name: 'Papel Lamicote 230g',
    category: 'Papéis',
    unit: 'pct',
    stock_quantity: 0,
    min_quantity: 2,
    reorder_quantity: 4,
    purchased_quantity: 0,
    last_unit_price: 0,
    total_spent: 0,
    is_active: true,
  },
  {
    id: '33333333-3333-3333-3333-000000000006',
    name: 'Lâmina CAMEO 5 Nativa',
    category: 'Corte & Plotter',
    unit: 'un',
    stock_quantity: 0,
    min_quantity: 1,
    reorder_quantity: 2,
    purchased_quantity: 0,
    last_unit_price: 0,
    total_spent: 0,
    is_active: true,
  },
  {
    id: '33333333-3333-3333-3333-000000000007',
    name: 'Tinta Epson Magenta',
    category: 'Tintas & Impressão',
    unit: 'frasco',
    stock_quantity: 0,
    min_quantity: 1,
    reorder_quantity: 2,
    purchased_quantity: 0,
    last_unit_price: 0,
    total_spent: 0,
    is_active: true,
  },
  {
    id: '33333333-3333-3333-3333-000000000008',
    name: 'Tinta Epson Yellow',
    category: 'Tintas & Impressão',
    unit: 'frasco',
    stock_quantity: 0,
    min_quantity: 1,
    reorder_quantity: 2,
    purchased_quantity: 0,
    last_unit_price: 0,
    total_spent: 0,
    is_active: true,
  },
  {
    id: '33333333-3333-3333-3333-000000000009',
    name: 'Tinta Epson Azul',
    category: 'Tintas & Impressão',
    unit: 'frasco',
    stock_quantity: 0,
    min_quantity: 1,
    reorder_quantity: 2,
    purchased_quantity: 0,
    last_unit_price: 0,
    total_spent: 0,
    is_active: true,
  },
  {
    id: '33333333-3333-3333-3333-000000000010',
    name: 'Tinta Epson Preta',
    category: 'Tintas & Impressão',
    unit: 'frasco',
    stock_quantity: 0,
    min_quantity: 1,
    reorder_quantity: 2,
    purchased_quantity: 0,
    last_unit_price: 0,
    total_spent: 0,
    is_active: true,
  },
];

function getLocalMaterials(): StationeryMaterial[] {
  try {
    const raw = localStorage.getItem(DEV_MATERIALS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  const seeded = DEFAULT_STATIONERY_CATALOG.map((item) => ({
    ...item,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }));
  saveLocalMaterials(seeded);
  return seeded;
}

function saveLocalMaterials(materials: StationeryMaterial[]): void {
  try {
    localStorage.setItem(DEV_MATERIALS_KEY, JSON.stringify(materials));
  } catch (err) {
    console.error('Erro ao salvar catálogo de papelaria no localStorage:', err);
  }
}

function isMissingTableError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('stationery_materials') && (msg.includes('does not exist') || msg.includes('schema cache'))
  );
}

export const stationeryInventoryService = {
  async getMaterials(): Promise<{ data: StationeryMaterial[]; error?: string; needsTableSetup?: boolean }> {
    if (!isSupabaseConfigured) {
      return { data: getLocalMaterials() };
    }

    try {
      const { data, error } = await supabase
        .from('stationery_materials')
        .select('*')
        .eq('is_active', true)
        .order('category', { ascending: true })
        .order('name', { ascending: true });

      if (error) {
        if (isMissingTableError(error)) {
          return { data: getLocalMaterials(), needsTableSetup: true };
        }
        return { data: [], error: error.message };
      }

      // Se a tabela existe mas ainda está vazia, garante o catálogo inicial dos 10 itens
      if (!data || data.length === 0) {
        const { data: seeded, error: seedError } = await supabase
          .from('stationery_materials')
          .upsert(DEFAULT_STATIONERY_CATALOG, { onConflict: 'id' })
          .select('*')
          .order('category', { ascending: true })
          .order('name', { ascending: true });

        if (!seedError && seeded) {
          return { data: seeded as StationeryMaterial[] };
        }
      }

      return { data: (data as StationeryMaterial[]) || [] };
    } catch (err: any) {
      return { data: [], error: err?.message || 'Erro ao carregar catálogo de reposição.' };
    }
  },

  async createMaterial(
    material: Omit<StationeryMaterial, 'id' | 'created_at' | 'updated_at'>,
    userProfile?: { id: string; name: string }
  ): Promise<{ data: StationeryMaterial | null; error?: string; needsTableSetup?: boolean }> {
    if (!isSupabaseConfigured) {
      const current = getLocalMaterials();
      const created: StationeryMaterial = {
        ...material,
        id: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      current.push(created);
      saveLocalMaterials(current);
      return { data: created };
    }

    try {
      const { data, error } = await supabase
        .from('stationery_materials')
        .insert(material)
        .select('*')
        .single();

      if (error) {
        if (isMissingTableError(error)) {
          const current = getLocalMaterials();
          const created: StationeryMaterial = {
            ...material,
            id: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          current.push(created);
          saveLocalMaterials(current);
          return { data: created, needsTableSetup: true };
        }
        return { data: null, error: error.message };
      }

      if (userProfile && data) {
        await logActivity({
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'PAPELARIA_CATALOGO_CRIADO',
          details: `Material adicionado ao catálogo: ${data.name}`,
        });
      }

      return { data: data as StationeryMaterial };
    } catch (err: any) {
      return { data: null, error: err?.message };
    }
  },

  async updateMaterial(
    id: string,
    updates: Partial<StationeryMaterial>,
    userProfile?: { id: string; name: string }
  ): Promise<{ data: StationeryMaterial | null; error?: string; needsTableSetup?: boolean }> {
    if (!isSupabaseConfigured) {
      const current = getLocalMaterials();
      const idx = current.findIndex((m) => m.id === id);
      if (idx === -1) return { data: null, error: 'Material não encontrado.' };
      current[idx] = { ...current[idx], ...updates, updated_at: new Date().toISOString() };
      saveLocalMaterials(current);
      return { data: current[idx] };
    }

    try {
      const { id: _id, created_at: _c, ...cleanUpdates } = updates as any;
      const { data, error } = await supabase
        .from('stationery_materials')
        .update({
          ...cleanUpdates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('*')
        .single();

      if (error) {
        if (isMissingTableError(error)) {
          const current = getLocalMaterials();
          const idx = current.findIndex((m) => m.id === id);
          if (idx !== -1) {
            current[idx] = { ...current[idx], ...cleanUpdates, updated_at: new Date().toISOString() };
            saveLocalMaterials(current);
            return { data: current[idx], needsTableSetup: true };
          }
        }
        return { data: null, error: error.message };
      }

      if (userProfile && data) {
        await logActivity({
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'PAPELARIA_CATALOGO_ATUALIZADO',
          details: `Estoque/material atualizado: ${data.name} (estoque: ${data.stock_quantity} ${data.unit})`,
        });
      }

      return { data: data as StationeryMaterial };
    } catch (err: any) {
      return { data: null, error: err?.message };
    }
  },

  async deleteMaterial(id: string): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      const filtered = getLocalMaterials().filter((m) => m.id !== id);
      saveLocalMaterials(filtered);
      return { success: true };
    }

    try {
      const { error } = await supabase.from('stationery_materials').delete().eq('id', id);
      if (error) {
        if (isMissingTableError(error)) {
          const filtered = getLocalMaterials().filter((m) => m.id !== id);
          saveLocalMaterials(filtered);
          return { success: true };
        }
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message };
    }
  },

  // Registra uma compra de material de papelaria e opcionalmente soma ao estoque do item no catálogo
  async registerPurchase(params: {
    material?: StationeryMaterial;
    materialName: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    totalAmount: number;
    purchaseDate: string;
    notes?: string;
    addToStock: boolean;
    userProfile?: { id: string; name: string };
  }): Promise<{ success: boolean; error?: string }> {
    const expenseRes = await materialExpenseService.createExpense(
      {
        sector: 'papelaria',
        material_name: params.materialName,
        quantity: params.quantity,
        unit: params.unit,
        unit_price: params.unitPrice,
        total_amount: params.totalAmount,
        expense_date: params.purchaseDate,
        notes: params.notes,
      },
      params.userProfile
    );

    if (expenseRes.error) {
      return { success: false, error: expenseRes.error };
    }

    if (params.material) {
      const newStock = params.addToStock
        ? Number(params.material.stock_quantity || 0) + Number(params.quantity || 0)
        : Number(params.material.stock_quantity || 0);
      const newPurchased = Number(params.material.purchased_quantity || 0) + Number(params.quantity || 0);
      const newSpent = Number(params.material.total_spent || 0) + Number(params.totalAmount || 0);

      await this.updateMaterial(
        params.material.id,
        {
          stock_quantity: Number(newStock.toFixed(2)),
          purchased_quantity: Number(newPurchased.toFixed(2)),
          total_spent: Number(newSpent.toFixed(2)),
          last_unit_price: params.unitPrice > 0 ? params.unitPrice : params.material.last_unit_price,
          last_purchase_date: params.purchaseDate,
        },
        params.userProfile
      );
    }

    return { success: true };
  },
};
