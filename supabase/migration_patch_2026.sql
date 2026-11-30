-- ==============================================================================
-- DOCE ENCANTO — Script de Migração Consolidado para o Supabase SQL Editor
-- Aplica: Correções de Permissões, Novas Tabelas, Atualização de Preços e Limpeza
-- ==============================================================================

-- 1. PERMISSÕES E DEMANDAS AVULSAS NA PAPELARIA
-- Permitir que order_id seja nulo (demandas avulsas criadas diretamente pela Lívia ou Nathalia)
ALTER TABLE public.paperwork_demands 
    ALTER COLUMN order_id DROP NOT NULL;

-- Adicionar colunas para suporte a cliente e tema avulsos, cake_info e checklist manual
ALTER TABLE public.paperwork_demands 
    ADD COLUMN IF NOT EXISTS standalone_client TEXT,
    ADD COLUMN IF NOT EXISTS standalone_theme TEXT,
    ADD COLUMN IF NOT EXISTS cake_info JSONB DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS checklist JSONB DEFAULT '[]'::jsonb;

-- Garantir que as políticas RLS permitam criação, edição e exclusão de demandas por admin e papelaria
DROP POLICY IF EXISTS "Paperwork demands viewable and modifiable by authenticated" ON public.paperwork_demands;
CREATE POLICY "Paperwork demands viewable and modifiable by authenticated"
    ON public.paperwork_demands FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- 2. LIMPEZA DEFINITIVA DE CLIENTES / PEDIDOS FICTÍCIOS NO BANCO
-- Remove quaisquer resquícios de pedidos de teste (Mariana Silveira, ord-1001, etc.)
DELETE FROM public.paperwork_demands 
WHERE order_id IN (
    SELECT id FROM public.orders 
    WHERE customer_name ILIKE '%Mariana Silveira%' 
       OR order_number = '1001' 
       OR order_number = 'ord-1001'
       OR birthday_person ILIKE '%Clara Silveira%'
);

DELETE FROM public.order_items 
WHERE order_id IN (
    SELECT id FROM public.orders 
    WHERE customer_name ILIKE '%Mariana Silveira%' 
       OR order_number = '1001' 
       OR order_number = 'ord-1001'
       OR birthday_person ILIKE '%Clara Silveira%'
);

DELETE FROM public.cakes 
WHERE order_id IN (
    SELECT id FROM public.orders 
    WHERE customer_name ILIKE '%Mariana Silveira%' 
       OR order_number = '1001' 
       OR order_number = 'ord-1001'
       OR birthday_person ILIKE '%Clara Silveira%'
);

DELETE FROM public.order_payments 
WHERE order_id IN (
    SELECT id FROM public.orders 
    WHERE customer_name ILIKE '%Mariana Silveira%' 
       OR order_number = '1001' 
       OR order_number = 'ord-1001'
       OR birthday_person ILIKE '%Clara Silveira%'
);

DELETE FROM public.orders 
WHERE customer_name ILIKE '%Mariana Silveira%' 
   OR order_number = '1001' 
   OR order_number = 'ord-1001'
   OR birthday_person ILIKE '%Clara Silveira%';

-- 3. ATUALIZAÇÃO DOS PREÇOS DOS 13 DOCES DA CONFEITARIA
UPDATE public.products SET price = 11.00 WHERE name = 'Pirulitos' OR id = '11111111-1111-1111-1111-000000000001';
UPDATE public.products SET price = 12.00 WHERE name = 'Cupcake Simples' OR id = '11111111-1111-1111-1111-000000000002';
UPDATE public.products SET price = 15.00 WHERE name = 'Cupcake 3D' OR id = '11111111-1111-1111-1111-000000000003';
UPDATE public.products SET price = 7.50  WHERE name = 'Trufas Simples M' OR id = '11111111-1111-1111-1111-000000000004';
UPDATE public.products SET price = 15.00 WHERE name = 'Trufas M 3D' OR id = '11111111-1111-1111-1111-000000000005';
UPDATE public.products SET price = 15.00 WHERE name = 'Cone Trufado' OR id = '11111111-1111-1111-1111-000000000006';
UPDATE public.products SET price = 18.00 WHERE name = 'Cone Trufado 3D' OR id = '11111111-1111-1111-1111-000000000007';
UPDATE public.products SET price = 11.00 WHERE name = 'Bolo no Palito P' OR id = '11111111-1111-1111-1111-000000000008';
UPDATE public.products SET price = 13.00 WHERE name = 'Bolo no Palito G' OR id = '11111111-1111-1111-1111-000000000009';
UPDATE public.products SET price = 15.00 WHERE name = 'Maçã' OR id = '11111111-1111-1111-1111-000000000010';
UPDATE public.products SET price = 15.00 WHERE name = 'Porta-Retrato' OR id = '11111111-1111-1111-1111-000000000011';
UPDATE public.products SET price = 9.00  WHERE name = 'Trufado' OR id = '11111111-1111-1111-1111-000000000012';
UPDATE public.products SET price = 9.00  WHERE name = 'Trufa Quadrada' OR id = '11111111-1111-1111-1111-000000000013';

-- 4. NOVA TABELA: CONTROLE DE MATERIAIS GASTOS (CONFEITARIA E PAPELARIA)
CREATE TABLE IF NOT EXISTS public.material_expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sector VARCHAR(30) NOT NULL CHECK (sector IN ('confeitaria', 'papelaria')),
    material_name TEXT NOT NULL,
    quantity NUMERIC(10, 2) NOT NULL DEFAULT 1.00,
    unit VARCHAR(50) NOT NULL DEFAULT 'un',
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

CREATE INDEX IF NOT EXISTS idx_material_expenses_sector ON public.material_expenses(sector);
CREATE INDEX IF NOT EXISTS idx_material_expenses_date ON public.material_expenses(expense_date);

-- Habilitar RLS
ALTER TABLE public.material_expenses ENABLE ROW LEVEL SECURITY;

-- Políticas de Acesso
DROP POLICY IF EXISTS "Material expenses viewable by authorized role" ON public.material_expenses;
CREATE POLICY "Material expenses viewable by authorized role"
    ON public.material_expenses FOR SELECT
    TO authenticated
    USING (
        public.get_current_role() = 'admin' OR
        (public.get_current_role() = 'papelaria' AND sector = 'papelaria')
    );

DROP POLICY IF EXISTS "Material expenses insertable by authorized role" ON public.material_expenses;
CREATE POLICY "Material expenses insertable by authorized role"
    ON public.material_expenses FOR INSERT
    TO authenticated
    WITH CHECK (
        public.get_current_role() = 'admin' OR
        (public.get_current_role() = 'papelaria' AND sector = 'papelaria')
    );

DROP POLICY IF EXISTS "Material expenses updatable by authorized role" ON public.material_expenses;
CREATE POLICY "Material expenses updatable by authorized role"
    ON public.material_expenses FOR UPDATE
    TO authenticated
    USING (
        public.get_current_role() = 'admin' OR
        (public.get_current_role() = 'papelaria' AND sector = 'papelaria')
    );

DROP POLICY IF EXISTS "Material expenses deletable by authorized role" ON public.material_expenses;
CREATE POLICY "Material expenses deletable by authorized role"
    ON public.material_expenses FOR DELETE
    TO authenticated
    USING (
        public.get_current_role() = 'admin' OR
        (public.get_current_role() = 'papelaria' AND sector = 'papelaria')
    );

-- Fim do script de migração
