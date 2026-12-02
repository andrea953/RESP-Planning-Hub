import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { db, isDbConnected, clientPlansTable, type ClientPlan } from "@workspace/db";
import {
  CreateClientBody, CreateClientResponse, DeleteClientParams,
  GetClientParams, GetClientResponse, ListClientsResponse,
  UpdateClientBody, UpdateClientParams, UpdateClientResponse,
  CreateClientShareParams, CreateClientShareResponse, RevokeClientShareParams,
  GetSharedClientParams, GetSharedClientResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
const clerkConfigured = Boolean(
  process.env.CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY,
);

// In-memory store used when DATABASE_URL is not configured in AI Studio preview
const memoryClients = new Map<string, ClientPlan>();

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const publicClient = (client: ClientPlan) => ({
  ...client,
  isShared: Boolean(client.shareTokenHash),
});

router.get("/shared/:token", async (req, res): Promise<void> => {
  res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" });
  const params = GetSharedClientParams.safeParse(req.params);
  if (!params.success) { res.status(404).json({ error: "Share link not found" }); return; }
  const tokenHash = hashToken(params.data.token);
  let client: ClientPlan | undefined;
  if (isDbConnected) {
    [client] = await db.select().from(clientPlansTable)
      .where(eq(clientPlansTable.shareTokenHash, tokenHash));
  } else {
    client = Array.from(memoryClients.values()).find((c) => c.shareTokenHash === tokenHash);
  }
  if (!client) { res.status(404).json({ error: "Share link not found" }); return; }
  res.json(GetSharedClientResponse.parse(client));
});

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (["POST", "PATCH", "PUT", "DELETE"].includes(req.method)) {
    const origin = req.get("origin");
    if (origin) {
      try {
        const originHost = new URL(origin).host;
        const reqHost = req.get("host");
        const forwardedHost = req.get("x-forwarded-host")?.split(",")[0]?.trim();
        if (originHost !== reqHost && originHost !== forwardedHost) {
          res.status(403).json({ error: "Cross-origin changes are not allowed" });
          return;
        }
      } catch {
        res.status(403).json({ error: "Invalid request origin" });
        return;
      }
    }
  }
  const ownerId = clerkConfigured ? getAuth(req)?.userId : "local-advisor";
  if (!ownerId) {
    res.status(401).json({ error: "Sign in to access clients" });
    return;
  }
  res.locals.ownerId = ownerId;
  next();
});

const cleanName = (name: string) => name.trim();
const validSnapshotSize = (value: unknown) => JSON.stringify(value).length <= 250_000;

router.get("/clients", async (_req, res): Promise<void> => {
  const ownerId = res.locals.ownerId as string;
  let clients: ClientPlan[];
  if (isDbConnected) {
    clients = await db.select().from(clientPlansTable)
      .where(eq(clientPlansTable.ownerId, ownerId))
      .orderBy(desc(clientPlansTable.updatedAt));
  } else {
    clients = Array.from(memoryClients.values())
      .filter((c) => c.ownerId === ownerId)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }
  res.json(ListClientsResponse.parse(clients.map(publicClient)));
});

router.post("/clients", async (req, res): Promise<void> => {
  const input = CreateClientBody.safeParse(req.body);
  if (!input.success || !cleanName(input.data.name)) {
    res.status(400).json({ error: "Enter a client name (up to 120 characters)" });
    return;
  }
  const ownerId = res.locals.ownerId as string;
  let client: ClientPlan;
  if (isDbConnected) {
    [client] = await db.insert(clientPlansTable).values({
      ownerId,
      name: cleanName(input.data.name),
    }).returning();
  } else {
    const now = new Date();
    client = {
      id: randomUUID(),
      ownerId,
      name: cleanName(input.data.name),
      savingsState: null,
      withdrawalInputs: null,
      shareTokenHash: null,
      createdAt: now,
      updatedAt: now,
    };
    memoryClients.set(client.id, client);
  }
  res.status(201).json(CreateClientResponse.parse(publicClient(client)));
});

router.get("/clients/:id", async (req, res): Promise<void> => {
  const params = GetClientParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid client ID" }); return; }
  const ownerId = res.locals.ownerId as string;
  let client: ClientPlan | undefined;
  if (isDbConnected) {
    [client] = await db.select().from(clientPlansTable)
      .where(and(eq(clientPlansTable.id, params.data.id), eq(clientPlansTable.ownerId, ownerId)));
  } else {
    const found = memoryClients.get(params.data.id);
    if (found && found.ownerId === ownerId) client = found;
  }
  if (!client) { res.status(404).json({ error: "Client not found" }); return; }
  res.json(GetClientResponse.parse(publicClient(client)));
});

