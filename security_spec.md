# Firestore Security Rules Specification & Red-Team Audit

## 1. Data Invariants
1. A `/users/{userId}` document may only be read (`get`), created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId`. Collection listing on `/users` is strictly disabled (`allow list: if false`).
2. A `/users/{userId}/gameState/{stateId}` document can only exist if the parent `/users/{userId}` profile document exists (Master Gate), `stateId` is one of `['slot_1', 'slot_2', 'slot_3']`, and `ownerId == request.auth.uid`.
3. `ownerId`, `uid`, `slot`, and `createdAt` are immutable once created. `createdAt` and `updatedAt` must equal `request.time`.
4. Every nested map (`settings`, `inventory`, `mapData`) enforces exact allowlisted keys via `.keys().hasAll(...) && .keys().hasOnly(...)` so shadow/ghost fields cannot be injected.
5. Every string and list has explicit upper size bounds to prevent resource exhaustion attacks.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated read/write**: Request without `request.auth` -> `PERMISSION_DENIED`.
2. **Unverified email write**: Request with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Cross-user access**: User B (`uid: "userB"`) reading or writing `/users/userA/gameState/slot_1` -> `PERMISSION_DENIED`.
4. **UID / OwnerId spoofing**: User A writing `ownerId: "userB"` or `uid: "userB"` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost field injection**: Adding `isAdmin: true` or `godMode: true` at root, inside `settings`, inside `inventory`, or inside `mapData` -> `PERMISSION_DENIED`.
6. **Invalid document ID poisoning**: Writing `/users/userA/gameState/../../../../etc` or `/users/userA/gameState/arbitrary_id` -> `PERMISSION_DENIED`.
7. **Orphaned subcollection write**: Creating `/users/userA/gameState/slot_1` before `/users/userA` exists -> `PERMISSION_DENIED`.
8. **Immutable field mutation**: Updating `createdAt`, `ownerId`, or `slot` on an existing document -> `PERMISSION_DENIED`.
9. **Client timestamp forgery**: Passing `updatedAt: Timestamp.fromMillis(0)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
10. **Type & range poisoning**: Setting `level: -5`, `level: "999"`, `score: -1`, `tier: 99`, or `settings.vfxQuality: "ultra_invalid"` -> `PERMISSION_DENIED`.
11. **Oversized string / list DoS**: Sending `heroName` > 64 chars or `inventory.lootInventory` > 500 elements -> `PERMISSION_DENIED`.
12. **Blanket collection listing**: Listing `/users` or listing `/users/userA/gameState` as User B -> `PERMISSION_DENIED`.
