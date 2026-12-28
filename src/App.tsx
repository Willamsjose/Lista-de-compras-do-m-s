import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
} from 'firebase/firestore';
import {
  BellRing,
  CheckCheck,
  Mail,
  MessageCircle,
  Plus,
  Search,
  Settings,
  ShoppingCart,
  X,
} from 'lucide-react';
import { ConfirmCompleteModal } from './components/ConfirmCompleteModal';
import { ItemModal } from './components/ItemModal';
import { MarketModeView } from './components/MarketModeView';
import { MissingItemsView } from './components/MissingItemsView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReadyAlertBanner } from './components/ReadyAlertBanner';
import { RoleAndAuthScreen } from './components/RoleAndAuthScreen';
import { SectorCard } from './components/SectorCard';
import { SettingsModal } from './components/SettingsModal';
import { Toast } from './components/Toast';
import { DEFAULT_SETTINGS, SECTORS, SECTOR_MAP, SEED_ITEMS } from './data/initialData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isQuotaExceededError,
  OperationType,
} from './firebase';
import {
  addShoppingItem,
  clearItemMissingFlag,
  completePurchaseAndReset,
  deleteShoppingItem,
  findOrCreateUserHousehold,
  joinHouseholdByCode,
  markListReadyForPurchase,
  restoreItemsSelection,
  restoreMissingSeedItems,
  saveShareSettings,
  saveUserRolePreference,
  toggleItemBought,
  toggleItemSelected,
  toggleSectorItemsSelected,
  updateShoppingItemDetails,
} from './services/householdService';
import type {
  AppSettings,
  FilterTab,
  HouseholdDoc,
  HouseholdStatus,
  SectorId,
  ShoppingItem,
  UserRole,
} from './types';
import {
  canUseNotifications,
  playReadyChime,
  requestNotificationPermission,
  showBrowserReadyNotification,
} from './utils/notifications';
import {
  buildMailtoUrl,
  buildWhatsAppUrl,
  formatItemLabel,
} from './utils/share';

const ROLE_PREF_KEY = 'lista_compras_perfil_v1';
const SOUND_PREF_KEY = 'lista_compras_som_v1';

interface ToastState {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

function readStoredRole(): UserRole | null {
  try {
    const val = window.localStorage.getItem(ROLE_PREF_KEY);
    if (val === 'esposa' || val === 'marido') return val;
    return null;
  } catch {
    return null;
  }
}

function readStoredSound(): boolean {
  try {
    const val = window.localStorage.getItem(SOUND_PREF_KEY);
    return val !== 'false';
  } catch {
    return true;
  }
}

function readInviteFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = (params.get('convite') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return code.length === 6 ? code : '';
  } catch {
    return '';
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [role, setRole] = useState<UserRole | null>(readStoredRole);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(readStoredSound);
  const [pendingInviteCode, setPendingInviteCode] = useState<string>(readInviteFromUrl);
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => (canUseNotifications() ? Notification.permission : 'unsupported'));

