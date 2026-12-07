-- ==============================================================================
-- DOCE ENCANTO — GESTÃO & PRODUÇÃO
-- Database Schema & Row Level Security (RLS)
-- Target: PostgreSQL / Supabase
-- Timezone: America/Fortaleza
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUMS
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'confeitaria', 'papelaria');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE order_status AS ENUM (
        'pendente',
        'confirmado',
        'em_producao',
        'aguardando_material',
        'finalizado',
        'entregue',
        'atrasado',
        'cancelado'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE priority_level AS ENUM ('baixa', 'normal', 'alta', 'urgente');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE order_modality AS ENUM ('retirada', 'entrega');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE sector_type AS ENUM ('confeitaria', 'papelaria', 'ambos');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE paperwork_status AS ENUM (
        'aguardando_arte',
        'criando_arte',
        'aguardando_aprovacao',
        'arte_aprovada',
        'impressao',
        'corte',
        'montagem',
        'conferencia',
        'kit_separado',
        'pronto_envio',
        'enviado',
        'recebido_confeitaria'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. PROFILES TABLE (Linked with Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'confeitaria',
    phone TEXT,
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 4. SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_name TEXT NOT NULL DEFAULT 'Doce Encanto Confeitaria Artesanal',
    slogan TEXT NOT NULL DEFAULT 'Organização em cada detalhe.',
    logo_url TEXT,
    contact_phone TEXT,
    contact_email TEXT,
    business_hours JSONB DEFAULT '{"dias": "Segunda a Sábado", "horario": "08:00 às 18:00"}'::jsonb,
    internal_deadlines JSONB DEFAULT '{"papelaria_horas_antes": 24, "preparo_massa_horas_antes": 48}'::jsonb,
    notification_preferences JSONB DEFAULT '{"email": false, "in_app": true}'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 5. CUSTOMERS TABLE
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_name ON public.customers(name);

-- 6. PRODUCTS CATALOG TABLE
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    sector sector_type NOT NULL DEFAULT 'confeitaria',
    unit TEXT NOT NULL DEFAULT 'unidade',
    price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    cost NUMERIC(10, 2) DEFAULT 0.00,
    description TEXT,
    image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 7. PRODUCT PAPERWORK DEPENDENCIES (e.g. Cupcake -> 1 Saia de cupcake)
CREATE TABLE IF NOT EXISTS public.product_paperwork_dependencies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    element_name TEXT NOT NULL,
    quantity_multiplier NUMERIC(5, 2) NOT NULL DEFAULT 1.0,
    paper_type TEXT,
    dimensions TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 8. KITS TABLE
CREATE TABLE IF NOT EXISTS public.kits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    item_count INT NOT NULL DEFAULT 20,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    description TEXT,
    image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 9. KIT ITEMS TABLE (Composition)
CREATE TABLE IF NOT EXISTS public.kit_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    kit_id UUID NOT NULL REFERENCES public.kits(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    default_quantity INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 10. ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number TEXT UNIQUE NOT NULL,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    birthday_person TEXT NOT NULL,
    age INT,
    event_type TEXT DEFAULT 'Aniversário',
    theme TEXT NOT NULL,
    colors TEXT,
    event_date DATE NOT NULL,
    event_time TIME,
    pickup_date DATE,
    pickup_time TIME,
    dispatch_date DATE,
    dispatch_time TIME,
    estimated_arrival_time TIME,
    actual_dispatch_time TIME,
    actual_arrival_time TIME,
    delivery_address TEXT,
    modality order_modality NOT NULL DEFAULT 'retirada',
    assigned_to TEXT,
    sectors sector_type NOT NULL DEFAULT 'ambos',
    general_notes TEXT,
    reference_images TEXT[] DEFAULT '{}',
    priority priority_level NOT NULL DEFAULT 'normal',
    status order_status NOT NULL DEFAULT 'pendente',
    total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    discount_amount NUMERIC(10, 2) DEFAULT 0.00,
    delivery_fee NUMERIC(10, 2) DEFAULT 0.00,
    version INT NOT NULL DEFAULT 1,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);
CREATE INDEX IF NOT EXISTS idx_orders_event_date ON public.orders(event_date);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON public.orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_customer_name ON public.orders(customer_name);

-- 11. CAKES MODULE TABLE
CREATE TABLE IF NOT EXISTS public.cakes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    cake_type TEXT NOT NULL,
    weight_kg NUMERIC(6, 2) NOT NULL DEFAULT 1.00,
    quantity INT NOT NULL DEFAULT 1,
    tier_count INT NOT NULL DEFAULT 1,
    shape TEXT DEFAULT 'Redondo',
    batter TEXT NOT NULL,
    fillings TEXT NOT NULL,
    frosting TEXT NOT NULL,
    chantininho BOOLEAN DEFAULT FALSE,
    pasta_americana BOOLEAN DEFAULT FALSE,
    colors TEXT,
    decoration TEXT,
    modelings TEXT,
    name_and_age TEXT,
    cake_topper BOOLEAN DEFAULT FALSE,
    topper_notes TEXT,
    reference_images TEXT[] DEFAULT '{}',
    special_notes TEXT,
    production_start TIMESTAMPTZ,
    production_deadline TIMESTAMPTZ,
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    checklist JSONB DEFAULT '[
        {"id": "compra", "title": "Compra de ingredientes", "done": false},
        {"id": "massa", "title": "Preparo da massa", "done": false},
        {"id": "recheios", "title": "Preparo dos recheios", "done": false},
        {"id": "montagem", "title": "Montagem", "done": false},
        {"id": "blindagem", "title": "Blindagem", "done": false},
        {"id": "cobertura", "title": "Cobertura", "done": false},
        {"id": "decoracao", "title": "Decoração", "done": false},
        {"id": "topo", "title": "Aplicação do topo", "done": false},
        {"id": "conferencia", "title": "Conferência", "done": false},
        {"id": "embalagem", "title": "Embalagem", "done": false},
        {"id": "finalizacao", "title": "Finalização", "done": false}
    ]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 12. ORDER ITEMS TABLE (Products & Kits ordered)
CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    kit_id UUID REFERENCES public.kits(id) ON DELETE SET NULL,
    item_name TEXT NOT NULL,
    category TEXT,
    sector sector_type NOT NULL DEFAULT 'confeitaria',
    quantity INT NOT NULL DEFAULT 1,
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    cost NUMERIC(10, 2) DEFAULT 0.00,
    produced_quantity INT NOT NULL DEFAULT 0,
    separated_quantity INT NOT NULL DEFAULT 0,
    notes TEXT,
    custom_details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 13. PAPERWORK DEMANDS (Stationery Panel & Agenda)
CREATE TABLE IF NOT EXISTS public.paperwork_demands (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
    cake_id UUID REFERENCES public.cakes(id) ON DELETE CASCADE,
    order_item_id UUID REFERENCES public.order_items(id) ON DELETE CASCADE,
    standalone_client TEXT,
    standalone_theme TEXT,
    title TEXT NOT NULL,
    element_type TEXT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    produced_quantity INT NOT NULL DEFAULT 0,
    separated_quantity INT NOT NULL DEFAULT 0,
    dimensions TEXT,
    paper_type TEXT,
    colors TEXT,
    notes TEXT,
    art_urls TEXT[] DEFAULT '{}',
    cake_info JSONB DEFAULT '{}'::jsonb,
    checklist JSONB DEFAULT '[]'::jsonb,
    internal_deadline TIMESTAMPTZ,
    delivery_to_kitchen_time TIME,
    event_date DATE,
    priority priority_level NOT NULL DEFAULT 'normal',
    status paperwork_status NOT NULL DEFAULT 'aguardando_arte',
    assigned_to TEXT,
    dispatched_at TIMESTAMPTZ,
    dispatched_by UUID REFERENCES public.profiles(id),
    received_at TIMESTAMPTZ,
    received_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);
CREATE INDEX IF NOT EXISTS idx_paperwork_order_id ON public.paperwork_demands(order_id);
CREATE INDEX IF NOT EXISTS idx_paperwork_status ON public.paperwork_demands(status);

-- 14. DELIVERIES / LOGISTICS TABLE
CREATE TABLE IF NOT EXISTS public.deliveries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    carrier_name TEXT,
    carrier_phone TEXT,
    delivery_address TEXT,
    package_count INT DEFAULT 1,
    scheduled_departure TIME,
    actual_departure TIME,
    scheduled_arrival TIME,
    actual_arrival TIME,
    pre_departure_checklist JSONB DEFAULT '[
        {"id": "doces", "title": "Doces conferidos e embalados", "checked": false},
        {"id": "bolo", "title": "Bolo com topo e vela", "checked": false},
        {"id": "papelaria", "title": "Itens de papelaria anexados", "checked": false},
        {"id": "etiquetas", "title": "Etiquetas de identificação nos volumes", "checked": false},
        {"id": "pagamento", "title": "Comprovante de pagamento conferido", "checked": false}
    ]'::jsonb,
    notes TEXT,
    delivered_at TIMESTAMPTZ,
    received_by_customer_name TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 15. INTERNAL MESSAGES (Order Wall)
CREATE TABLE IF NOT EXISTS public.order_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    sender_name TEXT NOT NULL,
    sender_role user_role NOT NULL,
    content TEXT NOT NULL,
    attachments TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 16. STANDALONE TASKS
CREATE TABLE IF NOT EXISTS public.production_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    assigned_to TEXT,
    sector sector_type DEFAULT 'ambos',
    priority priority_level DEFAULT 'normal',
    deadline TIMESTAMPTZ,
    status TEXT DEFAULT 'pendente',
    checklist JSONB DEFAULT '[]'::jsonb,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 17. NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    target_role user_role,
    order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read);

