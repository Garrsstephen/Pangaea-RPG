/**
 * Firestore Security Rules "Dirty Dozen" Verification Suite
 * Designed to run against the Firebase Emulator Suite (`@firebase/rules-unit-testing`).
 */
export interface DirtyDozenCase {
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  authUid: string | null;
  emailVerified?: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    name: '1. Unauthenticated read on user profile',
    path: '/users/userA',
    operation: 'get',
    authUid: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified email create on user profile',
    path: '/users/userA',
    operation: 'create',
    authUid: 'userA',
    emailVerified: false,
    payload: { uid: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Cross-user read on gameState slot',
    path: '/users/userA/gameState/slot_1',
    operation: 'get',
    authUid: 'userB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. OwnerId spoofing on gameState create',
    path: '/users/userA/gameState/slot_1',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userB', slot: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Shadow field injection (isAdmin: true) in UserProfile',
    path: '/users/userA',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { uid: 'userA', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Invalid stateId path poisoning',
    path: '/users/userA/gameState/slot_99',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', slot: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Orphaned gameState write without parent /users/{uid}',
    path: '/users/orphanUser/gameState/slot_1',
    operation: 'create',
    authUid: 'orphanUser',
    emailVerified: true,
    payload: { ownerId: 'orphanUser', slot: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Immutable ownerId mutation on update',
    path: '/users/userA/gameState/slot_1',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Client timestamp forgery instead of request.time',
    path: '/users/userA',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { uid: 'userA', createdAt: new Date(0), updatedAt: new Date(0) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Negative level & invalid vfxQuality type poisoning',
    path: '/users/userA/gameState/slot_1',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    payload: { level: -10, score: -5 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Oversized heroName > 64 chars resource poisoning',
    path: '/users/userA/gameState/slot_1',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    payload: { heroName: 'X'.repeat(250) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Blanket /users collection list query',
    path: '/users',
    operation: 'list',
    authUid: 'userA',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
];
