-- ==============================================================================
-- DOCE ENCANTO — Catálogo, Estoque e Reposição de Materiais da Papelaria
-- Execute este script no SQL Editor do Supabase.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.stationery_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Papéis',
    unit TEXT NOT NULL DEFAULT 'un',
    stock_quantity NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    min_quantity NUMERIC(10, 2) NOT NULL DEFAULT 1.00,
    reorder_quantity NUMERIC(10, 2) NOT NULL DEFAULT 1.00,
    purchased_quantity NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    last_unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_spent NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    last_purchase_date DATE,
    notes TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

CREATE INDEX IF NOT EXISTS idx_stationery_materials_name ON public.stationery_materials(name);
CREATE INDEX IF NOT EXISTS idx_stationery_materials_category ON public.stationery_materials(category);

ALTER TABLE public.stationery_materials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Stationery materials viewable by authorized role" ON public.stationery_materials;
CREATE POLICY "Stationery materials viewable by authorized role"
    ON public.stationery_materials FOR SELECT
    TO authenticated
    USING (public.get_current_role() IN ('admin', 'papelaria'));

DROP POLICY IF EXISTS "Stationery materials insertable by authorized role" ON public.stationery_materials;
CREATE POLICY "Stationery materials insertable by authorized role"
    ON public.stationery_materials FOR INSERT
    TO authenticated
    WITH CHECK (public.get_current_role() IN ('admin', 'papelaria'));

DROP POLICY IF EXISTS "Stationery materials updatable by authorized role" ON public.stationery_materials;
CREATE POLICY "Stationery materials updatable by authorized role"
    ON public.stationery_materials FOR UPDATE
    TO authenticated
    USING (public.get_current_role() IN ('admin', 'papelaria'))
    WITH CHECK (public.get_current_role() IN ('admin', 'papelaria'));

DROP POLICY IF EXISTS "Stationery materials deletable by authorized role" ON public.stationery_materials;
CREATE POLICY "Stationery materials deletable by authorized role"
    ON public.stationery_materials FOR DELETE
    TO authenticated
    USING (public.get_current_role() IN ('admin', 'papelaria'));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.stationery_materials TO authenticated;

-- Catálogo inicial dos 10 materiais essenciais de reposição da Papelaria
INSERT INTO public.stationery_materials (id, name, category, unit, stock_quantity, min_quantity, reorder_quantity, purchased_quantity, last_unit_price, total_spent) VALUES
('33333333-3333-3333-3333-000000000001', 'Papel Color Plus 180g', 'Papéis', 'pct', 0, 2, 5, 0, 0, 0),
('33333333-3333-3333-3333-000000000002', 'Fita Adesiva', 'Adesivos & Fitas', 'rolo', 0, 2, 4, 0, 0, 0),
('33333333-3333-3333-3333-000000000003', 'Bases de Corte', 'Corte & Plotter', 'un', 0, 1, 2, 0, 0, 0),
('33333333-3333-3333-3333-000000000004', 'Papel Fotográfico 180g', 'Papéis', 'pct', 0, 2, 5, 0, 0, 0),
('33333333-3333-3333-3333-000000000005', 'Papel Lamicote 230g', 'Papéis', 'pct', 0, 2, 4, 0, 0, 0),
('33333333-3333-3333-3333-000000000006', 'Lâmina CAMEO 5 Nativa', 'Corte & Plotter', 'un', 0, 1, 2, 0, 0, 0),
('33333333-3333-3333-3333-000000000007', 'Tinta Epson Magenta', 'Tintas & Impressão', 'frasco', 0, 1, 2, 0, 0, 0),
('33333333-3333-3333-3333-000000000008', 'Tinta Epson Yellow', 'Tintas & Impressão', 'frasco', 0, 1, 2, 0, 0, 0),
('33333333-3333-3333-3333-000000000009', 'Tinta Epson Azul', 'Tintas & Impressão', 'frasco', 0, 1, 2, 0, 0, 0),
('33333333-3333-3333-3333-000000000010', 'Tinta Epson Preta', 'Tintas & Impressão', 'frasco', 0, 1, 2, 0, 0, 0)
ON CONFLICT (id) DO NOTHING;
