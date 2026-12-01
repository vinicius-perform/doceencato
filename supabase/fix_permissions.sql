-- ==============================================================================
-- DOCE ENCANTO — Correção de Permissões (GRANT + Profiles INSERT + Realtime)
-- Execute este script no SQL Editor do Supabase caso ocorra erro 42501
-- ("permission denied for table ...") ao ler ou gravar registros autenticado.
-- ==============================================================================

-- 1. Conceder permissões de schema, tabelas, sequências e funções para usuários autenticados
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO authenticated;

-- 2. Permitir que o próprio usuário autenticado crie e atualize seu perfil no primeiro login
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = id);

-- 3. Garantir WITH CHECK explícito nas políticas FOR ALL da papelaria e pedidos
DROP POLICY IF EXISTS "Paperwork demands viewable and modifiable by authenticated" ON public.paperwork_demands;
CREATE POLICY "Paperwork demands viewable and modifiable by authenticated"
    ON public.paperwork_demands FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Cakes viewable and modifiable by authenticated" ON public.cakes;
CREATE POLICY "Cakes viewable and modifiable by authenticated"
    ON public.cakes FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Order items viewable and modifiable by authenticated" ON public.order_items;
CREATE POLICY "Order items viewable and modifiable by authenticated"
    ON public.order_items FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);
