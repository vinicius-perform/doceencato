import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { MaterialExpense } from '../types';
import { logActivity } from './activityLogService';

const DEV_STORAGE_KEY = 'doce_encanto_material_expenses';

function getDevExpenses(): MaterialExpense[] {
  try {
    const raw = localStorage.getItem(DEV_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function saveDevExpenses(expenses: MaterialExpense[]): void {
  try {
    localStorage.setItem(DEV_STORAGE_KEY, JSON.stringify(expenses));
  } catch (err) {
    console.error('Erro ao salvar gastos no localStorage:', err);
  }
}

export const materialExpenseService = {
  // Fetch material expenses with optional filters
  async getExpenses(filters?: {
    sector?: 'confeitaria' | 'papelaria' | 'todos';
    month?: string; // Format 'YYYY-MM'
    startDate?: string;
    endDate?: string;
    search?: string;
  }): Promise<{ data: MaterialExpense[]; error?: string }> {
    if (!isSupabaseConfigured) {
      let expenses = getDevExpenses();

      if (filters?.sector && filters.sector !== 'todos') {
        expenses = expenses.filter((e) => e.sector === filters.sector);
      }

      if (filters?.month) {
        expenses = expenses.filter((e) => e.expense_date.startsWith(filters.month!));
      }

      if (filters?.startDate) {
        expenses = expenses.filter((e) => e.expense_date >= filters.startDate!);
      }

      if (filters?.endDate) {
        expenses = expenses.filter((e) => e.expense_date <= filters.endDate!);
      }

      if (filters?.search) {
        const term = filters.search.toLowerCase();
        expenses = expenses.filter(
          (e) =>
            e.material_name.toLowerCase().includes(term) ||
            (e.notes && e.notes.toLowerCase().includes(term))
        );
      }

      // Order by expense_date descending
      expenses.sort((a, b) => b.expense_date.localeCompare(a.expense_date));
      return { data: expenses };
    }

    try {
      let query = supabase
        .from('material_expenses')
        .select('*')
        .order('expense_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (filters?.sector && filters.sector !== 'todos') {
        query = query.eq('sector', filters.sector);
      }

      if (filters?.month) {
        const start = `${filters.month}-01`;
        const end = `${filters.month}-31`;
        query = query.gte('expense_date', start).lte('expense_date', end);
      }

      if (filters?.startDate) {
        query = query.gte('expense_date', filters.startDate);
      }

      if (filters?.endDate) {
        query = query.lte('expense_date', filters.endDate);
      }

      if (filters?.search) {
        query = query.ilike('material_name', `%${filters.search}%`);
      }

      const { data, error } = await query;
      if (error) {
        return { data: [], error: error.message };
      }

      return { data: (data as MaterialExpense[]) || [] };
    } catch (err: any) {
      return { data: [], error: err.message };
    }
  },

  // Create a new expense
  async createExpense(
    expense: Omit<MaterialExpense, 'id'>,
    userProfile?: { id: string; name: string }
  ): Promise<{ data: MaterialExpense | null; error?: string }> {
    const newId = `exp-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    const fullExpense: MaterialExpense = {
      ...expense,
      id: newId,
      created_by: userProfile?.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (!isSupabaseConfigured) {
      const current = getDevExpenses();
      current.unshift(fullExpense);
      saveDevExpenses(current);
      return { data: fullExpense };
    }

    try {
      const { data, error } = await supabase
        .from('material_expenses')
        .insert({
          sector: expense.sector,
          material_name: expense.material_name,
          quantity: expense.quantity,
          unit: expense.unit,
          unit_price: expense.unit_price,
          total_amount: expense.total_amount,
          expense_date: expense.expense_date,
          notes: expense.notes,
          created_by: userProfile?.id,
        })
        .select()
        .single();

      if (error) {
        return { data: null, error: error.message };
      }

      if (userProfile && data) {
        await logActivity({
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'GASTO_MATERIAL_CRIADO',
          details: `Gasto de material registrado [${data.sector}]: ${data.material_name} - R$ ${data.total_amount.toFixed(2)}`,
        });
      }

      return { data: data as MaterialExpense };
    } catch (err: any) {
      return { data: null, error: err.message };
    }
  },

  // Update an existing expense
  async updateExpense(
    id: string,
    updates: Partial<MaterialExpense>,
    userProfile?: { id: string; name: string }
  ): Promise<{ data: MaterialExpense | null; error?: string }> {
    if (!isSupabaseConfigured) {
      const current = getDevExpenses();
      const index = current.findIndex((e) => e.id === id);
      if (index === -1) return { data: null, error: 'Registro de gasto não encontrado.' };

      current[index] = {
        ...current[index],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      saveDevExpenses(current);
      return { data: current[index] };
    }

    try {
      const { data, error } = await supabase
        .from('material_expenses')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) return { data: null, error: error.message };

      if (userProfile && data) {
        await logActivity({
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'GASTO_MATERIAL_ATUALIZADO',
          details: `Gasto de material atualizado: ${data.material_name} - R$ ${data.total_amount.toFixed(2)}`,
        });
      }

      return { data: data as MaterialExpense };
    } catch (err: any) {
      return { data: null, error: err.message };
    }
  },

  // Delete an expense
  async deleteExpense(
    id: string,
    userProfile?: { id: string; name: string }
  ): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured) {
      const current = getDevExpenses();
      const filtered = current.filter((e) => e.id !== id);
      saveDevExpenses(filtered);
      return { success: true };
    }

    try {
      const { error } = await supabase.from('material_expenses').delete().eq('id', id);
      if (error) return { success: false, error: error.message };

      if (userProfile) {
        await logActivity({
          user_id: userProfile.id,
          user_name: userProfile.name,
          action: 'GASTO_MATERIAL_EXCLUIDO',
          details: `Registro de gasto ${id} excluído`,
        });
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },
};