router.patch("/clients/:id", async (req, res): Promise<void> => {
  const params = UpdateClientParams.safeParse(req.params);
  const input = UpdateClientBody.safeParse(req.body);
  if (!params.success || !input.success || !Object.keys(input.data).length ||
      (input.data.name !== undefined && !cleanName(input.data.name)) ||
      (input.data.savingsState !== undefined && !validSnapshotSize(input.data.savingsState)) ||
      (input.data.withdrawalInputs !== undefined && !validSnapshotSize(input.data.withdrawalInputs))) {
    res.status(400).json({ error: "Invalid client plan or plan is too large" });
    return;
  }
  const ownerId = res.locals.ownerId as string;
  let client: ClientPlan | undefined;
  if (isDbConnected) {
    [client] = await db.update(clientPlansTable).set({
      ...input.data,
      ...(input.data.name !== undefined ? { name: cleanName(input.data.name) } : {}),
      updatedAt: new Date(),
    }).where(and(eq(clientPlansTable.id, params.data.id), eq(clientPlansTable.ownerId, ownerId)))
      .returning();
  } else {
    const existing = memoryClients.get(params.data.id);
    if (existing && existing.ownerId === ownerId) {
      client = {
        ...existing,
        ...(input.data.name !== undefined ? { name: cleanName(input.data.name) } : {}),
        ...(input.data.savingsState !== undefined ? { savingsState: input.data.savingsState } : {}),
        ...(input.data.withdrawalInputs !== undefined ? { withdrawalInputs: input.data.withdrawalInputs } : {}),
        updatedAt: new Date(),
      };
      memoryClients.set(client.id, client);
    }
  }
  if (!client) { res.status(404).json({ error: "Client not found" }); return; }
  res.json(UpdateClientResponse.parse(publicClient(client)));
});

router.post("/clients/:id/share", async (req, res): Promise<void> => {
  const params = CreateClientShareParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid client ID" }); return; }
  const ownerId = res.locals.ownerId as string;
  const token = randomBytes(32).toString("base64url");
  let foundId: string | undefined;
  if (isDbConnected) {
    const [client] = await db.update(clientPlansTable)
      .set({ shareTokenHash: hashToken(token), updatedAt: new Date() })
      .where(and(eq(clientPlansTable.id, params.data.id), eq(clientPlansTable.ownerId, ownerId)))
      .returning({ id: clientPlansTable.id });
    foundId = client?.id;
  } else {
    const existing = memoryClients.get(params.data.id);
    if (existing && existing.ownerId === ownerId) {
      memoryClients.set(existing.id, { ...existing, shareTokenHash: hashToken(token), updatedAt: new Date() });
      foundId = existing.id;
    }
  }
  if (!foundId) { res.status(404).json({ error: "Client not found" }); return; }
  res.set("Cache-Control", "no-store");
  res.json(CreateClientShareResponse.parse({ token }));
});

router.delete("/clients/:id/share", async (req, res): Promise<void> => {
  const params = RevokeClientShareParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid client ID" }); return; }
  const ownerId = res.locals.ownerId as string;
  let foundId: string | undefined;
  if (isDbConnected) {
    const [client] = await db.update(clientPlansTable)
      .set({ shareTokenHash: null, updatedAt: new Date() })
      .where(and(eq(clientPlansTable.id, params.data.id), eq(clientPlansTable.ownerId, ownerId)))
      .returning({ id: clientPlansTable.id });
    foundId = client?.id;
  } else {
    const existing = memoryClients.get(params.data.id);
    if (existing && existing.ownerId === ownerId) {
      memoryClients.set(existing.id, { ...existing, shareTokenHash: null, updatedAt: new Date() });
      foundId = existing.id;
    }
  }
  if (!foundId) { res.status(404).json({ error: "Client not found" }); return; }
  res.sendStatus(204);
});

router.delete("/clients/:id", async (req, res): Promise<void> => {
  const params = DeleteClientParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid client ID" }); return; }
  const ownerId = res.locals.ownerId as string;
  let foundId: string | undefined;
  if (isDbConnected) {
    const [client] = await db.delete(clientPlansTable)
      .where(and(eq(clientPlansTable.id, params.data.id), eq(clientPlansTable.ownerId, ownerId)))
      .returning({ id: clientPlansTable.id });
    foundId = client?.id;
  } else {
    const existing = memoryClients.get(params.data.id);
    if (existing && existing.ownerId === ownerId) {
      memoryClients.delete(existing.id);
      foundId = existing.id;
    }
  }
  if (!foundId) { res.status(404).json({ error: "Client not found" }); return; }
  res.sendStatus(204);
});

export default router;