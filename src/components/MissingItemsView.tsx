import { Check, ClockAlert, Mail, MessageCircle, Pencil, X } from 'lucide-react';
import { SECTORS } from '../data/initialData';
import type { AppSettings, ShoppingItem } from '../types';
import { buildMailtoUrl, buildWhatsAppUrl } from '../utils/share';

interface MissingItemsViewProps {
  items: ShoppingItem[];
  settings: AppSettings;
  onMarkBought: (item: ShoppingItem) => void;
  onRemoveMissing: (item: ShoppingItem) => void;
  onEditItem: (item: ShoppingItem) => void;
  onShowAll: () => void;
}

export function MissingItemsView({
  items,
  settings,
  onMarkBought,
  onRemoveMissing,
  onEditItem,
  onShowAll,
}: MissingItemsViewProps) {
  const missingItems = items.filter((item) => item.missing);

  if (missingItems.length === 0) {
    return (
      <section className="rounded-2xl border border-[#E2E4DD] bg-white px-6 py-12 text-center max-w-xl mx-auto">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FFF6E5] flex items-center justify-center text-[#B45309] mb-4">
          <ClockAlert className="w-6 h-6" strokeWidth={1.8} />
        </div>
        <h2 className="text-lg font-bold text-[#1F2421]">Nenhum item pendente</h2>
        <p className="text-sm text-[#5A625B] mt-1.5 leading-relaxed">
          Quando uma compra for concluída e você escolher manter itens que não foram comprados,
          eles aparecerão aqui e já ficarão selecionados para a próxima compra.
        </p>
        <button
          type="button"
          onClick={onShowAll}
          className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1F2421] text-white text-sm font-semibold hover:bg-[#313834] transition-colors cursor-pointer"
        >
          Ver lista completa
        </button>
      </section>
    );
  }

  const whatsappUrl = buildWhatsAppUrl(items, settings, true, true);
  const mailtoUrl = buildMailtoUrl(items, settings, true, true);

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-[#E8D5B0] bg-[#FFFBF2] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-[#1F2421] tracking-tight">
            Falta comprar
          </h2>
          <p className="text-sm text-[#6E490D] mt-0.5 tabular-nums leading-snug">
            {missingItems.length === 1
              ? '1 item pendente da última compra'
              : `${missingItems.length} itens pendentes da última compra`}
            <span aria-hidden="true" className="mx-1.5 opacity-50">
              ·
            </span>
            <span>Já selecionados para a próxima ida ao mercado</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Enviar pendentes</span>
          </a>

          <a
            href={mailtoUrl}
            className="min-h-[44px] px-3 rounded-xl border border-[#E2CFA8] bg-white hover:bg-[#FFF5E2] text-[#1F2421] text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Mail className="w-4 h-4" />
            <span>E-mail</span>
          </a>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {SECTORS.map((sector) => {
          const sectorItems = missingItems.filter((item) => item.sectorId === sector.id);
          if (sectorItems.length === 0) return null;

          return (
            <section
              key={sector.id}
              className={`rounded-2xl border ${sector.cardBg} ${sector.cardBorder} p-4 sm:p-5 flex flex-col gap-3`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-base sm:text-lg font-bold text-[#1F2421] flex items-center gap-2">
                  <span aria-hidden="true" className="text-lg">
                    {sector.emoji}
                  </span>
                  <span>{sector.name}</span>
                </h3>
                <span className="text-xs font-semibold tabular-nums text-[#8A5305]">
                  {sectorItems.length}{' '}
                  {sectorItems.length === 1 ? 'pendente' : 'pendentes'}
                </span>
              </div>

              <ul className="flex flex-col gap-1.5">
                {sectorItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center rounded-xl bg-white/95 ring-1 ring-inset ring-amber-600/20"
                  >
                    <button
                      type="button"
                      onClick={() => onMarkBought(item)}
                      className="flex-1 min-w-0 flex items-center gap-3 min-h-[52px] pl-3.5 pr-2 py-2.5 text-left cursor-pointer"
                      aria-label={`Marcar ${item.name} como comprado`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-6 h-6 shrink-0 rounded-lg border-2 border-[#C27803] bg-[#FFFBF2] flex items-center justify-center text-[#B45309] hover:bg-[#15803D] hover:border-[#15803D] hover:text-white transition-colors"
                      >
                        <Check className="w-3.5 h-3.5 opacity-35" strokeWidth={3} />
                      </span>

                      <span className="flex-1 min-w-0 flex flex-col">
                        <span className="text-[15px] font-semibold leading-snug text-[#1F2421] break-words">
                          {item.quantity && (
                            <span className={`tabular-nums mr-1.5 ${sector.accentText}`}>
                              {item.quantity}
                            </span>
                          )}
                          <span>{item.name}</span>
                        </span>
                        <span className="text-[11px] font-semibold text-[#8A5305] leading-tight mt-0.5">
                          Toque para marcar como comprado
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditItem(item)}
                      aria-label={`Editar ${item.name}`}
                      className="min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center rounded-xl text-[#5A625B] hover:text-[#1F2421] hover:bg-black/5 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" strokeWidth={1.85} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveMissing(item)}
                      aria-label={`Remover ${item.name} de falta comprar`}
                      title="Remover de falta comprar"
                      className="min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center rounded-xl text-[#8A5305] hover:text-[#9B2C20] hover:bg-[#FDEEEB] cursor-pointer"
                    >
                      <X className="w-4 h-4" strokeWidth={2.1} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