-- 18. FINANCIALS: PAYMENTS TABLE
CREATE TABLE IF NOT EXISTS public.order_payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL,
    payment_method TEXT NOT NULL DEFAULT 'pix',
    status TEXT NOT NULL DEFAULT 'confirmado',
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    receipt_url TEXT,
    notes TEXT,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 19. FINANCIALS: EXPENSES TABLE
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    amount NUMERIC(10, 2) NOT NULL,
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 19.1 MATERIAL EXPENSES (Controle de Materiais Gastos - Confeitaria e Papelaria)
CREATE TABLE IF NOT EXISTS public.material_expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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

-- 20. AUDIT / ACTIVITY LOG
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    action TEXT NOT NULL,
    field_affected TEXT,
    old_value JSONB,
    new_value JSONB,
    details TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('America/Fortaleza', NOW())
);

-- 21. SEQUENCE FOR ORDER NUMBER (DE-2026-001)
CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1;

CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER AS $$
DECLARE
    current_yr TEXT := TO_CHAR(CURRENT_DATE, 'YYYY');
    seq_val INT;
BEGIN
    IF NEW.order_number IS NULL OR NEW.order_number = '' THEN
        seq_val := NEXTVAL('order_number_seq');
        NEW.order_number := 'DE-' || current_yr || '-' || LPAD(seq_val::text, 4, '0');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_generate_order_number ON public.orders;
