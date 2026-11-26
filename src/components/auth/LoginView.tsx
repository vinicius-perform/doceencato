import React, { useState } from 'react';
import { Lock, Mail, ArrowRight, Eye, EyeOff, CheckCircle2, AlertCircle, KeyRound } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabase';

interface LoginViewProps {
  onOpenSupabaseConfig: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onOpenSupabaseConfig }) => {
  const { login, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!email.trim()) {
      setMessage({ type: 'error', text: 'Por favor, digite seu e-mail de acesso.' });
      return;
    }

    if (!isResetMode && !password) {
      setMessage({ type: 'error', text: 'Por favor, digite sua senha de acesso.' });
      return;
    }

    setLoading(true);

    if (isResetMode) {
      const res = await resetPassword(email);
      setLoading(false);
      if (res.success) {
        setMessage({
          type: 'success',
          text: 'E-mail de recuperação enviado! Verifique sua caixa de entrada.',
        });
      } else {
        setMessage({ type: 'error', text: res.error || 'Erro ao solicitar recuperação.' });
      }
    } else {
      const res = await login(email, password);
      setLoading(false);
      if (!res.success) {
        setMessage({
          type: 'error',
          text: res.error || 'Falha ao autenticar. Verifique seu e-mail e senha.',
        });
      }
    }
  };

  const handleAutofillAndLogin = async (userEmail: string, userPass: string = '123456') => {
    setEmail(userEmail);
    setPassword(userPass);
    setMessage(null);
    setLoading(true);
    const res = await login(userEmail, userPass);
    setLoading(false);
    if (!res.success) {
      setMessage({ type: 'error', text: res.error || 'Erro ao autenticar.' });
    }
  };

  return (
    <div className="min-h-screen bg-creme flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full">
        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-3xl bg-rose mx-auto flex items-center justify-center text-white shadow-card mb-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-9 h-9" viewBox="0 0 100 100" fill="none">
              <path d="M30 65 C30 61, 70 61, 70 65 L68 76 C68 78, 32 78, 32 76 Z" fill="#FAF6F2" />
              <path d="M35 52 C35 48, 65 48, 65 52 L64 62 C64 63, 36 63, 36 62 Z" fill="#F0E7DD" />
              <path d="M40 40 C40 37, 60 37, 60 40 L59 49 C59 50, 41 50, 41 49 Z" fill="#FAF6F2" />
              <circle cx="50" cy="31" r="3.5" fill="#FAF6F2" />
            </svg>
          </div>
          <h1 className="font-serif text-3xl font-bold text-grafite tracking-tight">Doce Encanto</h1>
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-dark mt-1">
            Gestão & Produção
          </p>
          <p className="text-xs text-grafite-muted italic mt-0.5">Organização em cada detalhe.</p>
        </div>

        {/* Card Principal de Login */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-card border border-creme-dark">
          <div className="flex items-center justify-between pb-3 mb-5 border-b border-creme-dark">
            <div>
              <h2 className="text-base font-bold text-grafite">
                {isResetMode ? 'Recuperação de Senha' : 'Entrar no Sistema'}
              </h2>
              <p className="text-xs text-grafite-muted">
                {isResetMode
                  ? 'Informe seu e-mail para receber as instruções'
                  : 'Digite seu e-mail e sua senha para acessar'}
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-faint text-rose-dark">
              Uso Interno
            </span>
          </div>

          {/* Feedback de mensagem */}
          {message && (
            <div
              className={`mb-4 p-3.5 rounded-2xl text-xs flex items-start space-x-2 ${
                message.type === 'success'
                  ? 'bg-verde-faint text-verde-dark border border-verde/30'
                  : 'bg-rose-faint text-rose-dark border border-rose/30'
              }`}
            >
              {message.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {/* Formulário onde elas colocam o próprio e-mail e senha */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-grafite mb-1.5 flex items-center space-x-1.5">
                <Mail className="w-3.5 h-3.5 text-rose" />
                <span>E-mail</span>
              </label>
              <input
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ex: nathalia@doceencanto.com.br ou livia@..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs font-medium focus:outline-none focus:border-rose focus:ring-1 focus:ring-rose transition-all"
              />
            </div>

            {!isResetMode && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-grafite flex items-center space-x-1.5">
                    <Lock className="w-3.5 h-3.5 text-lavanda" />
                    <span>Senha</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsResetMode(true);
                      setMessage(null);
                    }}
                    className="text-[11px] text-rose hover:text-rose-dark font-medium"
                  >
                    Esqueceu a senha?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Sua senha de acesso"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs font-medium focus:outline-none focus:border-rose focus:ring-1 focus:ring-rose transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-grafite-muted hover:text-grafite"
                    title={showPassword ? 'Ocultar senha' : 'Ver senha'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 bg-rose hover:bg-rose-dark text-white font-semibold py-3 rounded-xl shadow-card transition-all active:scale-[0.99] disabled:opacity-70 mt-2"
            >
              <span>{loading ? 'Entrando...' : isResetMode ? 'Enviar Link de Recuperação' : 'Entrar no Sistema'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {isResetMode && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsResetMode(false);
                  setMessage(null);
                }}
                className="text-xs text-grafite-muted hover:text-grafite underline font-medium"
              >
                Voltar para tela de login
              </button>
            </div>
          )}

          {/* Credenciais Internas Salvas no Código */}
          <div className="mt-6 pt-4 border-t border-creme-dark">
            <div className="bg-creme-light/70 rounded-2xl p-3.5 border border-creme-dark space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-grafite flex items-center space-x-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-rose" />
                  <span>Credenciais Salvas (Uso Interno):</span>
                </span>
                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-verde-faint text-verde-dark">
                  Salvo no Código
                </span>
              </div>

              <div className="space-y-2">
                {/* Nathalia Leite */}
                <div className="p-2.5 bg-white rounded-xl border border-rose/30 shadow-soft flex items-center justify-between">
                  <div className="text-left truncate mr-2">
                    <div className="flex items-center space-x-1">
                      <span className="text-xs">👑</span>
                      <span className="text-xs font-bold text-grafite truncate">Nathalia Leite</span>
                      <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded-full bg-rose-faint text-rose-dark">
                        Admin
                      </span>
                    </div>
                    <p className="text-[10px] text-grafite-muted font-mono truncate">nathalia@doceencanto.com.br</p>
                    <p className="text-[10px] text-grafite font-semibold mt-0.5">
                      Senha: <code className="bg-creme px-1.5 py-0.5 rounded text-rose-dark font-mono font-bold">123456</code>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAutofillAndLogin('nathalia@doceencanto.com.br', '123456')}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-rose text-white text-[10px] font-bold hover:bg-rose-dark transition-all active:scale-95 shadow-sm"
                    title="Entrar diretamente como Nathalia Leite"
                  >
                    Entrar
                  </button>
                </div>

                {/* Lívia */}
                <div className="p-2.5 bg-white rounded-xl border border-verde/30 shadow-soft flex items-center justify-between">
                  <div className="text-left truncate mr-2">
                    <div className="flex items-center space-x-1">
                      <span className="text-xs">🌸</span>
                      <span className="text-xs font-bold text-grafite truncate">Lívia</span>
                      <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded-full bg-verde-faint text-verde-dark">
                        Papelaria
                      </span>
                    </div>
                    <p className="text-[10px] text-grafite-muted font-mono truncate">livia@doceencanto.com.br</p>
                    <p className="text-[10px] text-grafite font-semibold mt-0.5">
                      Senha: <code className="bg-creme px-1.5 py-0.5 rounded text-verde-dark font-mono font-bold">123456</code>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAutofillAndLogin('livia@doceencanto.com.br', '123456')}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-verde text-white text-[10px] font-bold hover:bg-verde-dark transition-all active:scale-95 shadow-sm"
                    title="Entrar diretamente como Lívia"
                  >
                    Entrar
                  </button>
                </div>
              </div>
            </div>
          </div>

          {!isSupabaseConfigured && (
            <div className="mt-4 text-center">
              <button
                onClick={onOpenSupabaseConfig}
                className="text-[10px] text-grafite-muted hover:text-rose underline"
              >
                Conectar banco de dados Supabase na nuvem &rarr;
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
