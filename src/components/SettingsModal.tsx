import { useEffect, useState, type FormEvent } from 'react';
import {
  Bell,
  Copy,
  LogOut,
  MessageCircle,
  RotateCcw,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import type { AppSettings, HouseholdDoc, UserRole } from '../types';
import { buildInviteWhatsAppUrl, formatPhoneDisplay } from '../utils/share';

interface SettingsModalProps {
  isOpen: boolean;
  role: UserRole;
  household: HouseholdDoc;
  settings: AppSettings;
  missingDefaultCount: number;
  notificationPermission: NotificationPermission | 'unsupported';
  soundEnabled: boolean;
  onClose: () => void;
  onSaveSettings: (settings: AppSettings) => void;
  onChangeRole: (role: UserRole) => void;
  onToggleSound: () => void;
  onTestSound: () => void;
  onRequestNotifications: () => void;
  onJoinByCode: (code: string) => Promise<{ ok: boolean; message?: string }>;
  onCopyInviteCode: () => void;
  onRestoreDefaults: () => void;
  onSignOut: () => void;
}

export function SettingsModal({
  isOpen,
  role,
  household,
  settings,
  missingDefaultCount,
  notificationPermission,
  soundEnabled,
  onClose,
  onSaveSettings,
  onChangeRole,
  onToggleSound,
  onTestSound,
  onRequestNotifications,
  onJoinByCode,
  onCopyInviteCode,
  onRestoreDefaults,
  onSignOut,
}: SettingsModalProps) {
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [emailRecipient, setEmailRecipient] = useState(settings.emailRecipient);
  const [recipientName, setRecipientName] = useState(settings.recipientName);
  const [joinCode, setJoinCode] = useState('');
  const [joinFeedback, setJoinFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setWhatsappNumber(settings.whatsappNumber);
    setEmailRecipient(settings.emailRecipient);
    setRecipientName(settings.recipientName);
    setJoinCode('');
    setJoinFeedback(null);
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formattedPreview = formatPhoneDisplay(whatsappNumber);
  const inviteWhatsAppUrl = buildInviteWhatsAppUrl(household.inviteCode, whatsappNumber);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSaveSettings({
      whatsappNumber: whatsappNumber.trim(),
      emailRecipient: emailRecipient.trim(),
      recipientName: recipientName.trim(),
    });
    onClose();
  };

  const handleJoin = async () => {
    if (!joinCode.trim()) return;
    setJoining(true);
    setJoinFeedback(null);
    const result = await onJoinByCode(joinCode);
    setJoining(false);
    if (result.ok) {
      setJoinFeedback({ type: 'ok', text: 'Lista compartilhada conectada com sucesso!' });
      setJoinCode('');
    } else {
      setJoinFeedback({
        type: 'err',
        text: result.message || 'Não foi possível entrar com este código.',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[90dvh] bg-white rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden flex flex-col animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#D5D8D1] mx-auto mt-3 shrink-0" />

        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#ECEEE9] shrink-0">
          <h2 id="settings-modal-title" className="text-lg font-bold text-[#1F2421]">
            Configurações e compartilhamento
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#5A625B] hover:bg-[#F3F4F0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 pb-safe sm:pb-5 flex flex-col gap-5">
          {/* Perfil neste celular */}
          <div className="flex flex-col gap-2">
            <span className="text-sm font-bold text-[#1F2421]">Perfil neste celular</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeRole('esposa')}
                className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                  role === 'esposa'
                    ? 'border-[#15803D] bg-[#EFF8F2] text-[#135B41]'
                    : 'border-[#D4D8D0] bg-white text-[#4A524B] hover:bg-[#F5F6F2]'
                }`}
              >
                Esposa
              </button>
              <button
                type="button"
                onClick={() => onChangeRole('marido')}
                className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                  role === 'marido'
                    ? 'border-[#1D66B2] bg-[#EAF4FE] text-[#184E84]'
                    : 'border-[#D4D8D0] bg-white text-[#4A524B] hover:bg-[#F5F6F2]'
                }`}
              >
                Marido
              </button>
            </div>
          </div>

          {/* Convite para parear o outro celular */}
          <div className="rounded-2xl border border-[#DCE2DA] bg-[#F7F8F5] p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#15803D]" />
              <span className="text-sm font-bold text-[#1F2421]">Convidar o outro celular</span>
            </div>
            <p className="text-xs text-[#565E57] leading-relaxed">
              Se usar contas Google diferentes, envie este código para sincronizar a mesma lista em tempo real.
            </p>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-11 rounded-xl border border-[#D4D8D0] bg-white flex items-center justify-center text-base font-bold tracking-[0.2em] text-[#1F2421] tabular-nums">
                {household.inviteCode}
              </div>
              <button
                type="button"
                onClick={onCopyInviteCode}
                className="min-h-[44px] px-3.5 rounded-xl border border-[#D4D8D0] bg-white hover:bg-[#F0F2EC] text-xs font-semibold text-[#1F2421] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>Copiar</span>
              </button>
            </div>
            <a
              href={inviteWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-3.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Enviar link de convite no WhatsApp</span>
            </a>

            <div className="pt-2 border-t border-[#E2E5DE] flex flex-col gap-2">
              <label htmlFor="join-other-code" className="text-xs font-semibold text-[#424A43]">
                Ou entrar na lista de quem te convidou:
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="join-other-code"
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) =>
                    setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                  }
                  placeholder="Código"
                  className="flex-1 h-11 px-3 rounded-xl border border-[#D4D8D0] bg-white text-sm font-semibold tracking-widest uppercase text-[#1F2421]"
                />
                <button
                  type="button"
                  disabled={joining || joinCode.length !== 6}
                  onClick={handleJoin}
                  className="min-h-[44px] px-4 rounded-xl bg-[#1F2421] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  {joining ? 'Entrando...' : 'Entrar'}
                </button>
              </div>
              {joinFeedback && (
                <p
                  className={`text-xs font-medium ${
                    joinFeedback.type === 'ok' ? 'text-[#15803D]' : 'text-[#9B2C20]'
                  }`}
                >
                  {joinFeedback.text}
                </p>
              )}
            </div>
          </div>

          {/* Notificações e som */}
          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-bold text-[#1F2421]">Alertas de nova lista</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleSound}
                className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  soundEnabled
                    ? 'border-[#15803D] bg-[#EFF8F2] text-[#135B41]'
                    : 'border-[#D4D8D0] bg-white text-[#5A625B]'
                }`}
              >
                <Volume2 className="w-4 h-4" />
                <span>Som: {soundEnabled ? 'Ativado' : 'Silenciado'}</span>
              </button>

              <button
                type="button"
                onClick={onTestSound}
                className="min-h-[42px] px-3.5 rounded-xl border border-[#D4D8D0] bg-white hover:bg-[#F3F4F0] text-xs font-semibold text-[#1F2421] cursor-pointer"
              >
                Testar som
              </button>

              {notificationPermission !== 'unsupported' && notificationPermission !== 'granted' && (
                <button
                  type="button"
                  onClick={onRequestNotifications}
                  className="min-h-[42px] px-3.5 rounded-xl border border-[#C8DEF4] bg-[#EAF4FE] text-xs font-semibold text-[#184E84] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  <span>Ativar notificações</span>
                </button>
              )}
              {notificationPermission === 'granted' && (
                <span className="text-xs font-medium text-[#15803D]">
                  Notificações do navegador ativas
                </span>
              )}
            </div>
          </div>

          {/* Contatos para lembrete rápido */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 pt-2 border-t border-[#ECEEE9]">
            <span className="text-sm font-bold text-[#1F2421]">
              Contatos para lembrete rápido (opcional)
            </span>

            <div className="flex flex-col gap-1">
              <label htmlFor="settings-whatsapp" className="text-xs font-semibold text-[#424A43]">
                WhatsApp do Marido
              </label>
              <input
                id="settings-whatsapp"
                type="tel"
                inputMode="tel"
                maxLength={30}
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="Ex.: (11) 99999-9999"
                className="h-11 px-3.5 rounded-xl border border-[#D4D8D0] bg-[#FAFBF9] text-sm text-[#1F2421] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
              />
              {formattedPreview && (
                <p className="text-[11px] text-[#5A625B]">Será enviado para {formattedPreview}.</p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="settings-email" className="text-xs font-semibold text-[#424A43]">
                E-mail padrão
              </label>
              <input
                id="settings-email"
                type="email"
                maxLength={120}
                value={emailRecipient}
                onChange={(e) => setEmailRecipient(e.target.value)}
                placeholder="Ex.: marido@email.com"
                className="h-11 px-3.5 rounded-xl border border-[#D4D8D0] bg-[#FAFBF9] text-sm text-[#1F2421] focus:outline-none focus:ring-2 focus:ring-[#1F2421]/25"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="settings-name" className="text-xs font-semibold text-[#424A43]">
                Nome na saudação
              </label>
              <input
                id="settings-name"
                type="text"
                maxLength={60}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Ex.: Amor, Carlos..."
                className="h-11 px-3.5 rounded-xl border border-[#D4D8D0] bg-[#FAFBF9] text-sm text-[#1F2421] focus:outline-none focus:ring-2 focus:ring-[#1F2421]/25"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-[#1F2421] hover:bg-[#313834] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Salvar contatos
            </button>
          </form>

          {/* Instalação PWA */}
          <PWAInstallButton variant="menu" />

          {missingDefaultCount > 0 && (
            <button
              type="button"
              onClick={() => {
                onRestoreDefaults();
                onClose();
              }}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4D8D0] hover:bg-[#F3F4F0] text-sm font-semibold text-[#3C423D] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>
                Restaurar {missingDefaultCount}{' '}
                {missingDefaultCount === 1 ? 'item padrão' : 'itens padrão'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="w-full min-h-[44px] px-3 rounded-xl text-[#8B2B1F] hover:bg-[#FDEEEB] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair da conta Google</span>
          </button>
        </div>
      </div>
    </div>
  );
}