CREATE TRIGGER trigger_generate_order_number
BEFORE INSERT ON public.orders
FOR EACH ROW
EXECUTE FUNCTION generate_order_number();

-- 22. AUTOMATIC PAPERWORK DEMANDS GENERATION (from Cakes & Products with Stationery dependencies)
CREATE OR REPLACE FUNCTION sync_paperwork_demands_for_order(p_order_id UUID)
RETURNS VOID AS $$
DECLARE
    v_cake RECORD;
    v_item RECORD;
    v_dep RECORD;
    v_order RECORD;
BEGIN
    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id;
    IF NOT FOUND THEN RETURN; END IF;

    -- 1. Sync cake toppers for all cakes in the order
    FOR v_cake IN SELECT * FROM public.cakes WHERE order_id = p_order_id LOOP
        IF v_cake.cake_topper = TRUE THEN
            -- Check if demand already exists for this cake
            IF NOT EXISTS (
                SELECT 1 FROM public.paperwork_demands 
                WHERE order_id = p_order_id AND cake_id = v_cake.id AND element_type = 'topo'
            ) THEN
                INSERT INTO public.paperwork_demands (
                    order_id,
                    cake_id,
                    title,
                    element_type,
                    quantity,
                    dimensions,
                    paper_type,
                    colors,
                    notes,
                    internal_deadline,
                    delivery_to_kitchen_time,
                    event_date,
                    priority,
                    status
                ) VALUES (
                    p_order_id,
                    v_cake.id,
                    'Topo de Bolo (' || COALESCE(v_cake.cake_type, 'Bolo') || ') - ' || v_order.theme,
                    'topo',
                    v_cake.quantity,
                    'A definir conforme aro',
                    'Fotográfico / Lamicote / Color Plus',
                    v_cake.colors,
                    v_cake.topper_notes,
                    COALESCE(v_cake.production_deadline, (v_order.event_date - INTERVAL '1 day')::timestamptz),
                    COALESCE(v_order.pickup_time, '12:00'::time),
                    v_order.event_date,
                    v_order.priority,
                    'aguardando_arte'
                );
            END IF;
        ELSE
            -- If cake topper is false, remove only if still in initial draft status
            DELETE FROM public.paperwork_demands 
            WHERE order_id = p_order_id 
              AND cake_id = v_cake.id 
              AND element_type = 'topo' 
              AND status = 'aguardando_arte';
        END IF;
    END LOOP;

    -- 2. Sync paperwork dependencies from order items
    FOR v_item IN SELECT * FROM public.order_items WHERE order_id = p_order_id LOOP
        IF v_item.product_id IS NOT NULL THEN
            FOR v_dep IN SELECT * FROM public.product_paperwork_dependencies WHERE product_id = v_item.product_id LOOP
                IF NOT EXISTS (
                    SELECT 1 FROM public.paperwork_demands 
                    WHERE order_id = p_order_id 
                      AND order_item_id = v_item.id 
                      AND title LIKE ('%' || v_dep.element_name || '%')
                ) THEN
                    INSERT INTO public.paperwork_demands (
                        order_id,
                        order_item_id,
                        title,
                        element_type,
                        quantity,
                        dimensions,
                        paper_type,
                        colors,
                        notes,
                        internal_deadline,
                        delivery_to_kitchen_time,
                        event_date,
                        priority,
                        status
                    ) VALUES (
                        p_order_id,
                        v_item.id,
                        v_dep.element_name || ' (' || v_item.item_name || ')',
                        'papelaria_produto',
                        ROUND(v_item.quantity * v_dep.quantity_multiplier),
                        v_dep.dimensions,
                        v_dep.paper_type,
                        v_order.colors,
                        v_dep.notes,
                        (v_order.event_date - INTERVAL '1 day')::timestamptz,
                        COALESCE(v_order.pickup_time, '12:00'::time),
                        v_order.event_date,
                        v_order.priority,
                        'aguardando_arte'
                    );
                END IF;
            END LOOP;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- 23. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_paperwork_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kit_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paperwork_demands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user role
