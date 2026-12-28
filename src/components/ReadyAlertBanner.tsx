import { Bell, BellRing, Mail, MessageCircle, ShoppingCart, Volume2 } from 'lucide-react';
import type { AppSettings, HouseholdDoc, ShoppingItem, UserRole } from '../types';
import { buildMailtoUrl, buildWhatsAppUrl } from '../utils/share';

interface ReadyAlertBannerProps {
  role: UserRole;
  household: HouseholdDoc;
  items: ShoppingItem[];
  settings: AppSettings;
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestNotifications: () => void;
  onTestSound: () => void;
  onOpenMarketMode: () => void;
  onOpenCompleteConfirm: () => void;
}

export function ReadyAlertBanner({
  role,
  household,
  items,
  settings,
  notificationPermission,
  onRequestNotifications,
  onTestSound,
  onOpenMarketMode,
  onOpenCompleteConfirm,
}: ReadyAlertBannerProps) {
  if (household.status !== 'pronta_para_compra') return null;

  const selectedItems = items.filter((item) => item.selected);
  const boughtCount = selectedItems.filter((item) => item.bought).length;
  const totalCount = selectedItems.length || household.readyCount;

  const whatsappUrl = buildWhatsAppUrl(items, settings, true);
  const mailtoUrl = buildMailtoUrl(items, settings, true);

  if (role === 'marido') {
    return (
      <section
        role="alert"
        className="rounded-2xl border-2 border-[#15803D] bg-[#EFF8F2] p-4 sm:p-5 flex flex-col gap-3 shadow-sm"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#15803D] text-white flex items-center justify-center shrink-0">
            <BellRing className="w-5 h-5" strokeWidth={2.2} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base sm:text-lg font-bold text-[#104927] leading-snug">
              Há uma nova lista de compras pronta com {totalCount}{' '}
              {totalCount === 1 ? 'item' : 'itens'}!
            </h2>
            <p className="text-xs sm:text-sm text-[#1E5C36] mt-0.5 tabular-nums">
              {boughtCount > 0
                ? `${boughtCount} de ${totalCount} já colocados no carrinho.`
                : 'Toque em Iniciar compras para ver só o que falta comprar.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onOpenMarketMode}
            className="min-h-[44px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Ir para modo mercado</span>
          </button>

          {notificationPermission === 'default' && (
            <button
              type="button"
              onClick={onRequestNotifications}
              className="min-h-[44px] px-3.5 rounded-xl border border-[#15803D]/35 bg-white hover:bg-[#E1F2E7] text-[#104927] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <span>Ativar alertas</span>
            </button>
          )}

          <button
            type="button"
            onClick={onTestSound}
            className="min-h-[44px] px-3 rounded-xl border border-[#15803D]/25 bg-white/80 hover:bg-white text-[#104927] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            aria-label="Testar som de alerta"
          >
            <Volume2 className="w-4 h-4" />
            <span>Som</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#BFE2CC] bg-[#EFF8F2] p-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-sm sm:text-base font-bold text-[#135B41] leading-snug">
          Lista enviada e pronta para compra ({totalCount} {totalCount === 1 ? 'item' : 'itens'})
        </h2>
        <p className="text-xs text-[#2B6B46] mt-0.5 tabular-nums">
          {boughtCount > 0
            ? `${boughtCount} de ${totalCount} já marcados como comprados no mercado.`
            : 'O aviso já aparece no celular do Marido. Se quiser, mande um lembrete rápido.'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[40px] px-3.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Lembrar no WhatsApp</span>
        </a>
        <a
          href={mailtoUrl}
          className="min-h-[40px] px-3 rounded-xl border border-[#C6DFCF] bg-white hover:bg-[#F3F8F5] text-[#135B41] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Mail className="w-4 h-4" />
          <span>E-mail</span>
        </a>
        {boughtCount === totalCount && totalCount > 0 && (
          <button
            type="button"
            onClick={onOpenCompleteConfirm}
            className="min-h-[40px] px-3 rounded-xl bg-[#1F2421] text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            Concluir compra
          </button>
        )}
      </div>
    </section>
  );
}
