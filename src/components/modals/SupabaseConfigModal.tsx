import React, { useState } from 'react';
import { X, Database, CheckCircle2, AlertCircle, RefreshCw, Key, Globe, Copy, Check } from 'lucide-react';
import { getSupabaseCredentials, saveCustomSupabaseCredentials, testSupabaseConnection } from '../../lib/supabase';

interface SupabaseConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupabaseConfigModal: React.FC<SupabaseConfigModalProps> = ({ isOpen, onClose }) => {
  const currentCreds = getSupabaseCredentials();
  const [url, setUrl] = useState(currentCreds.url || '');
  const [anonKey, setAnonKey] = useState(currentCreds.anonKey || '');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleTestAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || !anonKey.trim()) {
      setTestResult({ success: false, message: 'Preencha a URL e a Anon Key do Supabase.' });
      return;
    }

    setTesting(true);
    setTestResult(null);

    // Temporarily save to test
    saveCustomSupabaseCredentials(url, anonKey);
  };

  const handleTestCurrent = async () => {
    setTesting(true);
    const result = await testSupabaseConnection();
    setTestResult(result);
    setTesting(false);
  };

  const sqlInstructions = `-- No painel do seu Supabase (https://supabase.com/dashboard):
-- 1. Acesse seu projeto -> SQL Editor -> New Query
-- 2. Cole o conteúdo de 'supabase/schema.sql' e clique em Run
-- 3. Cole o conteúdo de 'supabase/seed.sql' e clique em Run
-- 4. Cole o conteúdo de 'supabase/storage.sql' e clique em Run`;

  return (
    <div className="fixed inset-0 z-50 bg-grafite/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-dropdown border border-creme-dark animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between pb-4 border-b border-creme-dark">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-rose flex items-center justify-center text-white shadow-card">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-serif text-xl font-bold text-grafite">Configuração do Supabase</h2>
              <p className="text-xs text-grafite-muted">Banco de dados PostgreSQL, Autenticação e Storage</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-creme text-grafite-muted hover:text-grafite"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleTestAndSave} className="py-4 space-y-4">
          <p className="text-xs text-grafite-light">
            O sistema <b>Doce Encanto</b> utiliza o Supabase para armazenamento persistente de pedidos, bolos, demandas de papelaria, autenticação e arquivos. Insira as credenciais do seu projeto gratuito:
          </p>

          <div>
            <label className="block text-xs font-semibold text-grafite mb-1 flex items-center space-x-1">
              <Globe className="w-3.5 h-3.5 text-rose" />
              <span>Project URL</span>
            </label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://exemplo-projeto.supabase.co"
              className="w-full px-3.5 py-2.5 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs focus:outline-none focus:border-rose focus:ring-1 focus:ring-rose"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-grafite mb-1 flex items-center space-x-1">
              <Key className="w-3.5 h-3.5 text-lavanda" />
              <span>Anon / Public Key</span>
            </label>
            <textarea
              required
              rows={2}
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs font-mono focus:outline-none focus:border-rose focus:ring-1 focus:ring-rose"
            />
          </div>

          {/* Test Status feedback */}
          {testResult && (
            <div
              className={`p-3.5 rounded-xl text-xs flex items-start space-x-2.5 ${
                testResult.success
                  ? 'bg-verde-faint text-verde-dark border border-verde/30'
                  : 'bg-rose-faint text-rose-dark border border-rose/30'
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-verde" />
              ) : (
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-dark" />
              )}
              <div>
                <p className="font-semibold">{testResult.success ? 'Conectado!' : 'Atenção:'}</p>
                <p className="mt-0.5">{testResult.message}</p>
              </div>
            </div>
          )}

          {/* Instructions Box */}
          <div className="bg-creme p-3.5 rounded-2xl border border-creme-dark">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-grafite uppercase tracking-wider">
                Como configurar no Supabase:
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(sqlInstructions);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="text-[10px] text-rose font-bold flex items-center space-x-1 hover:underline"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copiado!' : 'Copiar passos'}</span>
              </button>
            </div>
            <pre className="text-[10px] text-grafite-muted whitespace-pre-wrap font-mono leading-relaxed">
              {sqlInstructions}
            </pre>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleTestCurrent}
              disabled={testing}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold text-grafite bg-creme hover:bg-creme-dark transition-all flex items-center justify-center space-x-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
              <span>Testar Conexão</span>
            </button>

            <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-grafite-muted hover:text-grafite"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={testing}
                className="px-6 py-2.5 rounded-xl text-xs font-semibold text-white bg-rose hover:bg-rose-dark shadow-card transition-all"
              >
                Salvar e Recarregar
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
