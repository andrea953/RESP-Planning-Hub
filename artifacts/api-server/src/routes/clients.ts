import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { db, clientPlansTable } from "@workspace/db";
import {
  CreateClientBody, CreateClientResponse, DeleteClientParams,
  GetClientParams, GetClientResponse, ListClientsResponse,
  UpdateClientBody, UpdateClientParams, UpdateClientResponse,
  CreateClientShareParams, CreateClientShareResponse, RevokeClientShareParams,
  GetSharedClientParams, GetSharedClientResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const publicClient = (client: typeof clientPlansTable.$inferSelect) => ({
  ...client,
  isShared: Boolean(client.shareTokenHash),
});

router.get("/shared/:token", async (req, res): Promise<void> => {
  res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" });
  const params = GetSharedClientParams.safeParse(req.params);
  if (!params.success) { res.status(404).json({ error: "Share link not found" }); return; }
  const [client] = await db.select().from(clientPlansTable)
    .where(eq(clientPlansTable.shareTokenHash, hashToken(params.data.token)));
  if (!client) { res.status(404).json({ error: "Share link not found" }); return; }
  res.json(GetSharedClientResponse.parse(client));
});

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (["POST", "PATCH", "PUT", "DELETE"].includes(req.method)) {
    const origin = req.get("origin");
    if (origin) {
      try {
        if (new URL(origin).host !== req.get("host")) {
          res.status(403).json({ error: "Cross-origin changes are not allowed" });
          return;
        }
      } catch {
        res.status(403).json({ error: "Invalid request origin" });
        return;
      }
    }
  }
  const ownerId = getAuth(req)?.userId;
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
  const clients = await db.select().from(clientPlansTable)
    .where(eq(clientPlansTable.ownerId, res.locals.ownerId))
    .orderBy(desc(clientPlansTable.updatedAt));
  res.json(ListClientsResponse.parse(clients.map(publicClient)));
});

router.post("/clients", async (req, res): Promise<void> => {
  const input = CreateClientBody.safeParse(req.body);
  if (!input.success || !cleanName(input.data.name)) {
    res.status(400).json({ error: "Enter a client name (up to 120 characters)" });
    return;
  }
  const [client] = await db.insert(clientPlansTable).values({
    ownerId: res.locals.ownerId,
    name: cleanName(input.data.name),
  }).returning();
  res.status(201).json(CreateClientResponse.parse(publicClient(client)));
});

router.get("/clients/:id", async (req, res): Promise<void> => {
  const params = GetClientParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid client ID" }); return; }
  const [client] = await db.select().from(clientPlansTable)
    .where(and(eq(clientPlansTable.id, params.data.id), eq(clientPlansTable.ownerId, res.locals.ownerId)));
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
  const [client] = await db.update(clientPlansTable).set({
    ...input.data,
    ...(input.data.name !== undefined ? { name: cleanName(input.data.name) } : {}),
    updatedAt: new Date(),
  }).where(and(eq(clientPlansTable.id, params.data.id), eq(clientPlansTable.ownerId, res.locals.ownerId)))
    .returning();
  if (!client) { res.status(404).json({ error: "Client not found" }); return; }
  res.json(UpdateClientResponse.parse(publicClient(client)));
});

router.post("/clients/:id/share", async (req, res): Promise<void> => {
  const params = CreateClientShareParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid client ID" }); return; }
  const token = randomBytes(32).toString("base64url");
  const [client] = await db.update(clientPlansTable)
    .set({ shareTokenHash: hashToken(token), updatedAt: new Date() })
    .where(and(eq(clientPlansTable.id, params.data.id), eq(clientPlansTable.ownerId, res.locals.ownerId)))
    .returning({ id: clientPlansTable.id });
  if (!client) { res.status(404).json({ error: "Client not found" }); return; }
  res.set("Cache-Control", "no-store");
  res.json(CreateClientShareResponse.parse({ token }));
});

router.delete("/clients/:id/share", async (req, res): Promise<void> => {
  const params = RevokeClientShareParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid client ID" }); return; }
  const [client] = await db.update(clientPlansTable)
    .set({ shareTokenHash: null, updatedAt: new Date() })
    .where(and(eq(clientPlansTable.id, params.data.id), eq(clientPlansTable.ownerId, res.locals.ownerId)))
    .returning({ id: clientPlansTable.id });
  if (!client) { res.status(404).json({ error: "Client not found" }); return; }
  res.sendStatus(204);
});

router.delete("/clients/:id", async (req, res): Promise<void> => {
  const params = DeleteClientParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid client ID" }); return; }
  const [client] = await db.delete(clientPlansTable)
    .where(and(eq(clientPlansTable.id, params.data.id), eq(clientPlansTable.ownerId, res.locals.ownerId)))
    .returning({ id: clientPlansTable.id });
  if (!client) { res.status(404).json({ error: "Client not found" }); return; }
  res.sendStatus(204);
});

export default router;