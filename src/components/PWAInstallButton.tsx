import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'banner' | 'menu';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;
  if (!isInstallable && !isIOS) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const buttonClasses =
    variant === 'menu'
      ? 'w-full min-h-[46px] px-4 rounded-xl border border-[#CBE0D2] bg-[#EFF8F2] hover:bg-[#E1F2E7] text-[#135B41] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer'
      : variant === 'banner'
      ? 'min-h-[40px] px-3.5 rounded-xl bg-[#1F2421] hover:bg-[#313834] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer'
      : 'min-h-[38px] px-2.5 rounded-lg border border-[#D4D8D0] bg-white hover:bg-[#F3F4F0] text-[#1F2421] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
        <span>{variant === 'menu' ? 'Instalar app na tela inicial' : 'Instalar'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full sm:max-w-sm bg-white rounded-t-3xl sm:rounded-2xl shadow-xl p-5 pb-safe sm:pb-5 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#D5D8D1] mx-auto mb-3" />
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 id="ios-install-title" className="text-lg font-bold text-[#1F2421]">
                Instalar no iPhone / iPad
              </h2>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Fechar"
                className="min-w-[40px] min-h-[40px] -mr-2 flex items-center justify-center rounded-xl text-[#5A625B] hover:bg-[#F3F4F0] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ol className="text-sm text-[#424A43] space-y-2.5 leading-relaxed list-decimal list-inside">
              <li>
                Toque no botão <strong className="inline-flex items-center gap-1"><Share className="w-3.5 h-3.5 inline" /> Compartilhar</strong> na barra do Safari.
              </li>
              <li>
                Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.
              </li>
              <li>Confirme tocando em <strong>Adicionar</strong>.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[46px] rounded-xl bg-[#1F2421] text-white text-sm font-semibold cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
