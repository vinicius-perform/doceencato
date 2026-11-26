import { supabase } from '../lib/supabase';
import { OrderPayment, Expense } from '../types';

export const financeService = {
  // Get all payments for an order
  async getOrderPayments(orderId: string): Promise<OrderPayment[]> {
    try {
      const { data, error } = await supabase
        .from('order_payments')
        .select('*')
        .eq('order_id', orderId)
        .order('payment_date', { ascending: false });

      if (error) return [];
      return (data as OrderPayment[]) || [];
    } catch {
      return [];
    }
  },

  // Add new payment
  async addPayment(payment: Partial<OrderPayment>): Promise<{ data: OrderPayment | null; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('order_payments')
        .insert(payment)
        .select()
        .single();

      if (error) return { data: null, error: error.message };
      return { data };
    } catch (err: any) {
      return { data: null, error: err.message };
    }
  },

  // Get expenses
  async getExpenses(filters?: { startDate?: string; endDate?: string }): Promise<Expense[]> {
    try {
      let query = supabase.from('expenses').select('*').order('expense_date', { ascending: false });
      if (filters?.startDate) query = query.gte('expense_date', filters.startDate);
      if (filters?.endDate) query = query.lte('expense_date', filters.endDate);

      const { data, error } = await query;
      if (error) return [];
      return (data as Expense[]) || [];
    } catch {
      return [];
    }
  },

  // Add new expense
  async addExpense(expense: Partial<Expense>): Promise<{ data: Expense | null; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('expenses')
        .insert(expense)
        .select()
        .single();

      if (error) return { data: null, error: error.message };
      return { data };
    } catch (err: any) {
      return { data: null, error: err.message };
    }
  },

  // Calculate overall financial overview
  async getFinancialOverview(startDate?: string, endDate?: string): Promise<{
    totalContracted: number;
    totalReceived: number;
    pendingToReceive: number;
    totalExpenses: number;
    estimatedProfit: number;
    hasIncompleteCosts: boolean;
  }> {
    try {
      let ordersQuery = supabase
        .from('orders')
        .select('id, total_amount, discount_amount, delivery_fee')
        .eq('is_archived', false);

      let paymentsQuery = supabase
        .from('order_payments')
        .select('amount, status');

      let expensesQuery = supabase
        .from('expenses')
        .select('amount');

      if (startDate) {
        ordersQuery = ordersQuery.gte('event_date', startDate);
        paymentsQuery = paymentsQuery.gte('payment_date', startDate);
        expensesQuery = expensesQuery.gte('expense_date', startDate);
      }
      if (endDate) {
        ordersQuery = ordersQuery.lte('event_date', endDate);
        paymentsQuery = paymentsQuery.lte('payment_date', endDate);
        expensesQuery = expensesQuery.lte('expense_date', endDate);
      }

      const [ordersRes, paymentsRes, expensesRes] = await Promise.all([
        ordersQuery,
        paymentsQuery,
        expensesQuery,
      ]);

      const orders = ordersRes.data || [];
      const payments = paymentsRes.data || [];
      const expenses = expensesRes.data || [];

      const totalContracted = orders.reduce((sum, o) => {
        const total = (o.total_amount || 0) - (o.discount_amount || 0) + (o.delivery_fee || 0);
        return sum + total;
      }, 0);

      const totalReceived = payments
        .filter((p) => p.status === 'confirmado')
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

      const pendingToReceive = Math.max(0, totalContracted - totalReceived);

      const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

      const estimatedProfit = totalContracted - totalExpenses;

      return {
        totalContracted,
        totalReceived,
        pendingToReceive,
        totalExpenses,
        estimatedProfit,
        hasIncompleteCosts: true, // Marked as estimate as instructed
      };
    } catch (err) {
      console.error('Erro ao calcular financeiro:', err);
      return {
        totalContracted: 0,
        totalReceived: 0,
        pendingToReceive: 0,
        totalExpenses: 0,
        estimatedProfit: 0,
        hasIncompleteCosts: true,
      };
    }
  },
};
