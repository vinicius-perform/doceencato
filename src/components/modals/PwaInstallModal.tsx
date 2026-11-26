import React from 'react';
import { X, Download, Smartphone, Monitor, Apple, CheckCircle2 } from 'lucide-react';

interface PwaInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInstall: () => void;
  canInstallDirectly: boolean;
}

export const PwaInstallModal: React.FC<PwaInstallModalProps> = ({
  isOpen,
  onClose,
  onInstall,
  canInstallDirectly,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-grafite/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-dropdown border border-creme-dark animate-in fade-in zoom-in-95">
        <div className="flex items-start justify-between pb-4 border-b border-creme-dark">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-rose flex items-center justify-center text-white shadow-card">
              <Download className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-serif text-xl font-bold text-grafite">Instalar Aplicativo</h2>
              <p className="text-xs text-grafite-muted">Doce Encanto — Gestão & Produção</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-creme text-grafite-muted hover:text-grafite"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-4 space-y-4">
          <p className="text-sm text-grafite-light">
            Instale o Doce Encanto diretamente no seu celular ou computador para acessar instantaneamente em modo tela cheia, sem barra de navegação, com desempenho otimizado.
          </p>

          {canInstallDirectly && (
            <div className="p-4 bg-rose-faint rounded-2xl border border-rose-light/50 flex flex-col items-center text-center">
              <p className="text-xs font-semibold text-rose-dark mb-3">
                Seu navegador oferece suporte à instalação direta em um clique!
              </p>
              <button
                onClick={() => {
                  onInstall();
                  onClose();
                }}
                className="flex items-center space-x-2 bg-rose hover:bg-rose-dark text-white font-medium px-6 py-2.5 rounded-xl shadow-card transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Instalar Agora</span>
              </button>
            </div>
          )}

          {/* Platform guides */}
          <div className="space-y-3">
            {/* iOS */}
            <div className="p-3.5 bg-creme-light rounded-2xl border border-creme-dark">
              <div className="flex items-center space-x-2 font-bold text-xs text-grafite mb-1">
                <Apple className="w-4 h-4 text-rose" />
                <span>iPhone / iPad (Safari)</span>
              </div>
              <ol className="text-xs text-grafite-light list-decimal list-inside space-y-1 pl-1">
                <li>Abra este site no navegador <b>Safari</b>.</li>
                <li>Toque no botão <b>Compartilhar</b> (ícone de quadrado com seta para cima).</li>
                <li>Role para baixo e selecione <b>"Adicionar à Tela de Início"</b>.</li>
                <li>Toque em <b>Adicionar</b> no canto superior direito.</li>
              </ol>
            </div>

            {/* Android */}
            <div className="p-3.5 bg-creme-light rounded-2xl border border-creme-dark">
              <div className="flex items-center space-x-2 font-bold text-xs text-grafite mb-1">
                <Smartphone className="w-4 h-4 text-verde" />
                <span>Android (Chrome / Samsung Internet)</span>
              </div>
              <ol className="text-xs text-grafite-light list-decimal list-inside space-y-1 pl-1">
                <li>Abra o menu do navegador (três pontinhos no canto superior).</li>
                <li>Toque em <b>"Instalar aplicativo"</b> ou <b>"Adicionar à tela inicial"</b>.</li>
                <li>Confirme a instalação para criar o ícone no seu celular.</li>
              </ol>
            </div>

            {/* Desktop */}
            <div className="p-3.5 bg-creme-light rounded-2xl border border-creme-dark">
              <div className="flex items-center space-x-2 font-bold text-xs text-grafite mb-1">
                <Monitor className="w-4 h-4 text-lavanda" />
                <span>Computador / Notebook (Chrome / Edge)</span>
              </div>
              <p className="text-xs text-grafite-light">
                Clique no ícone de instalação (computador com seta para baixo) na barra de endereços do navegador ou acesse o menu ⋮ &gt; <b>Instalar Doce Encanto</b>.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-creme-dark flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-semibold text-grafite bg-creme hover:bg-creme-dark transition-all"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