CREATE OR REPLACE FUNCTION public.get_current_role()
RETURNS user_role AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Profiles: Authenticated users can view; user can update their own; admin can update all
CREATE POLICY "Profiles viewable by authenticated users"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins have full access to profiles"
    ON public.profiles FOR ALL
    TO authenticated
    USING (public.get_current_role() = 'admin');

-- Settings: viewable by authenticated, editable by admin
CREATE POLICY "Settings viewable by authenticated users"
    ON public.settings FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Settings editable by admin"
    ON public.settings FOR ALL
    TO authenticated
    USING (public.get_current_role() = 'admin');

-- Orders, Cakes, Items, Demands, Deliveries, Tasks, Customers: 
-- Authenticated users (admin, confeitaria, papelaria) can read and collaborate
CREATE POLICY "Orders viewable by authenticated"
    ON public.orders FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Orders modifiable by authenticated"
    ON public.orders FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Orders updatable by authenticated"
    ON public.orders FOR UPDATE
    TO authenticated
    USING (true);

CREATE POLICY "Orders soft-deletable only by admin"
    ON public.orders FOR DELETE
    TO authenticated
    USING (public.get_current_role() = 'admin');

-- Cakes policies
CREATE POLICY "Cakes viewable and modifiable by authenticated"
    ON public.cakes FOR ALL
    TO authenticated
    USING (true);

-- Order Items policies
CREATE POLICY "Order items viewable and modifiable by authenticated"
    ON public.order_items FOR ALL
    TO authenticated
    USING (true);

-- Paperwork demands policies
CREATE POLICY "Paperwork demands viewable and modifiable by authenticated"
    ON public.paperwork_demands FOR ALL
    TO authenticated
    USING (true);

-- Deliveries, Messages, Notifications, Tasks, Customers, Products, Kits policies
CREATE POLICY "Deliveries accessible by authenticated"
    ON public.deliveries FOR ALL
    TO authenticated
    USING (true);

CREATE POLICY "Messages accessible by authenticated"
    ON public.order_messages FOR ALL
    TO authenticated
    USING (true);

CREATE POLICY "Tasks accessible by authenticated"
    ON public.production_tasks FOR ALL
    TO authenticated
    USING (true);

CREATE POLICY "Notifications viewable and updatable by authenticated"
    ON public.notifications FOR ALL
    TO authenticated
    USING (user_id IS NULL OR user_id = auth.uid() OR target_role = public.get_current_role() OR public.get_current_role() = 'admin');

CREATE POLICY "Customers accessible by authenticated"
    ON public.customers FOR ALL
    TO authenticated
    USING (true);

