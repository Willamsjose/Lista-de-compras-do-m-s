import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { generateInviteCode, SEED_ITEMS } from '../data/initialData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { AppSettings, SectorId, ShoppingItem, UserRole } from '../types';

function safeDisplayName(user: User, role: UserRole): string {
  const fallback = role === 'esposa' ? 'Esposa' : 'Marido';
  const raw = (user.displayName || '').trim();
  return (raw || fallback).slice(0, 80);
}

function makeHouseholdId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `casa-${Date.now().toString(36)}-${rand}`;
}

function makeItemId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `item-${Date.now().toString(36)}-${rand}`;
}

export async function findOrCreateUserHousehold(
  user: User,
  role: UserRole
): Promise<string> {
  const uid = user.uid;
  const displayName = safeDisplayName(user, role);

  // 1. Verifica ponteiro em users/{uid}
  const userRef = doc(db, 'users', uid);
  try {
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      const householdId = userSnap.data().householdId;
      if (typeof householdId === 'string' && householdId.length > 0) {
        const hhSnap = await getDoc(doc(db, 'households', householdId));
        if (hhSnap.exists()) {
          return householdId;
        }
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  // 2. Fallback: busca alguma lista onde o uid já é membro
  try {
    const q = query(
      collection(db, 'households'),
      where('memberIds', 'array-contains', uid),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const existingHouseholdId = snap.docs[0].id;
      await setDoc(userRef, {
        uid,
        householdId: existingHouseholdId,
        preferredRole: role,
        displayName,
        updatedAt: serverTimestamp(),
      });
      return existingHouseholdId;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'households');
  }

  // 3. Cria nova lista compartilhada e popula os 45 itens pré-cadastrados (uma única vez)
  return createHouseholdWithSeed(user, role);
}

export async function createHouseholdWithSeed(
  user: User,
  role: UserRole
): Promise<string> {
  const uid = user.uid;
  const displayName = safeDisplayName(user, role);
  const householdId = makeHouseholdId();
  const inviteCode = generateInviteCode();

  const householdRef = doc(db, 'households', householdId);
  const memberRef = doc(db, 'households', householdId, 'members', uid);
  const inviteRef = doc(db, 'inviteCodes', inviteCode);
  const userRef = doc(db, 'users', uid);

  // Batch 1: cria household + member + inviteCode + user pointer atomicamente
  try {
    const batch1 = writeBatch(db);
    batch1.set(householdRef, {
      name: 'Nossa Casa',
      ownerId: uid,
      memberIds: [uid],
      inviteCode,
      status: 'planejamento',
      readyCount: 0,
      readyByRole: '',
      readyByName: '',
      seeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch1.set(memberRef, {
      uid,
      role,
      displayName,
      isOwner: true,
      joinedAt: serverTimestamp(),
    });
    batch1.set(inviteRef, {
      householdId,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    batch1.set(userRef, {
      uid,
      householdId,
      preferredRole: role,
      displayName,
      updatedAt: serverTimestamp(),
    });
    await batch1.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `households/${householdId}`);
  }

  // Batch 2: cria settings/share e semeia os 45 itens pré-cadastrados uma única vez
  try {
    const batch2 = writeBatch(db);
    batch2.set(doc(db, 'households', householdId, 'settings', 'share'), {
      whatsappNumber: '',
      emailRecipient: '',
      recipientName: '',
      updatedAt: serverTimestamp(),
    });

    for (const seed of SEED_ITEMS) {
      batch2.set(doc(db, 'households', householdId, 'items', seed.id), {
        name: seed.name.slice(0, 120),
        quantity: seed.quantity.slice(0, 40),
        sectorId: seed.sectorId,
        selected: false,
        bought: false,
        missing: false,
        isCustom: false,
        addedByUid: uid,
        addedByRole: role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch2.update(householdRef, {
      seeded: true,
      updatedAt: serverTimestamp(),
    });
    await batch2.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `households/${householdId}/items`);
  }

  return householdId;
}

export async function joinHouseholdByCode(
  user: User,
  role: UserRole,
  rawCode: string
): Promise<{ ok: true; householdId: string } | { ok: false; message: string }> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) {
    return { ok: false, message: 'Digite um código válido com 6 letras ou números.' };
  }

  const uid = user.uid;
  const displayName = safeDisplayName(user, role);

  let householdId = '';
  try {
    const inviteSnap = await getDoc(doc(db, 'inviteCodes', code));
    if (!inviteSnap.exists()) {
      return { ok: false, message: 'Código não encontrado. Confira com quem compartilhou a lista.' };
    }
    householdId = String(inviteSnap.data().householdId || '');
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `inviteCodes/${code}`);
  }

  if (!householdId) {
    return { ok: false, message: 'Convite inválido.' };
  }

  // Verifica se já pertence à lista
  const householdRef = doc(db, 'households', householdId);
  try {
    const hhSnap = await getDoc(householdRef);
    if (hhSnap.exists()) {
      const members: string[] = Array.isArray(hhSnap.data().memberIds)
        ? hhSnap.data().memberIds
        : [];
      if (members.includes(uid)) {
        await setDoc(doc(db, 'users', uid), {
          uid,
          householdId,
          preferredRole: role,
          displayName,
          updatedAt: serverTimestamp(),
        });
        return { ok: true, householdId };
      }
      if (members.length >= 5) {
        return { ok: false, message: 'Esta lista atingiu o limite máximo de participantes.' };
      }
    }
  } catch {
    // Ainda não é membro — esperado para o parceiro que está entrando agora!
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'households', householdId, 'members', uid), {
      uid,
      role,
      displayName,
      isOwner: false,
      joinCode: code,
      joinedAt: serverTimestamp(),
    });
    batch.update(householdRef, {
      memberIds: arrayUnion(uid),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid), {
      uid,
      householdId,
      preferredRole: role,
      displayName,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, householdId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `households/${householdId}/members/${uid}`);
  }
}

export async function saveUserRolePreference(
  user: User,
  householdId: string,
  role: UserRole
): Promise<void> {
  const uid = user.uid;
  const displayName = safeDisplayName(user, role);
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      preferredRole: role,
      displayName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    // Se ainda não existe users/{uid}, tenta criar
    try {
      await setDoc(doc(db, 'users', uid), {
        uid,
        householdId,
        preferredRole: role,
        displayName,
        updatedAt: serverTimestamp(),
      });
    } catch {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  try {
    await updateDoc(doc(db, 'households', householdId, 'members', uid), {
      role,
      displayName,
    });
  } catch {
    // Se membro não existir por algum edge case, ignora silenciosamente
  }
}

export async function addShoppingItem(
  householdId: string,
  user: User,
  role: UserRole,
  data: { name: string; quantity: string; sectorId: SectorId; selected: boolean; missing?: boolean }
): Promise<void> {
  const itemId = makeItemId();
  const path = `households/${householdId}/items/${itemId}`;
  try {
    await setDoc(doc(db, 'households', householdId, 'items', itemId), {
      name: data.name.trim().slice(0, 120),
      quantity: data.quantity.trim().slice(0, 40),
      sectorId: data.sectorId,
      selected: data.selected,
      bought: false,
      missing: data.selected ? Boolean(data.missing) : false,
      isCustom: true,
      addedByUid: user.uid,
      addedByRole: role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateShoppingItemDetails(
  householdId: string,
  itemId: string,
  data: {
    name: string;
    quantity: string;
    sectorId: SectorId;
    selected: boolean;
    bought: boolean;
    missing: boolean;
  }
): Promise<void> {
  const path = `households/${householdId}/items/${itemId}`;
  try {
    await updateDoc(doc(db, 'households', householdId, 'items', itemId), {
      name: data.name.trim().slice(0, 120),
      quantity: data.quantity.trim().slice(0, 40),
      sectorId: data.sectorId,
      selected: data.selected,
      bought: data.selected ? data.bought : false,
      missing: data.selected && !data.bought ? data.missing : false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleItemSelected(
  householdId: string,
  item: ShoppingItem
): Promise<void> {
  const nextSelected = !item.selected;
  const path = `households/${householdId}/items/${item.id}`;
  try {
    await updateDoc(doc(db, 'households', householdId, 'items', item.id), {
      selected: nextSelected,
      bought: nextSelected ? item.bought : false,
      missing: nextSelected ? item.missing : false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleItemBought(
  householdId: string,
  item: ShoppingItem
): Promise<void> {
  const nextBought = !item.bought;
  const path = `households/${householdId}/items/${item.id}`;
  try {
    await updateDoc(doc(db, 'households', householdId, 'items', item.id), {
      selected: item.selected,
      bought: nextBought,
      missing: nextBought ? false : item.missing,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function clearItemMissingFlag(
  householdId: string,
  item: ShoppingItem
): Promise<void> {
  const path = `households/${householdId}/items/${item.id}`;
  try {
    await updateDoc(doc(db, 'households', householdId, 'items', item.id), {
      selected: false,
      bought: false,
      missing: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleSectorItemsSelected(
  householdId: string,
  itemsInSector: ShoppingItem[],
  shouldSelectAll: boolean
): Promise<void> {
  const toChange = itemsInSector.filter((item) => item.selected !== shouldSelectAll);
  if (toChange.length === 0) return;

  const path = `households/${householdId}/items`;
  try {
    const batch = writeBatch(db);
    for (const item of toChange) {
      batch.update(doc(db, 'households', householdId, 'items', item.id), {
        selected: shouldSelectAll,
        bought: shouldSelectAll ? item.bought : false,
        missing: shouldSelectAll ? item.missing : false,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteShoppingItem(
  householdId: string,
  itemId: string
): Promise<void> {
  const path = `households/${householdId}/items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'households', householdId, 'items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function markListReadyForPurchase(
  householdId: string,
  user: User,
  role: UserRole,
  selectedCount: number
): Promise<void> {
  const path = `households/${householdId}`;
  try {
    await updateDoc(doc(db, 'households', householdId), {
      status: 'pronta_para_compra',
      readyCount: Math.max(0, Math.min(1000, Math.round(selectedCount))),
      readyAt: serverTimestamp(),
      readyByRole: role,
      readyByName: safeDisplayName(user, role),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function completePurchaseAndReset(
  householdId: string,
  items: ShoppingItem[],
  mode: 'keep_missing' | 'clear_all' = 'clear_all'
): Promise<void> {
  const activeItems = items.filter((item) => item.selected || item.bought || item.missing);
  const path = `households/${householdId}`;
  try {
    const batch = writeBatch(db);
    for (const item of activeItems) {
      const shouldKeepMissing = mode === 'keep_missing' && item.selected && !item.bought;
      if (shouldKeepMissing) {
        batch.update(doc(db, 'households', householdId, 'items', item.id), {
          selected: true,
          bought: false,
          missing: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(doc(db, 'households', householdId, 'items', item.id), {
          selected: false,
          bought: false,
          missing: false,
          updatedAt: serverTimestamp(),
        });
      }
    }
    batch.update(doc(db, 'households', householdId), {
      status: 'planejamento',
      readyCount: 0,
      readyByRole: '',
      readyByName: '',
      lastCompletedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function restoreItemsSelection(
  householdId: string,
  itemSnapshots: Array<{ id: string; selected: boolean; bought: boolean; missing: boolean }>
): Promise<void> {
  if (itemSnapshots.length === 0) return;
  const path = `households/${householdId}/items`;
  try {
    const batch = writeBatch(db);
    for (const snap of itemSnapshots) {
      batch.update(doc(db, 'households', householdId, 'items', snap.id), {
        selected: snap.selected,
        bought: snap.bought,
        missing: snap.missing,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveShareSettings(
  householdId: string,
  settings: AppSettings
): Promise<void> {
  const path = `households/${householdId}/settings/share`;
  try {
    await setDoc(doc(db, 'households', householdId, 'settings', 'share'), {
      whatsappNumber: settings.whatsappNumber.trim().slice(0, 30),
      emailRecipient: settings.emailRecipient.trim().slice(0, 120),
      recipientName: settings.recipientName.trim().slice(0, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function restoreMissingSeedItems(
  householdId: string,
  user: User,
  role: UserRole,
  existingItems: ShoppingItem[]
): Promise<number> {
  const existingIds = new Set(existingItems.map((item) => item.id));
  const missing = SEED_ITEMS.filter((seed) => !existingIds.has(seed.id));
  if (missing.length === 0) return 0;

  const path = `households/${householdId}/items`;
  try {
    const batch = writeBatch(db);
    for (const seed of missing) {
      batch.set(doc(db, 'households', householdId, 'items', seed.id), {
        name: seed.name.slice(0, 120),
        quantity: seed.quantity.slice(0, 40),
        sectorId: seed.sectorId,
        selected: false,
        bought: false,
        missing: false,
        isCustom: false,
        addedByUid: user.uid,
        addedByRole: role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
