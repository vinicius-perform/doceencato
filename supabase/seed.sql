-- ==============================================================================
-- DOCE ENCANTO — Initial Seed Data
-- ==============================================================================

-- 1. Initial Settings
INSERT INTO public.settings (
    company_name,
    slogan,
    contact_phone,
    contact_email,
    business_hours,
    internal_deadlines
) VALUES (
    'Doce Encanto — Confeitaria & Papelaria Artesanal',
    'Organização em cada detalhe.',
    '(85) 99999-0000',
    'contato@doceencanto.com.br',
    '{"dias": "Segunda a Sábado", "horario": "08:00 às 18:00"}'::jsonb,
    '{"papelaria_horas_antes": 24, "preparo_massa_horas_antes": 48}'::jsonb
) ON CONFLICT DO NOTHING;

-- 2. Initial Product Catalog (Incluindo os 13 doces solicitados com preços atualizados)
INSERT INTO public.products (id, name, category, sector, unit, price, cost, description, is_active) VALUES
('11111111-1111-1111-1111-000000000001', 'Pirulitos', 'Doces Personalizados', 'confeitaria', 'unidade', 11.00, 2.50, 'Pirulito de chocolate com personalização do tema.', true),
('11111111-1111-1111-1111-000000000002', 'Cupcake Simples', 'Doces Personalizados', 'confeitaria', 'unidade', 12.00, 3.20, 'Cupcake artesanal decorado com chantininho ou pasta americana.', true),
('11111111-1111-1111-1111-000000000003', 'Cupcake 3D', 'Doces Personalizados', 'confeitaria', 'unidade', 15.00, 5.00, 'Cupcake com modelagem tridimensional em pasta americana.', true),
('11111111-1111-1111-1111-000000000004', 'Trufas Simples M', 'Doces Personalizados', 'confeitaria', 'unidade', 7.50, 1.80, 'Trufa média de chocolate nobre com acabamento temático.', true),
('11111111-1111-1111-1111-000000000005', 'Trufas M 3D', 'Doces Personalizados', 'confeitaria', 'unidade', 15.00, 3.80, 'Trufa média com personagem ou elemento 3D moldado.', true),
('11111111-1111-1111-1111-000000000006', 'Cone Trufado', 'Doces Personalizados', 'confeitaria', 'unidade', 15.00, 3.50, 'Casquinha crocante banhada no chocolate com recheio cremoso.', true),
('11111111-1111-1111-1111-000000000007', 'Cone Trufado 3D', 'Doces Personalizados', 'confeitaria', 'unidade', 18.00, 5.50, 'Cone trufado com aplique e modelagem 3D.', true),
('11111111-1111-1111-1111-000000000008', 'Bolo no Palito P', 'Doces Personalizados', 'confeitaria', 'unidade', 11.00, 3.50, 'Picolé de brownie ou pão de mel tamanho P decorado.', true),
('11111111-1111-1111-1111-000000000009', 'Bolo no Palito G', 'Doces Personalizados', 'confeitaria', 'unidade', 13.00, 4.80, 'Picolé de brownie ou pão de mel tamanho G decorado.', true),
('11111111-1111-1111-1111-000000000010', 'Maçã', 'Doces Personalizados', 'confeitaria', 'unidade', 15.00, 4.50, 'Maçã selecionada banhada em chocolate e decorada no tema.', true),
('11111111-1111-1111-1111-000000000011', 'Porta-Retrato', 'Doces Personalizados', 'confeitaria', 'unidade', 15.00, 6.00, 'Moldura em chocolate nobre com foto ou aplique de papel.', true),
('11111111-1111-1111-1111-000000000012', 'Trufado', 'Doces Personalizados', 'confeitaria', 'unidade', 9.00, 2.80, 'Doce especial trufado artesanal com casquinha fina.', true),
('11111111-1111-1111-1111-000000000013', 'Trufa Quadrada', 'Doces Personalizados', 'confeitaria', 'unidade', 9.00, 2.20, 'Trufa geométrica recheada e decorada.', true),
('11111111-1111-1111-1111-000000000014', 'Topo de Bolo em Camadas (Papelaria)', 'Papelaria Personalizada', 'papelaria', 'unidade', 45.00, 12.00, 'Topo multicamadas em papel Color Plus, lamicote e offset.', true),
('11111111-1111-1111-1111-000000000015', 'Saia de Cupcake', 'Papelaria Personalizada', 'papelaria', 'unidade', 2.00, 0.50, 'Saia personalizada para acabamento de cupcake.', true),
('11111111-1111-1111-1111-000000000016', 'Aplique para Cone', 'Papelaria Personalizada', 'papelaria', 'unidade', 2.50, 0.60, 'Aplique frontal temático em camadas.', true),
('11111111-1111-1111-1111-000000000017', 'Tag com Fita / Laço', 'Papelaria Personalizada', 'papelaria', 'unidade', 1.50, 0.40, 'Tag personalizada com laço de cetim.', true),
('11111111-1111-1111-1111-000000000018', 'Caixinha Milk / Pirâmide', 'Papelaria Personalizada', 'papelaria', 'unidade', 6.00, 1.80, 'Caixa temática recortada e montada.', true)
ON CONFLICT (id) DO UPDATE SET
    price = EXCLUDED.price,
    name = EXCLUDED.name,
    category = EXCLUDED.category,
    sector = EXCLUDED.sector,
    unit = EXCLUDED.unit,
    cost = EXCLUDED.cost,
    description = EXCLUDED.description;

