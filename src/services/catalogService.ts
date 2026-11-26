import { supabase } from '../lib/supabase';
import { Product, Kit, ProductPaperworkDependency } from '../types';

export const catalogService = {
  // Fetch all products
  async getProducts(onlyActive: boolean = false): Promise<Product[]> {
    try {
      let query = supabase
        .from('products')
        .select(`
          *,
          paperwork_dependencies:product_paperwork_dependencies (*)
        `)
        .order('category', { ascending: true })
        .order('name', { ascending: true });

      if (onlyActive) {
        query = query.eq('is_active', true);
      }

      const { data, error } = await query;
      if (error) {
        console.error('Erro ao buscar produtos:', error);
        return [];
      }
      return (data as Product[]) || [];
    } catch (err) {
      console.error('Erro no catálogo de produtos:', err);
      return [];
    }
  },

  // Save product (create or update)
  async saveProduct(product: Partial<Product>): Promise<{ data: Product | null; error?: string }> {
    try {
      const { paperwork_dependencies, ...productData } = product;

      let savedProduct: Product;

      if (product.id) {
        const { data, error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', product.id)
          .select()
          .single();

        if (error) return { data: null, error: error.message };
        savedProduct = data;
      } else {
        const { data, error } = await supabase
          .from('products')
          .insert(productData)
          .select()
          .single();

        if (error) return { data: null, error: error.message };
        savedProduct = data;
      }

      // Handle dependencies if provided
      if (paperwork_dependencies && savedProduct.id) {
        await supabase
          .from('product_paperwork_dependencies')
          .delete()
          .eq('product_id', savedProduct.id);

        if (paperwork_dependencies.length > 0) {
          const depsToInsert = paperwork_dependencies.map((d) => ({
            product_id: savedProduct.id,
            element_name: d.element_name,
            quantity_multiplier: d.quantity_multiplier || 1,
            paper_type: d.paper_type,
            dimensions: d.dimensions,
            notes: d.notes,
          }));
          await supabase.from('product_paperwork_dependencies').insert(depsToInsert);
        }
      }

      return { data: savedProduct };
    } catch (err: any) {
      return { data: null, error: err.message };
    }
  },

  // Fetch all kits with compositions
  async getKits(onlyActive: boolean = false): Promise<Kit[]> {
    try {
      let query = supabase
        .from('kits')
        .select(`
          *,
          kit_items (
            *,
            product:products (*)
          )
        `)
        .order('item_count', { ascending: true });

      if (onlyActive) {
        query = query.eq('is_active', true);
      }

      const { data, error } = await query;
      if (error) {
        console.error('Erro ao buscar kits:', error);
        return [];
      }
      return (data as Kit[]) || [];
    } catch (err) {
      console.error('Erro no catálogo de kits:', err);
      return [];
    }
  },

  // Save kit (create or update)
  async saveKit(kit: Partial<Kit>, items: { product_id: string; default_quantity: number }[]): Promise<{ data: Kit | null; error?: string }> {
    try {
      const { kit_items, ...kitData } = kit;
      let savedKit: Kit;

      if (kit.id) {
        const { data, error } = await supabase
          .from('kits')
          .update(kitData)
          .eq('id', kit.id)
          .select()
          .single();

        if (error) return { data: null, error: error.message };
        savedKit = data;
      } else {
        const { data, error } = await supabase
          .from('kits')
          .insert(kitData)
          .select()
          .single();

        if (error) return { data: null, error: error.message };
        savedKit = data;
      }

      // Update composition items
      if (savedKit.id) {
        await supabase.from('kit_items').delete().eq('kit_id', savedKit.id);

        if (items.length > 0) {
          const itemsToInsert = items.map((i) => ({
            kit_id: savedKit.id,
            product_id: i.product_id,
            default_quantity: i.default_quantity,
          }));
          await supabase.from('kit_items').insert(itemsToInsert);
        }
      }

      return { data: savedKit };
    } catch (err: any) {
      return { data: null, error: err.message };
    }
  },
};
