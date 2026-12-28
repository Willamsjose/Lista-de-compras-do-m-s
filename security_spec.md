# Security Specification — Lista de Compras Mensal (Compartilhada)

## 1. Data Invariants
1. Every shopping item belongs to an existing `households/{householdId}` document and can only be read, created, updated, or deleted by UIDs in that household's `memberIds` array (max 5 members).
2. A household document's `ownerId`, `inviteCode`, and `createdAt` are immutable after creation.
3. A user may only join a household via `households/{householdId}/members/{uid}` when they hold a valid `inviteCodes/{code}` document referencing that exact `householdId`.
4. `users/{uid}` contains no PII (no email or phone) and is strictly readable and writable only by `request.auth.uid == uid`.
5. `households/{householdId}/settings/share` isolates optional WhatsApp/email contact fields strictly to household members.
6. Timestamps (`createdAt`, `updatedAt`, `readyAt`, `lastCompletedAt`, `joinedAt`) must equal `request.time`.
7. `status` transitions only between `"planejamento"` and `"pronta_para_compra"`.
8. Document IDs must match `^[a-zA-Z0-9_\-]+$` (<= 128 chars) and invite codes must match `^[A-Z0-9]{6}$`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated read of household items**: `GET /households/h1/items/i1` with `auth: null` -> `PERMISSION_DENIED`.
2. **Stranger listing households**: `LIST /households` without matching `memberIds` -> `PERMISSION_DENIED`.
3. **Shadow field on item create**: `{ name: "arroz", ..., isAdmin: true }` -> `PERMISSION_DENIED`.
4. **Spoofed `addedByUid`**: Creating item with `addedByUid: "other-uid"` -> `PERMISSION_DENIED`.
5. **Invalid sector enum**: `{ sectorId: "eletronicos", ... }` -> `PERMISSION_DENIED`.
6. **Oversized item name (> 120 chars)**: `{ name: "a".repeat(200), ... }` -> `PERMISSION_DENIED`.
7. **Forged client timestamp**: `createdAt: "2020-01-01T00:00:00Z"` -> `PERMISSION_DENIED`.
8. **Invalid invite code join**: Creating `members/{uid}` with `joinCode: "ZZZZZZ"` -> `PERMISSION_DENIED`.
9. **Self-assigning `isOwner: true` on join**: Partner joining with `isOwner: true` -> `PERMISSION_DENIED`.
10. **Reading another user's `users/{otherUid}` doc** -> `PERMISSION_DENIED`.
11. **Listing `inviteCodes` collection** to enumerate households -> `PERMISSION_DENIED`.
12. **Unverified email write**: Creating/updating item with `email_verified: false` -> `PERMISSION_DENIED`.
