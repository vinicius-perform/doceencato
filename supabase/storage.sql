-- ==============================================================================
-- DOCE ENCANTO — Supabase Storage Buckets & Policies
-- ==============================================================================

-- Create private storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES 
('orders-attachments', 'orders-attachments', false),
('paperwork-arts', 'paperwork-arts', false),
('company-assets', 'company-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Policies for orders-attachments
CREATE POLICY "Authenticated users can upload order attachments"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'orders-attachments');

CREATE POLICY "Authenticated users can view order attachments"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'orders-attachments');

CREATE POLICY "Authenticated users can update order attachments"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'orders-attachments');

CREATE POLICY "Admin users can delete order attachments"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'orders-attachments' AND public.get_current_role() = 'admin');

-- Policies for paperwork-arts
CREATE POLICY "Authenticated users can upload paperwork arts"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'paperwork-arts');

CREATE POLICY "Authenticated users can view paperwork arts"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'paperwork-arts');

-- Policies for company-assets (public read for logos, but authenticated insert)
CREATE POLICY "Public read for company assets"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'company-assets');

CREATE POLICY "Admin write for company assets"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'company-assets' AND public.get_current_role() = 'admin');
