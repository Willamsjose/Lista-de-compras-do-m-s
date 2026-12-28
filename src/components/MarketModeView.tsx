import { Check, CheckCheck, Mail, MessageCircle, Pencil, ShoppingBasket } from 'lucide-react';
import { SECTORS } from '../data/initialData';
import type { AppSettings, ShoppingItem, UserRole } from '../types';
import { buildMailtoUrl, buildWhatsAppUrl } from '../utils/share';

interface MarketModeViewProps {
  role: UserRole;
  items: ShoppingItem[];
  settings: AppSettings;
  onToggleBought: (item: ShoppingItem) => void;
  onEditItem: (item: ShoppingItem) => void;
  onShowAll: () => void;
  onOpenCompleteConfirm: () => void;
}

export function MarketModeView({
  role,
  items,
  settings,
  onToggleBought,
  onEditItem,
  onShowAll,
  onOpenCompleteConfirm,
}: MarketModeViewProps) {
  const selectedItems = items.filter((item) => item.selected);
  const boughtCount = selectedItems.filter((item) => item.bought).length;
  const remainingCount = selectedItems.length - boughtCount;
  const progressPct =
    selectedItems.length > 0 ? Math.round((boughtCount / selectedItems.length) * 100) : 0;

  if (selectedItems.length === 0) {
    return (
      <section className="rounded-2xl border border-[#E2E4DD] bg-white px-6 py-12 text-center max-w-xl mx-auto">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F0F2EC] flex items-center justify-center text-[#5A625B] mb-4">
          <ShoppingBasket className="w-6 h-6" strokeWidth={1.75} />
        </div>
        <h2 className="text-lg font-bold text-[#1F2421]">Nenhum item na compra atual</h2>
        <p className="text-sm text-[#5A625B] mt-1.5 leading-relaxed">
          {role === 'marido'
            ? 'Quando a Esposa marcar os itens e finalizar a lista, eles aparecerão aqui em tempo real.'
            : 'Volte para Todos os setores e marque os itens que faltam em casa.'}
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

  const whatsappUrl = buildWhatsAppUrl(items, settings, true);
  const mailtoUrl = buildMailtoUrl(items, settings, true);

  return (
    <div className="flex flex-col gap-4">
      {/* Resumo de progresso do carrinho */}
      <section className="rounded-2xl border border-[#DCE2DA] bg-white p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1F2421] tracking-tight">
              Modo mercado
            </h2>
            <p className="text-sm text-[#565E57] mt-0.5 tabular-nums">
              {boughtCount} de {selectedItems.length} no carrinho
              {remainingCount > 0 && (
                <>
                  <span aria-hidden="true" className="mx-1.5 opacity-50">
                    ·
                  </span>
                  <span>
                    {remainingCount === 1
                      ? 'falta 1 item'
                      : `faltam ${remainingCount} itens`}
                  </span>
                </>
              )}
              {remainingCount === 0 && (
                <>
                  <span aria-hidden="true" className="mx-1.5 opacity-50">
                    ·
                  </span>
                  <span className="font-semibold text-[#15803D]">Tudo no carrinho</span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenCompleteConfirm}
              className="flex-1 sm:flex-none min-h-[44px] px-4 rounded-xl bg-[#1F2421] hover:bg-[#313834] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" strokeWidth={2.2} />
              <span>Concluir compra</span>
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>

            <a
              href={mailtoUrl}
              className="min-h-[44px] px-3 rounded-xl border border-[#D4D8D0] bg-white hover:bg-[#F3F4F0] text-[#1F2421] text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Mail className="w-4 h-4" />
              <span>E-mail</span>
            </a>
          </div>
        </div>

        {/* Barra de progresso limpa */}
        <div
          className="h-2.5 w-full rounded-full bg-[#EAECE6] overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso da compra"
        >
          <div
            className="h-full bg-[#15803D] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>

      {/* Setores apenas com os itens selecionados */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {SECTORS.map((sector) => {
          const sectorItems = selectedItems
            .filter((item) => item.sectorId === sector.id)
            .sort((a, b) => {
              if (a.bought !== b.bought) return Number(a.bought) - Number(b.bought);
              if (a.missing !== b.missing) return Number(b.missing) - Number(a.missing);
              return 0;
            });

          if (sectorItems.length === 0) return null;

          const sectorBought = sectorItems.filter((item) => item.bought).length;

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
                <span className={`text-xs font-semibold tabular-nums ${sector.accentText}`}>
                  {sectorBought}/{sectorItems.length} comprados
                </span>
              </div>

              <ul className="flex flex-col gap-1.5">
                {sectorItems.map((item) => (
                  <li
                    key={item.id}
                    className={`flex items-center rounded-xl transition-colors ${
                      item.bought
                        ? 'bg-white/45 opacity-75'
                        : item.missing
                        ? 'bg-[#FFFBF2] ring-1 ring-inset ring-amber-600/30'
                        : 'bg-white/95 ring-1 ring-inset ring-black/10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleBought(item)}
                      className="flex-1 min-w-0 flex items-center gap-3 min-h-[54px] pl-3.5 pr-2 py-2.5 text-left cursor-pointer"
                      aria-label={
                        item.bought
                          ? `Desmarcar ${item.name} como comprado`
                          : `Marcar ${item.name} como comprado`
                      }
                    >
                      <span
                        aria-hidden="true"
                        className={`w-7 h-7 shrink-0 rounded-lg border-2 flex items-center justify-center transition-colors ${
                          item.bought
                            ? 'bg-[#15803D] border-[#15803D] text-white'
                            : item.missing
                            ? 'bg-white border-[#C27803]'
                            : `bg-white ${sector.checkboxBorder}`
                        }`}
                      >
                        {item.bought && <Check className="w-4 h-4" strokeWidth={3} />}
                      </span>

                      <span className="flex-1 min-w-0 flex flex-col">
                        <span
                          className={`text-[16px] leading-snug break-words ${
                            item.bought
                              ? 'line-through text-[#5A625B]'
                              : 'font-semibold text-[#1F2421]'
                          }`}
                        >
                          {item.quantity && (
                            <span
                              className={`tabular-nums mr-1.5 ${
                                item.bought ? 'text-[#6A726B]' : sector.accentText
                              }`}
                            >
                              {item.quantity}
                            </span>
                          )}
                          <span>{item.name}</span>
                        </span>
                        {item.missing && !item.bought && (
                          <span className="text-[11px] font-semibold text-[#8A5305] leading-tight mt-0.5">
                            Falta comprar (da última compra)
                          </span>
                        )}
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
