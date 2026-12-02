import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { clientPlans, users } from './schema.ts';

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null,
  emailVerified = false,
) {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const result = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        displayName: displayName ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          ...(displayName !== undefined ? { displayName } : {}),
          updatedAt: new Date(),
        },
      })
      .returning();

    // Transfer any pre-imported client plans queued for this verified email address.
    if (emailVerified && normalizedEmail) {
      const importedUid = `imported:${normalizedEmail}`;
      if (importedUid !== uid) {
        const [importedUser] = await db
          .select({ uid: users.uid })
          .from(users)
          .where(eq(users.uid, importedUid));

        if (importedUser) {
          await db
            .update(clientPlans)
            .set({ ownerId: uid })
            .where(eq(clientPlans.ownerId, importedUid));
          await db.delete(users).where(eq(users.uid, importedUid));
        }
      }
    }

    return result[0];
  } catch (error) {
    console.error('Database query failed while syncing user:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}
