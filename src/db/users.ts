import { and, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { saveSlots, users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, displayName?: string | null) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName ?? null,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listUserSaveSlots(uid: string) {
  try {
    const rows = await db
      .select({
        id: saveSlots.id,
        slot: saveSlots.slot,
        heroName: saveSlots.heroName,
        archetype: saveSlots.archetype,
        tier: saveSlots.tier,
        level: saveSlots.level,
        score: saveSlots.score,
        payloadJson: saveSlots.payloadJson,
        updatedAt: saveSlots.updatedAt,
      })
      .from(saveSlots)
      .innerJoin(users, eq(saveSlots.userId, users.id))
      .where(eq(users.uid, uid));

    return rows;
  } catch (error) {
    console.error('Database query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function upsertUserSaveSlot(params: {
  uid: string;
  email: string;
  displayName?: string | null;
  slot: number;
  heroName: string;
  archetype: string;
  tier: number;
  level: number;
  score: number;
  payloadJson: string;
}) {
  try {
    const userRow = await getOrCreateUser(params.uid, params.email, params.displayName);
    const result = await db
      .insert(saveSlots)
      .values({
        userId: userRow.id,
        slot: params.slot,
        heroName: params.heroName,
        archetype: params.archetype,
        tier: params.tier,
        level: params.level,
        score: params.score,
        payloadJson: params.payloadJson,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [saveSlots.userId, saveSlots.slot],
        set: {
          heroName: params.heroName,
          archetype: params.archetype,
          tier: params.tier,
          level: params.level,
          score: params.score,
          payloadJson: params.payloadJson,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteUserSaveSlot(uid: string, slot: number): Promise<void> {
  try {
    const [userRow] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!userRow) return;
    await db
      .delete(saveSlots)
      .where(and(eq(saveSlots.userId, userRow.id), eq(saveSlots.slot, slot)));
  } catch (error) {
    console.error('Database query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