CREATE POLICY "Products and kits viewable by authenticated"
    ON public.products FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Products and kits manageable by admin"
    ON public.products FOR ALL
    TO authenticated
    USING (public.get_current_role() = 'admin');

CREATE POLICY "Kits viewable by authenticated"
    ON public.kits FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Kits manageable by admin"
    ON public.kits FOR ALL
    TO authenticated
    USING (public.get_current_role() = 'admin');

CREATE POLICY "Kit items viewable by authenticated"
    ON public.kit_items FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Kit items manageable by admin"
    ON public.kit_items FOR ALL
    TO authenticated
    USING (public.get_current_role() = 'admin');

CREATE POLICY "Dependencies accessible by authenticated"
    ON public.product_paperwork_dependencies FOR ALL
    TO authenticated
    USING (true);

-- Financials: Restricted to admin and authorized confeitaria
CREATE POLICY "Payments viewable by admin and confeitaria"
    ON public.order_payments FOR SELECT
    TO authenticated
    USING (public.get_current_role() IN ('admin', 'confeitaria'));

CREATE POLICY "Payments insertable by admin and confeitaria"
    ON public.order_payments FOR INSERT
    TO authenticated
    WITH CHECK (public.get_current_role() IN ('admin', 'confeitaria'));

CREATE POLICY "Payments modifiable only by admin"
    ON public.order_payments FOR UPDATE
    TO authenticated
    USING (public.get_current_role() = 'admin');

CREATE POLICY "Payments deletable only by admin"
    ON public.order_payments FOR DELETE
    TO authenticated
    USING (public.get_current_role() = 'admin');

CREATE POLICY "Expenses viewable by admin"
    ON public.expenses FOR SELECT
    TO authenticated
    USING (public.get_current_role() = 'admin');

CREATE POLICY "Expenses manageable by admin"
    ON public.expenses FOR ALL
    TO authenticated
    USING (public.get_current_role() = 'admin');

-- Activity logs: Viewable by authenticated, insertable by system/authenticated
CREATE POLICY "Activity logs viewable by authenticated"
    ON public.activity_logs FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Activity logs insertable by authenticated"
    ON public.activity_logs FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- Material Expenses policies
CREATE POLICY "Material expenses viewable by authorized role"
    ON public.material_expenses FOR SELECT
    TO authenticated
    USING (
        public.get_current_role() = 'admin' OR
        (public.get_current_role() = 'papelaria' AND sector = 'papelaria')
    );

CREATE POLICY "Material expenses insertable by authorized role"
    ON public.material_expenses FOR INSERT
    TO authenticated
    WITH CHECK (
        public.get_current_role() = 'admin' OR
        (public.get_current_role() = 'papelaria' AND sector = 'papelaria')
    );

CREATE POLICY "Material expenses updatable by authorized role"
    ON public.material_expenses FOR UPDATE
    TO authenticated
    USING (
        public.get_current_role() = 'admin' OR
        (public.get_current_role() = 'papelaria' AND sector = 'papelaria')
    );

CREATE POLICY "Material expenses deletable by authorized role"
    ON public.material_expenses FOR DELETE
    TO authenticated
    USING (
        public.get_current_role() = 'admin' OR
        (public.get_current_role() = 'papelaria' AND sector = 'papelaria')
    );

-- 24. STATIONERY MATERIALS CATALOG & INVENTORY
CREATE TABLE IF NOT EXISTS public.stationery_materials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
ALTER TABLE public.stationery_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Stationery materials viewable by authorized role"
    ON public.stationery_materials FOR SELECT
    TO authenticated
    USING (public.get_current_role() IN ('admin', 'papelaria'));

CREATE POLICY "Stationery materials insertable by authorized role"
    ON public.stationery_materials FOR INSERT
    TO authenticated
    WITH CHECK (public.get_current_role() IN ('admin', 'papelaria'));

CREATE POLICY "Stationery materials updatable by authorized role"
    ON public.stationery_materials FOR UPDATE
    TO authenticated
    USING (public.get_current_role() IN ('admin', 'papelaria'))
    WITH CHECK (public.get_current_role() IN ('admin', 'papelaria'));

CREATE POLICY "Stationery materials deletable by authorized role"
    ON public.stationery_materials FOR DELETE
    TO authenticated
    USING (public.get_current_role() IN ('admin', 'papelaria'));

-- 25. SCHEMA & TABLE GRANTS FOR SUPABASE ROLES
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
