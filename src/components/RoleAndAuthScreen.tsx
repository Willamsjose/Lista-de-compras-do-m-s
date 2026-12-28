import { useState, type FormEvent } from 'react';
import { ClipboardList, LogIn, ShoppingCart } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import type { UserRole } from '../types';

interface RoleAndAuthScreenProps {
  selectedRole: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authError: string;
  initialInviteCode: string;
  onSelectRole: (role: UserRole) => void;
  onSignInGoogle: (role: UserRole, inviteCode?: string) => void;
  onContinueWithInvite?: (code: string) => void;
}

export function RoleAndAuthScreen({
  selectedRole,
  isAuthenticated,
  isLoading,
  authError,
  initialInviteCode,
  onSelectRole,
  onSignInGoogle,
  onContinueWithInvite,
}: RoleAndAuthScreenProps) {
  const [roleDraft, setRoleDraft] = useState<UserRole>(selectedRole || 'esposa');
  const [showInviteInput, setShowInviteInput] = useState(Boolean(initialInviteCode));
  const [inviteCode, setInviteCode] = useState(initialInviteCode);

  const handleRolePick = (role: UserRole) => {
    setRoleDraft(role);
    onSelectRole(role);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!isAuthenticated) {
      onSignInGoogle(roleDraft, inviteCode.trim());
      return;
    }
    if (showInviteInput && inviteCode.trim() && onContinueWithInvite) {
      onContinueWithInvite(inviteCode.trim());
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#F6F6F3] flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-md flex flex-col gap-5">
        <div className="text-center flex flex-col items-center gap-2">
          <img
            src="/icon.svg"
            alt="Lista do Mês"
            className="w-14 h-14 rounded-2xl shadow-sm"
          />
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2421] mt-1">
            Lista de Compras Mensal
          </h1>
          <p className="text-sm text-[#565E57] leading-relaxed max-w-xs">
            Sincronizada em tempo real entre quem monta a lista e quem faz as compras no mercado.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-[#E2E4DD] p-5 sm:p-6 shadow-sm flex flex-col gap-4"
        >
          <div>
            <h2 className="text-base font-bold text-[#1F2421]">Quem está usando este celular?</h2>
            <p className="text-xs text-[#616962] mt-0.5">
              Você pode trocar de perfil a qualquer momento nas configurações.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Escolha o perfil">
            <button
              type="button"
              role="radio"
              aria-checked={roleDraft === 'esposa'}
              onClick={() => handleRolePick('esposa')}
              className={`min-h-[96px] p-4 rounded-2xl border-2 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                roleDraft === 'esposa'
                  ? 'border-[#15803D] bg-[#EFF8F2]'
                  : 'border-[#E2E4DD] bg-[#FAFBF9] hover:bg-[#F3F4F0]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-[#1F2421]">Esposa</span>
                <ClipboardList
                  className={`w-5 h-5 ${roleDraft === 'esposa' ? 'text-[#15803D]' : 'text-[#6A726B]'}`}
                  strokeWidth={2}
                />
              </div>
              <span className="text-xs text-[#4F5750] leading-snug">
                Monta a lista em casa e avisa quando estiver pronta.
              </span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={roleDraft === 'marido'}
              onClick={() => handleRolePick('marido')}
              className={`min-h-[96px] p-4 rounded-2xl border-2 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                roleDraft === 'marido'
                  ? 'border-[#1D66B2] bg-[#EAF4FE]'
                  : 'border-[#E2E4DD] bg-[#FAFBF9] hover:bg-[#F3F4F0]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-[#1F2421]">Marido</span>
                <ShoppingCart
                  className={`w-5 h-5 ${roleDraft === 'marido' ? 'text-[#1D66B2]' : 'text-[#6A726B]'}`}
                  strokeWidth={2}
                />
              </div>
              <span className="text-xs text-[#4F5750] leading-snug">
                Recebe o aviso e vai marcando no mercado.
              </span>
            </button>
          </div>

          {initialInviteCode && (
            <div className="rounded-xl border border-[#C8DEF4] bg-[#EAF4FE] px-3.5 py-2.5 text-xs text-[#184E84] leading-relaxed">
              Você abriu um convite para entrar na lista compartilhada com o código{' '}
              <strong className="font-bold tracking-wider">{initialInviteCode}</strong>.
            </div>
          )}

          {!initialInviteCode && (
            <div>
              <button
                type="button"
                onClick={() => setShowInviteInput((prev) => !prev)}
                className="text-xs font-semibold text-[#184E84] hover:underline cursor-pointer"
              >
                {showInviteInput ? 'Ocultar código de convite' : 'Entrar em uma lista com código'}
              </button>
            </div>
          )}

          {showInviteInput && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="invite-code-input" className="text-xs font-semibold text-[#1F2421]">
                Código de 6 caracteres
              </label>
              <input
                id="invite-code-input"
                type="text"
                maxLength={6}
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="Ex.: AB3K9P"
                className="h-11 px-3.5 rounded-xl border border-[#D4D8D0] bg-[#FAFBF9] text-sm font-semibold tracking-widest uppercase text-[#1F2421] focus:outline-none focus:ring-2 focus:ring-[#1D66B2]/30"
              />
            </div>
          )}

          {authError && (
            <p className="text-xs font-medium text-[#9B2C20] bg-[#FDEEEB] border border-[#F0CFC8] rounded-xl px-3.5 py-2.5">
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[48px] rounded-xl bg-[#1F2421] hover:bg-[#313834] text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-55 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>
              {isLoading
                ? 'Conectando...'
                : isAuthenticated
                ? 'Continuar para a lista'
                : 'Entrar com Google'}
            </span>
          </button>

          <p className="text-[11px] text-[#6B736C] text-center leading-relaxed">
            Usamos o login Google apenas para manter a lista protegida e sincronizada entre os dois celulares.
          </p>
        </form>

        <div className="flex justify-center">
          <PWAInstallButton variant="menu" />
        </div>
      </div>
    </div>
  );
}
