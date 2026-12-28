import { useEffect } from 'react';
import { CheckCheck, ClockAlert } from 'lucide-react';
import type { ShoppingItem } from '../types';
import { formatItemLabel } from '../utils/share';

interface ConfirmCompleteModalProps {
  isOpen: boolean;
  selectedCount: number;
  boughtCount: number;
  unboughtItems: ShoppingItem[];
  onCancel: () => void;
  onConfirm: (mode: 'keep_missing' | 'clear_all') => void;
}

export function ConfirmCompleteModal({
  isOpen,
  selectedCount,
  boughtCount,
  unboughtItems,
  onCancel,
  onConfirm,
}: ConfirmCompleteModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const hasUnbought = unboughtItems.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-modal-title"
      onClick={onCancel}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl p-5 pb-safe sm:pb-5 animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#D5D8D1] mx-auto mb-4" />

        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center mb-3 ${
            hasUnbought
              ? 'bg-[#FFF6E5] text-[#B45309]'
              : 'bg-[#E6F6EE] text-[#135B41]'
          }`}
        >
          {hasUnbought ? (
            <ClockAlert className="w-6 h-6" strokeWidth={2.1} />
          ) : (
            <CheckCheck className="w-6 h-6" strokeWidth={2.2} />
          )}
        </div>

        <h2 id="complete-modal-title" className="text-lg font-bold text-[#1F2421]">
          Concluir compra do mês?
        </h2>

        {hasUnbought ? (
          <>
            <p className="text-sm text-[#525A53] mt-1.5 leading-relaxed tabular-nums">
              <strong className="text-[#1F2421]">
                {boughtCount} {boughtCount === 1 ? 'comprado' : 'comprados'}
              </strong>{' '}
              <span aria-hidden="true">·</span>{' '}
              <strong className="text-[#8A5305]">
                {unboughtItems.length}{' '}
                {unboughtItems.length === 1 ? 'não comprado' : 'não comprados'}
              </strong>
              . Deseja manter os itens que ficaram de fora como{' '}
              <strong className="text-[#1F2421]">Falta comprar</strong> para a próxima compra?
            </p>

            <div className="mt-3 max-h-40 overflow-y-auto rounded-xl border border-[#EFE2C6] bg-[#FFFBF2] px-3.5 py-2.5">
              <ul className="flex flex-col gap-1">
                {unboughtItems.map((item) => (
                  <li
                    key={item.id}
                    className="text-sm text-[#3F3116] leading-snug break-words"
                  >
                    • {formatItemLabel(item)}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-2 mt-5">
              <button
                type="button"
                onClick={() => onConfirm('keep_missing')}
                className="w-full min-h-[46px] rounded-xl bg-[#B45309] hover:bg-[#92400E] text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Manter pendentes e concluir
              </button>
              <button
                type="button"
                onClick={() => onConfirm('clear_all')}
                className="w-full min-h-[44px] rounded-xl bg-[#1F2421] hover:bg-[#313834] text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Desmarcar todos
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="w-full min-h-[44px] rounded-xl border border-[#D4D8D0] bg-white hover:bg-[#F3F4F0] text-sm font-semibold text-[#1F2421] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-[#525A53] mt-1.5 leading-relaxed">
              Isso vai desmarcar{' '}
              <strong className="text-[#1F2421] tabular-nums">
                {selectedCount}{' '}
                {selectedCount === 1 ? 'item selecionado' : 'itens selecionados'}
              </strong>{' '}
              e voltar a lista para planejamento, deixando tudo limpo para o próximo mês em
              ambos os celulares. Nenhum item cadastrado será apagado.
            </p>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 mt-5">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 min-h-[46px] rounded-xl border border-[#D4D8D0] bg-white hover:bg-[#F3F4F0] text-sm font-semibold text-[#1F2421] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => onConfirm('clear_all')}
                className="flex-1 min-h-[46px] rounded-xl bg-[#1F2421] hover:bg-[#313834] text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Desmarcar todos
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