-- 3. Product Dependencies (Auto-generation for Paperwork)
INSERT INTO public.product_paperwork_dependencies (product_id, element_name, quantity_multiplier, paper_type, dimensions, notes) VALUES
('11111111-1111-1111-1111-000000000002', 'Saia para Cupcake', 1.0, 'Offset 180g / Color Plus', 'Padrão cupcake', 'Encaixe redondo'),
('11111111-1111-1111-1111-000000000003', 'Saia para Cupcake', 1.0, 'Offset 180g / Color Plus', 'Padrão cupcake', 'Encaixe redondo'),
('11111111-1111-1111-1111-000000000006', 'Aplique em Camadas para Cone', 1.0, 'Lamicote + Color Plus 180g', '7x5 cm', 'Com fita banana para relevo'),
('11111111-1111-1111-1111-000000000007', 'Aplique em Camadas para Cone', 1.0, 'Lamicote + Color Plus 180g', '7x5 cm', 'Com fita banana para relevo'),
('11111111-1111-1111-1111-000000000008', 'Tag com Laço para Bolo no Palito', 1.0, 'Fotográfico Glossy 230g + Fita Cetim', '5x5 cm', 'Fita combinando com cores do tema'),
('11111111-1111-1111-1111-000000000009', 'Tag com Laço para Bolo no Palito', 1.0, 'Fotográfico Glossy 230g + Fita Cetim', '5x5 cm', 'Fita combinando com cores do tema')
ON CONFLICT DO NOTHING;

-- 4. Initial Kits Catalog (20, 40, 80, 100 itens)
INSERT INTO public.kits (id, name, item_count, price, description, is_active) VALUES
('22222222-2222-2222-2222-000000000001', 'Kit Doce Encanto 20 Peças', 20, 190.00, 'Kit ideal para festas intimistas: 5 cupcakes, 5 cones trufados, 5 trufas e 5 pirulitos.', true),
('22222222-2222-2222-2222-000000000002', 'Kit Doce Encanto 40 Peças', 40, 360.00, 'Kit clássico: 10 cupcakes, 10 cones trufados, 10 trufas e 10 bolos no palito.', true),
('22222222-2222-2222-2222-000000000003', 'Kit Doce Encanto 80 Peças', 80, 690.00, 'Kit completo para mesa de doces: 20 cupcakes, 20 cones, 20 trufas e 20 bolos no palito.', true),
('22222222-2222-2222-2222-000000000004', 'Kit Doce Encanto 100 Peças Luxo', 100, 890.00, 'Kit super festa: 25 cupcakes 3D, 25 cones trufados 3D, 25 trufas M 3D e 25 porta-retratos.', true)
ON CONFLICT (id) DO NOTHING;

-- 5. Kit Items Composition
-- Kit 20 (5 cupcakes simples, 5 cones trufados, 5 trufas simples, 5 pirulitos)
INSERT INTO public.kit_items (kit_id, product_id, default_quantity) VALUES
('22222222-2222-2222-2222-000000000001', '11111111-1111-1111-1111-000000000002', 5),
('22222222-2222-2222-2222-000000000001', '11111111-1111-1111-1111-000000000006', 5),
('22222222-2222-2222-2222-000000000001', '11111111-1111-1111-1111-000000000004', 5),
('22222222-2222-2222-2222-000000000001', '11111111-1111-1111-1111-000000000001', 5),
-- Kit 40 (10 cupcakes simples, 10 cones trufados, 10 trufas simples, 10 bolos no palito P)
('22222222-2222-2222-2222-000000000002', '11111111-1111-1111-1111-000000000002', 10),
('22222222-2222-2222-2222-000000000002', '11111111-1111-1111-1111-000000000006', 10),
('22222222-2222-2222-2222-000000000002', '11111111-1111-1111-1111-000000000004', 10),
('22222222-2222-2222-2222-000000000002', '11111111-1111-1111-1111-000000000008', 10),
-- Kit 80 (20 cada)
('22222222-2222-2222-2222-000000000003', '11111111-1111-1111-1111-000000000002', 20),
('22222222-2222-2222-2222-000000000003', '11111111-1111-1111-1111-000000000006', 20),
('22222222-2222-2222-2222-000000000003', '11111111-1111-1111-1111-000000000004', 20),
('22222222-2222-2222-2222-000000000003', '11111111-1111-1111-1111-000000000008', 20),
-- Kit 100 Luxo (25 cada: Cupcake 3D, Cone 3D, Trufa M 3D, Porta-Retrato)
('22222222-2222-2222-2222-000000000004', '11111111-1111-1111-1111-000000000003', 25),
('22222222-2222-2222-2222-000000000004', '11111111-1111-1111-1111-000000000007', 25),
('22222222-2222-2222-2222-000000000004', '11111111-1111-1111-1111-000000000005', 25),
('22222222-2222-2222-2222-000000000004', '11111111-1111-1111-1111-000000000011', 25)
ON CONFLICT DO NOTHING;

-- 6. Initial Team Profiles (Nathalia Leite e Lívia)
-- Credenciais salvas no sistema (Uso Interno):
-- 1. Nathalia Leite (Confeiteira Chefe & Admin): nathalia@doceencanto.com.br / Senha: 123456
-- 2. Lívia (Papelaria & Topos de Bolo): livia@doceencanto.com.br / Senha: 123456
INSERT INTO public.profiles (id, email, full_name, role, is_active) VALUES
('00000000-0000-0000-0000-000000000001', 'nathalia@doceencanto.com.br', 'Nathalia Leite (Confeiteira & Admin)', 'admin', true),
('00000000-0000-0000-0000-000000000003', 'livia@doceencanto.com.br', 'Lívia (Papelaria & Topos)', 'papelaria', true)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    email = EXCLUDED.email;

