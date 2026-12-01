import React, { useState, useEffect } from 'react';
import {
  Settings,
  Building,
  Upload,
  Save,
  CheckCircle2,
  Clock,
  Bell,
  Users,
  Shield,
  Database,
  Image as ImageIcon
} from 'lucide-react';
import { CompanySettings } from '../../types';
import { supabase } from '../../lib/supabase';
import { storageService } from '../../services/storageService';
import { useSync } from '../../contexts/SyncContext';

interface SettingsViewProps {
  onOpenSupabaseConfig: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onOpenSupabaseConfig }) => {
  const { triggerSync } = useSync();
  const [settings, setSettings] = useState<CompanySettings>({
    id: '',
    company_name: 'Doce Encanto Confeitaria Artesanal',
    slogan: 'Organização em cada detalhe.',
    contact_phone: '(85) 99999-0000',
    contact_email: 'contato@doceencanto.com.br',
    business_hours: { dias: 'Segunda a Sábado', horario: '08:00 às 18:00' },
    internal_deadlines: { papelaria_horas_antes: 24, preparo_massa_horas_antes: 48 },
  });

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const loadSettings = async () => {
    try {
      const { data } = await supabase.from('settings').select('*').limit(1).single();
      if (data) {
        setSettings(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);

    try {
      if (settings.id) {
        const { error } = await supabase.from('settings').update(settings).eq('id', settings.id);
        if (error) throw error;
      } else {
        const { id: _unusedId, ...insertPayload } = settings;
        const { data, error } = await supabase.from('settings').insert(insertPayload).select().single();
        if (error) throw error;
        if (data) setSettings(data);
      }
      setSavedSuccess(true);
      triggerSync();
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error('Erro ao salvar configurações:', err);
    }
    setSaving(false);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo(true);
    const res = await storageService.uploadFile('company-assets', 'logo', file);
    if (res.url) {
      setSettings((prev) => ({ ...prev, logo_url: res.url! }));
    }
    setUploadingLogo(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-serif text-2xl font-bold text-grafite tracking-tight flex items-center space-x-2">
          <Settings className="w-6 h-6 text-rose" />
          <span>Configurações do Sistema</span>
        </h2>
        <p className="text-xs text-grafite-muted">
          Identidade visual, prazos de produção da papelaria, expediente e credenciais de banco.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Identidade da Empresa */}
        <div className="bg-white rounded-3xl border border-creme-dark p-6 shadow-soft space-y-4">
          <h3 className="font-serif text-base font-bold text-grafite pb-2 border-b border-creme-dark flex items-center space-x-2">
            <Building className="w-4 h-4 text-rose" />
            <span>Identidade da Empresa</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-grafite mb-1">Nome da Empresa</label>
              <input
                type="text"
                value={settings.company_name}
                onChange={(e) => setSettings({ ...settings, company_name: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-grafite mb-1">Slogan Oficial</label>
              <input
                type="text"
                value={settings.slogan}
                onChange={(e) => setSettings({ ...settings, slogan: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs"
              />
            </div>
          </div>

          {/* Logo Replacement */}
          <div>
            <label className="block text-xs font-semibold text-grafite mb-1">Logomarca</label>
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-2xl bg-creme border border-creme-dark flex items-center justify-center overflow-hidden">
                {settings.logo_url ? (
                  <img src={settings.logo_url} alt="Logo" className="w-full h-full object-contain" />
                ) : (
                  <ImageIcon className="w-6 h-6 text-grafite-muted" />
                )}
              </div>

              <label className="cursor-pointer px-4 py-2 rounded-xl bg-creme-light hover:bg-creme border border-creme-dark text-xs font-semibold text-grafite flex items-center space-x-2 shadow-soft">
                <Upload className="w-3.5 h-3.5 text-rose" />
                <span>{uploadingLogo ? 'Enviando...' : 'Substituir Logomarca'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                  disabled={uploadingLogo}
                />
              </label>
            </div>
          </div>
        </div>

        {/* Prazos Internos */}
        <div className="bg-white rounded-3xl border border-creme-dark p-6 shadow-soft space-y-4">
          <h3 className="font-serif text-base font-bold text-grafite pb-2 border-b border-creme-dark flex items-center space-x-2">
            <Clock className="w-4 h-4 text-lavanda" />
            <span>Prazos Internos de Produção</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-grafite mb-1">
                Antecedência da Entrega da Papelaria (Horas antes do evento)
              </label>
              <input
                type="number"
                value={settings.internal_deadlines?.papelaria_horas_antes || 24}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    internal_deadlines: {
                      ...settings.internal_deadlines!,
                      papelaria_horas_antes: Number(e.target.value),
                    },
                  })
                }
                className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-grafite mb-1">
                Antecedência de Preparo da Massa/Recheios (Horas)
              </label>
              <input
                type="number"
                value={settings.internal_deadlines?.preparo_massa_horas_antes || 48}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    internal_deadlines: {
                      ...settings.internal_deadlines!,
                      preparo_massa_horas_antes: Number(e.target.value),
                    },
                  })
                }
                className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-xs font-bold"
              />
            </div>
          </div>
        </div>

        {/* Equipe e Perfis de Acesso */}
        <div className="bg-white rounded-3xl border border-creme-dark p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-creme-dark">
            <h3 className="font-serif text-base font-bold text-grafite flex items-center space-x-2">
              <Users className="w-4 h-4 text-rose" />
              <span>Equipe & Perfis de Acesso (Contas Individuais)</span>
            </h3>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-verde-faint text-verde-dark">
              RLS Ativo no Banco
            </span>
          </div>

          <div className="bg-creme-light/60 p-3 rounded-2xl border border-creme-dark text-xs text-grafite-light">
            <p className="font-bold text-grafite">🛡️ Política de Acesso Restrito:</p>
            <p className="mt-0.5">
              Cada colaboradora entra com sua própria conta e e-mail individual. O cadastro público irrestrito é desativado para garantir a privacidade dos clientes e a segurança dos dados. Novas contas são autorizadas exclusivamente pelo Administrador.
            </p>
          </div>

          <div className="space-y-2.5">
            {/* Nathalia Leite - Confeiteira e Admin */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white border border-rose/30 shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-rose text-white flex items-center justify-center font-bold text-sm shadow-sm">
                  👑
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-grafite">Nathalia Leite</span>
                    <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-rose text-white">
                      Confeiteira & Administrador
                    </span>
                    <span className="text-[10px] text-verde font-semibold">● Ativa</span>
                  </div>
                  <p className="text-[11px] text-grafite-muted">nathalia@doceencanto.com.br</p>
                  <p className="text-[10px] text-grafite-light mt-0.5">
                    Permissões: Acesso completo ao financeiro, relatórios, agenda de produção, bolos, doces, comandas, catálogo, lixeira e configurações.
                  </p>
                </div>
              </div>
            </div>

            {/* Papelaria - Lívia */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white border border-verde/30 shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-verde text-white flex items-center justify-center font-bold text-sm shadow-sm">
                  🌸
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-grafite">Lívia</span>
                    <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-verde text-white">
                      Papelaria & Topos
                    </span>
                    <span className="text-[10px] text-verde font-semibold">● Ativa</span>
                  </div>
                  <p className="text-[11px] text-grafite-muted">livia@doceencanto.com.br</p>
                  <p className="text-[10px] text-grafite-light mt-0.5">
                    Permissões: Painel Kanban exclusivo de papelaria, topos de bolo em camadas, fotos de referência, checklist por fases e envio à cozinha.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Banco de Dados Supabase Shortcut */}
        <div className="bg-creme-light rounded-3xl border border-creme-dark p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-sm text-grafite flex items-center space-x-1.5">
                <Database className="w-4 h-4 text-rose" />
                <span>Conexão do Banco de Dados Supabase</span>
              </h4>
              <p className="text-xs text-grafite-muted">
                Altere ou verifique suas credenciais de conexão com o banco PostgreSQL.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSupabaseConfig}
              className="px-4 py-2 rounded-xl bg-white hover:bg-creme border border-creme-dark text-xs font-bold text-grafite shadow-soft"
            >
              Configurar Supabase
            </button>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-between pt-2">
          {savedSuccess && (
            <span className="text-xs font-bold text-verde flex items-center space-x-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Configurações salvas com sucesso!</span>
            </span>
          )}

          <button
            type="submit"
            disabled={saving}
            className="ml-auto flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-rose hover:bg-rose-dark text-white text-xs font-semibold shadow-card transition-all"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Salvando...' : 'Salvar Configurações'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
