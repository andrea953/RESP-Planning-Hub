import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { clientPlans, type ClientPlanRecord } from './schema.ts';

export async function findSharedClientByTokenHash(tokenHash: string): Promise<ClientPlanRecord | undefined> {
  try {
    const [client] = await db
      .select()
      .from(clientPlans)
      .where(eq(clientPlans.shareTokenHash, tokenHash));
    return client;
  } catch (error) {
    console.error('Database query failed in findSharedClientByTokenHash:', error);
    throw new Error('Failed to load shared client plan.', { cause: error });
  }
}

export async function listClientsByOwner(ownerId: string): Promise<ClientPlanRecord[]> {
  try {
    return await db
      .select()
      .from(clientPlans)
      .where(eq(clientPlans.ownerId, ownerId))
      .orderBy(desc(clientPlans.updatedAt));
  } catch (error) {
    console.error('Database query failed in listClientsByOwner:', error);
    throw new Error('Failed to load client plans.', { cause: error });
  }
}

export async function createClientForOwner(ownerId: string, name: string): Promise<ClientPlanRecord> {
  try {
    const [client] = await db
      .insert(clientPlans)
      .values({ ownerId, name })
      .returning();
    return client;
  } catch (error) {
    console.error('Database query failed in createClientForOwner:', error);
    throw new Error('Failed to create client plan.', { cause: error });
  }
}

export async function getClientForOwner(id: string, ownerId: string): Promise<ClientPlanRecord | undefined> {
  try {
    const [client] = await db
      .select()
      .from(clientPlans)
      .where(and(eq(clientPlans.id, id), eq(clientPlans.ownerId, ownerId)));
    return client;
  } catch (error) {
    console.error('Database query failed in getClientForOwner:', error);
    throw new Error('Failed to load client plan.', { cause: error });
  }
}

export async function updateClientForOwner(
  id: string,
  ownerId: string,
  updates: {
    name?: string;
    savingsState?: Record<string, unknown> | null;
    withdrawalInputs?: Record<string, unknown> | null;
  },
): Promise<ClientPlanRecord | undefined> {
  try {
    const [client] = await db
      .update(clientPlans)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(and(eq(clientPlans.id, id), eq(clientPlans.ownerId, ownerId)))
      .returning();
    return client;
  } catch (error) {
    console.error('Database query failed in updateClientForOwner:', error);
    throw new Error('Failed to save client plan.', { cause: error });
  }
}

export async function setClientShareTokenHash(
  id: string,
  ownerId: string,
  shareTokenHash: string | null,
): Promise<{ id: string } | undefined> {
  try {
    const [client] = await db
      .update(clientPlans)
      .set({ shareTokenHash, updatedAt: new Date() })
      .where(and(eq(clientPlans.id, id), eq(clientPlans.ownerId, ownerId)))
      .returning({ id: clientPlans.id });
    return client;
  } catch (error) {
    console.error('Database query failed in setClientShareTokenHash:', error);
    throw new Error('Failed to update share link.', { cause: error });
  }
}

export async function deleteClientForOwner(
  id: string,
  ownerId: string,
): Promise<{ id: string } | undefined> {
  try {
    const [client] = await db
      .delete(clientPlans)
      .where(and(eq(clientPlans.id, id), eq(clientPlans.ownerId, ownerId)))
      .returning({ id: clientPlans.id });
    return client;
  } catch (error) {
    console.error('Database query failed in deleteClientForOwner:', error);
    throw new Error('Failed to delete client plan.', { cause: error });
  }
}