  const [householdId, setHouseholdId] = useState<string | null>(null);
  const [householdLoading, setHouseholdLoading] = useState(false);
  const [household, setHousehold] = useState<HouseholdDoc | null>(null);
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  const [activeTab, setActiveTab] = useState<FilterTab>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [defaultModalSector, setDefaultModalSector] = useState<SectorId>('mantimento');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const prevStatusRef = useRef<HouseholdStatus | null>(null);
  const didAutoTabRef = useRef(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  const showToast = useCallback((next: ToastState) => {
    setToast(next);
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const reportError = useCallback(
    (err: unknown) => {
      if (isQuotaExceededError(err)) {
        showToast({
          message: 'Cota diária do banco de dados atingida. Tente novamente amanhã.',
        });
        return;
      }
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    },
    [showToast]
  );

  // 1. Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // 2. Resolve shared household once signed in and role chosen
  useEffect(() => {
    if (!authReady || !user || !role) {
      setHouseholdId(null);
      setHousehold(null);
      setItems([]);
      return;
    }

    let cancelled = false;
    setHouseholdLoading(true);
    setAuthError('');

    const run = async () => {
      try {
        let resolvedId = '';
        if (pendingInviteCode) {
          const joined = await joinHouseholdByCode(user, role, pendingInviteCode);
          if (joined.ok) {
            resolvedId = joined.householdId;
            if (!cancelled) {
              setPendingInviteCode('');
              try {
                const cleanUrl = window.location.pathname;
                window.history.replaceState({}, '', cleanUrl);
              } catch {
                // ignore
              }
              showToast({ message: 'Conectado à lista compartilhada!' });
            }
          } else if (!cancelled) {
            setAuthError(joined.message);
          }
        }

        if (!resolvedId) {
          resolvedId = await findOrCreateUserHousehold(user, role);
        }

        if (!cancelled) {
          setHouseholdId(resolvedId);
        }
      } catch (err) {
        if (!cancelled) reportError(err);
      } finally {
        if (!cancelled) setHouseholdLoading(false);
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, role, pendingInviteCode, reportError, showToast]);

  // 3. Real-time listener: household document & status transitions
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !householdId) return;

    const path = `households/${householdId}`;
    const unsubscribe = onSnapshot(
      doc(db, 'households', householdId),
      (snapshot) => {
        if (!snapshot.exists()) return;
        const data = snapshot.data();
        const nextDoc: HouseholdDoc = {
          id: snapshot.id,
          name: String(data.name || 'Nossa Casa'),
          ownerId: String(data.ownerId || ''),
          memberIds: Array.isArray(data.memberIds) ? data.memberIds : [],
          inviteCode: String(data.inviteCode || ''),
          status:
            data.status === 'pronta_para_compra' ? 'pronta_para_compra' : 'planejamento',
          readyCount: typeof data.readyCount === 'number' ? data.readyCount : 0,
          readyAt: data.readyAt ?? null,
          readyByRole:
            data.readyByRole === 'esposa' || data.readyByRole === 'marido'
              ? data.readyByRole
              : '',
          readyByName: String(data.readyByName || ''),
          lastCompletedAt: data.lastCompletedAt ?? null,
          seeded: Boolean(data.seeded),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };

        const prevStatus = prevStatusRef.current;
        prevStatusRef.current = nextDoc.status;

        // Dispara som/notificação quando a lista vira pronta_para_compra em tempo real
        if (
          prevStatus === 'planejamento' &&
          nextDoc.status === 'pronta_para_compra' &&
          role === 'marido'
        ) {
          if (soundEnabled) playReadyChime();
          void showBrowserReadyNotification(nextDoc.readyCount);
          showToast({
            message: `Nova lista pronta com ${nextDoc.readyCount} ${
              nextDoc.readyCount === 1 ? 'item' : 'itens'
            }!`,
            actionLabel: 'Abrir',
            onAction: () => setActiveTab('selecionados'),
          });
        }

        // Ao abrir o app como Marido com lista já pronta, direciona direto ao modo mercado
        if (!didAutoTabRef.current) {
          didAutoTabRef.current = true;
          if (role === 'marido' && nextDoc.status === 'pronta_para_compra') {
            setActiveTab('selecionados');
          }
        }

        setHousehold(nextDoc);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch (wrapped) {
          reportError(wrapped);
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid, householdId, role, soundEnabled, reportError, showToast]);

  // 4. Real-time listener: items subcollection (bounded with limit)
  useEffect(() => {
    if (!authReady || !uid || !householdId) return;

    const path = `households/${householdId}/items`;
    const itemsQuery = query(collection(db, path), limit(250));

    const unsubscribe = onSnapshot(
      itemsQuery,
      (snapshot) => {
        const list: ShoppingItem[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const sectorId: SectorId =
            data.sectorId === 'higiene' ||
            data.sectorId === 'limpeza' ||
            data.sectorId === 'frios'
              ? data.sectorId
              : 'mantimento';
          return {
            id: docSnap.id,
            name: String(data.name || ''),
            quantity: String(data.quantity || ''),
            sectorId,
            selected: Boolean(data.selected),
            bought: Boolean(data.bought),
            missing: Boolean(data.missing),
            isCustom: Boolean(data.isCustom),
            addedByUid: String(data.addedByUid || ''),
            addedByRole: data.addedByRole === 'marido' ? 'marido' : 'esposa',
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });

        // Ordena mantendo itens pré-cadastrados em ordem estável e novos no topo
        list.sort((a, b) => {
          if (a.isCustom !== b.isCustom) return a.isCustom ? -1 : 1;
          if (a.isCustom && b.isCustom) {
            const ta = a.createdAt?.toMillis?.() ?? 0;
            const tb = b.createdAt?.toMillis?.() ?? 0;
            return tb - ta;
          }
          return a.id.localeCompare(b.id);
        });

        setItems(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          reportError(wrapped);
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid, householdId, reportError]);

  // 5. Real-time listener: isolated share contact settings
  useEffect(() => {
    if (!authReady || !uid || !householdId) return;

    const path = `households/${householdId}/settings/share`;
    const unsubscribe = onSnapshot(
      doc(db, 'households', householdId, 'settings', 'share'),
      (snap) => {
        if (!snap.exists()) {
          setSettings(DEFAULT_SETTINGS);
          return;
        }
        const data = snap.data();
        setSettings({
          whatsappNumber: String(data.whatsappNumber || ''),
          emailRecipient: String(data.emailRecipient || ''),
          recipientName: String(data.recipientName || ''),
        });
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch (wrapped) {
          reportError(wrapped);
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid, householdId, reportError]);

  const handleSelectRole = useCallback(
    (nextRole: UserRole) => {
      setRole(nextRole);
      didAutoTabRef.current = false;
      try {
        window.localStorage.setItem(ROLE_PREF_KEY, nextRole);
      } catch {
        // ignore
      }
      if (user && householdId) {
        void saveUserRolePreference(user, householdId, nextRole).catch(() => {});
      }
      if (nextRole === 'marido' && household?.status === 'pronta_para_compra') {
        setActiveTab('selecionados');
      }
    },
    [user, householdId, household?.status]
  );

  const handleSignInGoogle = useCallback(async (chosenRole: UserRole, typedInviteCode?: string) => {
    setAuthLoading(true);
    setAuthError('');
    setRole(chosenRole);
    if (typedInviteCode && typedInviteCode.length === 6) {
      setPendingInviteCode(typedInviteCode.toUpperCase());
    }
    try {
      window.localStorage.setItem(ROLE_PREF_KEY, chosenRole);
    } catch {
      // ignore
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Login cancelado. Toque em Entrar com Google para continuar.');
      } else {
        setAuthError('Não foi possível entrar com sua conta Google agora. Tente novamente.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      setHouseholdId(null);
      setHousehold(null);
      setItems([]);
      prevStatusRef.current = null;
      didAutoTabRef.current = false;
    } catch (err) {
      reportError(err);
    }
  }, [reportError]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SOUND_PREF_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleRequestNotifications = useCallback(async () => {
    const result = await requestNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted') {
      showToast({ message: 'Notificações ativadas neste aparelho!' });
    } else if (result === 'denied') {
      showToast({
        message: 'Notificações bloqueadas no navegador. Use o lembrete pelo WhatsApp.',
      });
    }
  }, [showToast]);

  const handleToggleItemSelected = useCallback(
    async (item: ShoppingItem) => {
      if (!householdId) return;
      try {
        await toggleItemSelected(householdId, item);
      } catch (err) {
        reportError(err);
      }
    },
    [householdId, reportError]
  );

  const handleToggleItemBought = useCallback(
    async (item: ShoppingItem) => {
      if (!householdId) return;
      try {
        await toggleItemBought(householdId, item);
      } catch (err) {
        reportError(err);
      }
    },
    [householdId, reportError]
  );

  const handleQuickAdd = useCallback(
    async (sectorId: SectorId, name: string, quantity: string) => {
      if (!householdId || !user || !role) return;
      try {
        await addShoppingItem(householdId, user, role, {
          name,
          quantity,
          sectorId,
          selected: true,
        });
        showToast({ message: `"${formatItemLabel({ name, quantity })}" adicionado` });
      } catch (err) {
        reportError(err);
      }
    },
    [householdId, user, role, reportError, showToast]
  );

  const handleSaveItemModal = useCallback(
    async (data: {
      id?: string;
      name: string;
      quantity: string;
      sectorId: SectorId;
      selected: boolean;
      bought: boolean;
      missing: boolean;
    }) => {
      if (!householdId || !user || !role) return;
      try {
        if (data.id) {
          await updateShoppingItemDetails(householdId, data.id, {
            name: data.name,
            quantity: data.quantity,
            sectorId: data.sectorId,
            selected: data.selected,
            bought: data.bought,
            missing: data.missing,
          });
          showToast({ message: 'Item atualizado' });
        } else {
          await addShoppingItem(householdId, user, role, {
            name: data.name,
            quantity: data.quantity,
            sectorId: data.sectorId,
            selected: data.selected,
            missing: data.missing,
          });
          showToast({
            message: `"${formatItemLabel(data)}" adicionado em ${
              SECTOR_MAP[data.sectorId].shortName
            }`,
          });
        }
      } catch (err) {
        reportError(err);
      }
    },
    [householdId, user, role, reportError, showToast]
  );

  const handleClearItemMissing = useCallback(
    async (item: ShoppingItem) => {
      if (!householdId) return;
      try {
        await clearItemMissingFlag(householdId, item);
        showToast({ message: `"${item.name}" removido de falta comprar` });
      } catch (err) {
        reportError(err);
      }
    },
    [householdId, reportError, showToast]
  );

  const handleDeleteItem = useCallback(
    async (id: string) => {
      if (!householdId) return;
      const target = items.find((item) => item.id === id);
      try {
        await deleteShoppingItem(householdId, id);
        if (target) {
          showToast({ message: `"${target.name}" removido da lista` });
        }
      } catch (err) {
        reportError(err);
      }
    },
    [householdId, items, reportError, showToast]
  );

  const handleToggleSectorAll = useCallback(
    async (sectorId: SectorId, shouldSelectAll: boolean) => {
      if (!householdId) return;
      const sectorItems = items.filter((item) => item.sectorId === sectorId);
      try {
        await toggleSectorItemsSelected(householdId, sectorItems, shouldSelectAll);
      } catch (err) {
        reportError(err);
      }
    },
    [householdId, items, reportError]
  );

  const selectedItems = useMemo(() => items.filter((item) => item.selected), [items]);
  const selectedCount = selectedItems.length;
  const boughtCount = useMemo(
    () => selectedItems.filter((item) => item.bought).length,
    [selectedItems]
  );
  const unboughtSelectedItems = useMemo(
    () => selectedItems.filter((item) => !item.bought),
    [selectedItems]
  );
  const missingItems = useMemo(() => items.filter((item) => item.missing), [items]);
  const missingCount = missingItems.length;

  const handleFinalizeAndNotify = useCallback(async () => {
    if (!householdId || !user || !role) return;
    if (selectedCount === 0) {
      showToast({ message: 'Marque pelo menos 1 item antes de finalizar a lista' });
      return;
    }
    try {
      await markListReadyForPurchase(householdId, user, role, selectedCount);
      showToast({
        message: 'Lista finalizada! Aviso enviado em tempo real.',
      });
    } catch (err) {
      reportError(err);
    }
  }, [householdId, user, role, selectedCount, reportError, showToast]);

  const handleConfirmComplete = useCallback(
    async (mode: 'keep_missing' | 'clear_all') => {
      if (!householdId) return;
      const snapshots = items
        .filter((item) => item.selected || item.bought || item.missing)
        .map((item) => ({
          id: item.id,
          selected: item.selected,
          bought: item.bought,
          missing: item.missing,
        }));
      const keptCount =
        mode === 'keep_missing' ? items.filter((item) => item.selected && !item.bought).length : 0;

      try {
        await completePurchaseAndReset(householdId, items, mode);
        setIsCompleteModalOpen(false);
        if (keptCount > 0 && activeTab === 'selecionados') {
          setActiveTab('faltam');
        } else if (activeTab === 'selecionados') {
          setActiveTab('todos');
        }
        showToast({
          message:
            keptCount > 0
              ? `Compra concluída! ${keptCount} ${
                  keptCount === 1
                    ? 'item mantido como Falta comprar.'
                    : 'itens mantidos como Falta comprar.'
                }`
              : 'Compra concluída! Lista limpa para o próximo mês.',
          actionLabel: snapshots.length > 0 ? 'Desfazer' : undefined,
          onAction:
            snapshots.length > 0
              ? () => {
                  void restoreItemsSelection(householdId, snapshots).catch(reportError);
                }
              : undefined,
        });
      } catch (err) {
        reportError(err);
      }
    },
    [householdId, items, activeTab, reportError, showToast]
  );

  const handleJoinByCode = useCallback(
    async (code: string): Promise<{ ok: boolean; message?: string }> => {
      if (!user || !role) return { ok: false, message: 'Faça login primeiro.' };
      try {
        const result = await joinHouseholdByCode(user, role, code);
        if (result.ok) {
          setHouseholdId(result.householdId);
          prevStatusRef.current = null;
          didAutoTabRef.current = false;
          showToast({ message: 'Conectado à nova lista compartilhada!' });
          return { ok: true };
        }
        return { ok: false, message: result.message };
      } catch (err) {
        reportError(err);
        return { ok: false, message: 'Erro ao validar o código.' };
      }
    },
    [user, role, reportError, showToast]
  );

  const handleCopyInviteCode = useCallback(async () => {
    if (!household?.inviteCode) return;
    try {
      await navigator.clipboard.writeText(household.inviteCode);
      showToast({ message: `Código ${household.inviteCode} copiado!` });
    } catch {
      showToast({ message: `Código de convite: ${household.inviteCode}` });
    }
  }, [household?.inviteCode, showToast]);

  const handleRestoreDefaults = useCallback(async () => {
    if (!householdId || !user || !role) return;
    try {
      const count = await restoreMissingSeedItems(householdId, user, role, items);
      if (count > 0) {
        showToast({ message: `${count} itens padrão restaurados` });
      }
    } catch (err) {
      reportError(err);
    }
  }, [householdId, user, role, items, reportError, showToast]);

  const missingDefaultCount = useMemo(() => {
    const existingIds = new Set(items.map((item) => item.id));
    return SEED_ITEMS.filter((seed) => !existingIds.has(seed.id)).length;
  }, [items]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredItems = useMemo(() => {
    if (!normalizedQuery) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.quantity.toLowerCase().includes(normalizedQuery) ||
        SECTOR_MAP[item.sectorId].name.toLowerCase().includes(normalizedQuery)
    );
  }, [items, normalizedQuery]);

  const whatsappUrl = useMemo(() => buildWhatsAppUrl(items, settings, true), [items, settings]);
  const mailtoUrl = useMemo(() => buildMailtoUrl(items, settings, true), [items, settings]);

  const openNewItemModal = useCallback(() => {
    const inferredSector: SectorId =
      activeTab === 'mantimento' ||
      activeTab === 'higiene' ||
      activeTab === 'limpeza' ||
      activeTab === 'frios'
        ? activeTab
        : 'mantimento';
    setDefaultModalSector(inferredSector);
    setEditingItem(null);
    setIsItemModalOpen(true);
  }, [activeTab]);

  const openEditItemModal = useCallback((item: ShoppingItem) => {
    setDefaultModalSector(item.sectorId);
    setEditingItem(item);
    setIsItemModalOpen(true);
  }, []);

  const visibleSectors = useMemo(() => {
    if (activeTab === 'todos') return SECTORS;
    if (activeTab === 'selecionados' || activeTab === 'faltam') return [];
    return SECTORS.filter((sector) => sector.id === activeTab);
  }, [activeTab]);

  const currentMonthTitle = useMemo(() => {
    const raw = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, []);

  // Tela de carregamento inicial
  if (!authReady) {
    return (
      <div className="min-h-[100dvh] bg-[#F6F6F3] flex items-center justify-center p-6">
        <p className="text-sm font-medium text-[#565E57]">Carregando lista...</p>
      </div>
    );
  }

  // Tela de escolha de perfil e login Google
  if (!user || !role) {
    return (
      <RoleAndAuthScreen
        selectedRole={role}
        isAuthenticated={Boolean(user)}
        isLoading={authLoading}
        authError={authError}
        initialInviteCode={pendingInviteCode}
        onSelectRole={(nextRole) => {
          setRole(nextRole);
          try {
            window.localStorage.setItem(ROLE_PREF_KEY, nextRole);
          } catch {
            // ignore
          }
        }}
        onSignInGoogle={(chosenRole, inviteCode) => void handleSignInGoogle(chosenRole, inviteCode)}
      />
    );
  }

  // Carregando/criando lista no Firestore
  if (householdLoading || !household) {
    return (
      <div className="min-h-[100dvh] bg-[#F6F6F3] flex flex-col items-center justify-center p-6 gap-2">
        <p className="text-base font-bold text-[#1F2421]">Sincronizando sua lista...</p>
        <p className="text-xs text-[#565E57]">
          Conectando em tempo real com o Firebase Firestore.
        </p>
      </div>
    );
  }

  const isWife = role === 'esposa';

  return (
    <div className="min-h-[100dvh] bg-[#F6F6F3] text-[#1F2421] flex flex-col">
      <OfflineIndicator />

      {/* Barra superior compacta (52px) */}
      <header className="sticky top-0 z-30 bg-[#F6F6F3]/95 backdrop-blur-md border-b border-[#E3E5DE] pt-safe">
        <div className="max-w-7xl mx-auto h-[52px] px-4 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => {
              setActiveTab('todos');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-[17px] font-bold tracking-tight text-[#1F2421] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Lista do Mês
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton variant="header" />
            </div>

            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'selecionados' ? 'todos' : 'selecionados')}
              className="min-h-[40px] px-2 rounded-lg text-xs sm:text-sm font-semibold text-[#15803D] hover:bg-[#E6F6EE] transition-colors whitespace-nowrap tabular-nums cursor-pointer"
            >
              {selectedCount} {selectedCount === 1 ? 'item' : 'itens'}
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label="Configurações e compartilhamento"
              className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#4B534C] hover:text-[#1F2421] hover:bg-black/5 transition-colors cursor-pointer"
            >
              <Settings className="w-5 h-5" strokeWidth={1.9} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-24 lg:pb-12 flex flex-col gap-4 sm:gap-5">
        {/* Banner de aviso em tempo real quando lista está pronta para compra */}
        <ReadyAlertBanner
          role={role}
          household={household}
          items={items}
          settings={settings}
          notificationPermission={notificationPermission}
          onRequestNotifications={() => void handleRequestNotifications()}
          onTestSound={playReadyChime}
          onOpenMarketMode={() => setActiveTab('selecionados')}
          onOpenCompleteConfirm={() => setIsCompleteModalOpen(true)}
        />

        {/* Cabeçalho do mês e ações conforme perfil (Esposa / Marido) */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#1F2421] leading-tight">
              Compras de {currentMonthTitle}
            </h1>
            <p className="text-sm text-[#565E57] mt-1 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="font-semibold text-[#1F2421] underline decoration-[#C1C7BF] underline-offset-2 cursor-pointer"
              >
                Perfil: {isWife ? 'Esposa' : 'Marido'}
              </button>
              <span aria-hidden="true" className="opacity-50">
                ·
              </span>
              <span>{items.length} itens salvos</span>
              <span aria-hidden="true" className="opacity-50">
                ·
              </span>
              <span className="font-semibold text-[#157150]">
                {selectedCount} {selectedCount === 1 ? 'selecionado' : 'selecionados'}
              </span>
              {boughtCount > 0 && (
                <>
                  <span aria-hidden="true" className="opacity-50">
                    ·
                  </span>
                  <span className="font-semibold text-[#184E84]">
                    {boughtCount} no carrinho
                  </span>
                </>
              )}
              {missingCount > 0 && (
                <>
                  <span aria-hidden="true" className="opacity-50">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('faltam')}
                    className="font-semibold text-[#8A5305] underline decoration-[#E2CFA8] underline-offset-2 cursor-pointer"
                  >
                    {missingCount} falta comprar
                  </button>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Ação principal desktop */}
            <div className="hidden lg:block">
              {isWife ? (
                <button
                  type="button"
                  onClick={() => void handleFinalizeAndNotify()}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <BellRing className="w-4 h-4" strokeWidth={2.2} />
                  <span>Finalizar lista e avisar</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('selecionados')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1D66B2] hover:bg-[#175494] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4" strokeWidth={2.2} />
                  <span>Modo mercado ({selectedCount})</span>
                </button>
              )}
            </div>

            {selectedCount > 0 ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C6DFCF] bg-white hover:bg-[#EFF8F2] text-[#135B41] text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            ) : null}

            {selectedCount > 0 ? (
              <a
                href={mailtoUrl}
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#D4D8D0] bg-white hover:bg-[#F3F4F0] text-[#1F2421] text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Mail className="w-4 h-4" />
                <span>E-mail</span>
              </a>
            ) : null}

            <button
              type="button"
              onClick={() => {
                if (selectedCount === 0) {
                  showToast({ message: 'Nenhum item está marcado no momento' });
                  return;
                }
                setIsCompleteModalOpen(true);
              }}
              className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                selectedCount > 0
                  ? 'border-[#E6C6C1] bg-[#FDEEEB] hover:bg-[#FADFD9] text-[#8B2B1F]'
                  : 'border-[#DDE0D9] bg-white/70 text-[#6F7770]'
              }`}
            >
              <CheckCheck className="w-4 h-4" strokeWidth={2.1} />
              <span>Concluir compra</span>
            </button>

            <button
              type="button"
              onClick={openNewItemModal}
              className="hidden lg:inline-flex min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1F2421] hover:bg-[#313834] text-white text-sm font-semibold items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.2} />
              <span>Novo item</span>
            </button>
          </div>
        </section>

        {/* Busca e abas rápidas por setor */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <nav
            aria-label="Navegação por setor"
            className="flex items-center gap-1 p-1 bg-[#EAECE6] rounded-xl overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={() => setActiveTab('todos')}
              className={`min-h-[40px] px-3.5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'todos'
                  ? 'bg-white text-[#1F2421] shadow-sm'
                  : 'text-[#525A53] hover:text-[#1F2421]'
              }`}
            >
              Todos
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('selecionados')}
              className={`min-h-[40px] px-3.5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors tabular-nums cursor-pointer ${
                activeTab === 'selecionados'
                  ? 'bg-[#1D66B2] text-white shadow-sm'
                  : 'text-[#184E84] hover:text-[#103860]'
              }`}
            >
              Modo mercado ({selectedCount})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('faltam')}
              className={`min-h-[40px] px-3.5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors tabular-nums cursor-pointer ${
                activeTab === 'faltam'
                  ? 'bg-[#B45309] text-white shadow-sm'
                  : 'text-[#8A5305] hover:text-[#6E490D]'
              }`}
            >
              {missingCount > 0 ? `Falta comprar (${missingCount})` : 'Falta comprar'}
            </button>

            {SECTORS.map((sector) => {
              const sectorSelected = items.filter(
                (item) => item.sectorId === sector.id && item.selected
              ).length;
              const isActive = activeTab === sector.id;
              return (
                <button
                  key={sector.id}
                  type="button"
                  onClick={() => setActiveTab(sector.id)}
                  className={`min-h-[40px] px-3 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#1F2421] shadow-sm'
                      : 'text-[#525A53] hover:text-[#1F2421]'
                  }`}
                >
                  <span aria-hidden="true" className="text-base leading-none">
                    {sector.emoji}
                  </span>
                  <span>{sector.shortName}</span>
                  {sectorSelected > 0 && (
                    <span className="text-xs font-semibold opacity-70 tabular-nums">
                      {sectorSelected}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="relative w-full md:w-64 lg:w-72 shrink-0">
            <Search
              className="w-4 h-4 text-[#6B736C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar item..."
              aria-label="Buscar item na lista"
              className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#DCE0D8] bg-white text-sm text-[#1F2421] placeholder:text-[#737B74] focus:outline-none focus:ring-2 focus:ring-[#1F2421]/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar busca"
                className="w-9 h-9 absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-lg text-[#5A625B] hover:bg-[#F3F4F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>

        {/* Conteúdo principal */}
        {activeTab === 'selecionados' ? (
          <MarketModeView
            role={role}
            items={filteredItems}
            settings={settings}
            onToggleBought={(item) => void handleToggleItemBought(item)}
            onEditItem={openEditItemModal}
            onShowAll={() => setActiveTab('todos')}
            onOpenCompleteConfirm={() => setIsCompleteModalOpen(true)}
          />
        ) : activeTab === 'faltam' ? (
          <MissingItemsView
            items={filteredItems}
            settings={settings}
            onMarkBought={(item) => void handleToggleItemBought(item)}
            onRemoveMissing={(item) => void handleClearItemMissing(item)}
            onEditItem={openEditItemModal}
            onShowAll={() => setActiveTab('todos')}
          />
        ) : normalizedQuery && filteredItems.length === 0 ? (
          <section className="rounded-2xl border border-[#E2E4DD] bg-white px-6 py-12 text-center max-w-xl mx-auto">
            <h2 className="text-base font-bold text-[#1F2421]">
              Nenhum item encontrado para &ldquo;{searchQuery.trim()}&rdquo;
            </h2>
            <p className="text-sm text-[#5A625B] mt-1.5">
              Você pode adicioná-lo rapidamente à lista compartilhada.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="min-h-[44px] px-4 rounded-xl border border-[#D4D8D0] bg-white text-sm font-semibold text-[#1F2421] cursor-pointer"
              >
                Limpar busca
              </button>
              <button
                type="button"
                onClick={openNewItemModal}
                className="min-h-[44px] px-4 rounded-xl bg-[#1F2421] text-white text-sm font-semibold cursor-pointer"
              >
                Adicionar novo item
              </button>
            </div>
          </section>
        ) : (
          <div
            className={`grid gap-4 sm:gap-5 items-start ${
              visibleSectors.length === 1
                ? 'grid-cols-1 max-w-2xl'
                : 'grid-cols-1 lg:grid-cols-2'
            }`}
          >
            {visibleSectors.map((sector) => {
              const sectorItems = filteredItems.filter((item) => item.sectorId === sector.id);
              if (normalizedQuery && sectorItems.length === 0) return null;
              return (
                <SectorCard
                  key={sector.id}
                  sector={sector}
                  items={sectorItems}
                  onToggleItem={(item) => void handleToggleItemSelected(item)}
                  onQuickAdd={(secId, name, qty) => void handleQuickAdd(secId, name, qty)}
                  onEditItem={openEditItemModal}
                  onToggleSectorAll={(secId, all) => void handleToggleSectorAll(secId, all)}
                />
              );
            })}
          </div>
        )}
      </main>

      {/* Barra fixa inferior mobile (zona do polegar, compacta) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#F6F6F3]/95 backdrop-blur-md border-t border-[#E0E2DA] px-4 pt-2 pb-safe">
        <div className="flex items-center gap-2.5">
          {isWife ? (
            <button
              type="button"
              onClick={() => void handleFinalizeAndNotify()}
              className={`flex-1 h-12 rounded-xl text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm whitespace-nowrap cursor-pointer ${
                selectedCount > 0 ? 'bg-[#15803D] active:bg-[#166534]' : 'bg-[#15803D]/60'
              }`}
            >
              <BellRing className="w-4 h-4 shrink-0" strokeWidth={2.2} />
              <span className="truncate tabular-nums">
                Finalizar e avisar ({selectedCount})
              </span>
            </button>
          ) : activeTab === 'selecionados' && selectedCount > 0 ? (
            <button
              type="button"
              onClick={() => setIsCompleteModalOpen(true)}
              className="flex-1 h-12 rounded-xl bg-[#1F2421] active:bg-[#313834] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm whitespace-nowrap cursor-pointer"
            >
              <CheckCheck className="w-4 h-4 shrink-0" strokeWidth={2.2} />
              <span className="truncate">Concluir compra</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('selecionados')}
              className="flex-1 h-12 rounded-xl bg-[#1D66B2] active:bg-[#175494] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm whitespace-nowrap cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4 shrink-0" strokeWidth={2.2} />
              <span className="truncate tabular-nums">
                Modo mercado ({selectedCount})
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={openNewItemModal}
            aria-label="Adicionar novo item"
            className="h-12 px-4 rounded-xl bg-[#1F2421] active:bg-[#313834] text-white text-sm font-semibold flex items-center justify-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
          >
            <Plus className="w-5 h-5" strokeWidth={2.2} />
            <span>Item</span>
          </button>
        </div>
      </div>

      {/* Janelas */}
      <ItemModal
        isOpen={isItemModalOpen}
        editingItem={editingItem}
        defaultSectorId={defaultModalSector}
        onClose={() => setIsItemModalOpen(false)}
        onSave={(data) => void handleSaveItemModal(data)}
        onDelete={(id) => void handleDeleteItem(id)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        role={role}
        household={household}
        settings={settings}
        missingDefaultCount={missingDefaultCount}
        notificationPermission={notificationPermission}
        soundEnabled={soundEnabled}
        onClose={() => setIsSettingsOpen(false)}
        onSaveSettings={(nextSettings) => {
          void saveShareSettings(householdId!, nextSettings)
            .then(() => showToast({ message: 'Contatos salvos para o casal' }))
            .catch(reportError);
        }}
        onChangeRole={handleSelectRole}
        onToggleSound={handleToggleSound}
        onTestSound={playReadyChime}
        onRequestNotifications={() => void handleRequestNotifications()}
        onJoinByCode={handleJoinByCode}
        onCopyInviteCode={() => void handleCopyInviteCode()}
        onRestoreDefaults={() => void handleRestoreDefaults()}
        onSignOut={() => void handleSignOut()}
      />

      <ConfirmCompleteModal
        isOpen={isCompleteModalOpen}
        selectedCount={selectedCount}
        boughtCount={boughtCount}
        unboughtItems={unboughtSelectedItems}
        onCancel={() => setIsCompleteModalOpen(false)}
        onConfirm={(mode) => void handleConfirmComplete(mode)}
      />

      {toast && (
        <Toast
          message={toast.message}
          actionLabel={toast.actionLabel}
          onAction={toast.onAction}
          onDismiss={dismissToast}
        />
      )}
    </div>
  );
}
