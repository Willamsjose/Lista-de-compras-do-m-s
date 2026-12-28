import { SECTORS } from '../data/initialData';
import type { AppSettings, ShoppingItem } from '../types';

export function formatItemLabel(item: Pick<ShoppingItem, 'name' | 'quantity'>): string {
  const qty = item.quantity.trim();
  const name = item.name.trim();
  if (!qty) return name;
  return `${qty} ${name}`;
}

export function sanitizePhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if ((digits.length === 10 || digits.length === 11) && !digits.startsWith('55')) {
    return `55${digits}`;
  }
  return digits;
}

export function formatPhoneDisplay(raw: string): string {
  const sanitized = sanitizePhoneNumber(raw);
  if (!sanitized) return '';
  if (sanitized.startsWith('55') && sanitized.length === 13) {
    return `+55 (${sanitized.slice(2, 4)}) ${sanitized.slice(4, 9)}-${sanitized.slice(9)}`;
  }
  if (sanitized.startsWith('55') && sanitized.length === 12) {
    return `+55 (${sanitized.slice(2, 4)}) ${sanitized.slice(4, 8)}-${sanitized.slice(8)}`;
  }
  return `+${sanitized}`;
}

export function buildShoppingListMessage(
  items: ShoppingItem[],
  recipientName = '',
  includeAppLink = false,
  onlyMissing = false
): string {
  const targetItems = onlyMissing
    ? items.filter((item) => item.missing)
    : items.filter((item) => item.selected);
  if (targetItems.length === 0) return '';

  const now = new Date();
  const monthLabel = now.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });
  const formattedMonth = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);

  const greeting = onlyMissing
    ? recipientName.trim()
      ? `Oi, ${recipientName.trim()}! Estes itens ficaram faltando comprar (${formattedMonth}):`
      : `Itens que faltam comprar (${formattedMonth}):`
    : recipientName.trim()
    ? `Oi, ${recipientName.trim()}! A lista de compras (${formattedMonth}) está pronta:`
    : `Lista de compras pronta (${formattedMonth}):`;

  const sections: string[] = [];

  for (const sector of SECTORS) {
    const sectorItems = targetItems.filter((item) => item.sectorId === sector.id);
    if (sectorItems.length === 0) continue;

    const lines = sectorItems.map(
      (item) =>
        `• ${formatItemLabel(item)}${item.bought ? ' ✓' : !onlyMissing && item.missing ? ' (falta comprar)' : ''}`
    );
    sections.push(`${sector.emoji} *${sector.name}*\n${lines.join('\n')}`);
  }

  const totalLabel =
    targetItems.length === 1 ? '1 item no total' : `${targetItems.length} itens no total`;

  const linkLine =
    includeAppLink && typeof window !== 'undefined'
      ? `\n\nAbra o app para marcar no mercado: ${window.location.origin}`
      : '';

  return `${greeting}\n\n${sections.join('\n\n')}\n\nTotal: ${totalLabel}${linkLine}`;
}

export function buildPlainEmailBody(
  items: ShoppingItem[],
  recipientName = '',
  includeAppLink = false,
  onlyMissing = false
): string {
  return buildShoppingListMessage(items, recipientName, includeAppLink, onlyMissing).replace(
    /\*/g,
    ''
  );
}

export function buildWhatsAppUrl(
  items: ShoppingItem[],
  settings: AppSettings,
  includeAppLink = false,
  onlyMissing = false
): string {
  const message = buildShoppingListMessage(
    items,
    settings.recipientName,
    includeAppLink,
    onlyMissing
  );
  const phone = sanitizePhoneNumber(settings.whatsappNumber);
  const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function buildMailtoUrl(
  items: ShoppingItem[],
  settings: AppSettings,
  includeAppLink = false,
  onlyMissing = false
): string {
  const body = buildPlainEmailBody(items, settings.recipientName, includeAppLink, onlyMissing);
  const now = new Date();
  const monthLabel = now.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });
  const subject = onlyMissing
    ? `Itens que faltam comprar — ${monthLabel}`
    : `Lista de compras pronta — ${monthLabel}`;
  const recipient = settings.emailRecipient.trim();
  return `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildInviteWhatsAppUrl(inviteCode: string, whatsappNumber = ''): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = `${origin}/?convite=${inviteCode}`;
  const text = `Entre na nossa Lista de Compras Mensal compartilhada!\n\nLink: ${url}\nCódigo: ${inviteCode}`;
  const phone = sanitizePhoneNumber(whatsappNumber);
  const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(text)}`;
}
