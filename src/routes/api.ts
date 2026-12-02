import { Router, type IRouter } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import {
  CreateClientBody,
  CreateClientResponse,
  CreateClientShareParams,
  CreateClientShareResponse,
  DeleteClientParams,
  GetClientParams,
  GetClientResponse,
  GetSharedClientParams,
  GetSharedClientResponse,
  HealthCheckResponse,
  ListClientsResponse,
  RevokeClientShareParams,
  UpdateClientBody,
  UpdateClientParams,
  UpdateClientResponse,
} from '../../lib/api-zod/src/generated/api.ts';
import {
  createClientForOwner,
  deleteClientForOwner,
  findSharedClientByTokenHash,
  getClientForOwner,
  listClientsByOwner,
  setClientShareTokenHash,
  updateClientForOwner,
} from '../db/client-plans.ts';
import type { ClientPlanRecord } from '../db/schema.ts';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';

const router: IRouter = Router();

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
const cleanName = (name: string) => name.trim();
const validSnapshotSize = (value: unknown) => JSON.stringify(value).length <= 250_000;

const publicClient = (client: ClientPlanRecord) => ({
  ...client,
  isShared: Boolean(client.shareTokenHash),
});

router.get('/healthz', (_req, res) => {
  res.json(HealthCheckResponse.parse({ status: 'ok' }));
});

router.get('/shared/:token', async (req, res): Promise<void> => {
  res.set({
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
  });
  const params = GetSharedClientParams.safeParse(req.params);
  if (!params.success) {
    res.status(404).json({ error: 'Share link not found' });
    return;
  }
  try {
    const client = await findSharedClientByTokenHash(hashToken(params.data.token));
    if (!client) {
      res.status(404).json({ error: 'Share link not found' });
      return;
    }
    res.json(GetSharedClientResponse.parse(client));
  } catch (error) {
    console.error('Failed to load shared client:', error);
    res.status(500).json({ error: 'Could not load shared client file. Please try again.' });
  }
});

// Origin protection + no-store cache headers + Firebase Auth for advisor routes
router.use('/clients', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
    const origin = req.get('origin');
    if (origin) {
      try {
        const originHost = new URL(origin).host;
        const reqHost = req.get('host');
        const forwardedHost = req.get('x-forwarded-host')?.split(',')[0]?.trim();
        if (originHost !== reqHost && originHost !== forwardedHost) {
          res.status(403).json({ error: 'Cross-origin changes are not allowed' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'Invalid request origin' });
        return;
      }
    }
  }
  next();
});

router.use('/clients', requireAuth);

router.get('/clients', async (req: AuthRequest, res): Promise<void> => {
  try {
    const clients = await listClientsByOwner(req.user!.uid);
    res.json(ListClientsResponse.parse(clients.map(publicClient)));
  } catch (error) {
    console.error('Failed to list clients:', error);
    res.status(500).json({ error: 'Could not load client files. Please try again.' });
  }
});

router.post('/clients', async (req: AuthRequest, res): Promise<void> => {
  const input = CreateClientBody.safeParse(req.body);
  if (!input.success || !cleanName(input.data.name)) {
    res.status(400).json({ error: 'Enter a client name (up to 120 characters)' });
    return;
  }
  try {
    const client = await createClientForOwner(req.user!.uid, cleanName(input.data.name));
    res.status(201).json(CreateClientResponse.parse(publicClient(client)));
  } catch (error) {
    console.error('Failed to create client:', error);
    res.status(500).json({ error: 'Could not create client file. Please try again.' });
  }
});

router.get('/clients/:id', async (req: AuthRequest, res): Promise<void> => {
  const params = GetClientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid client ID' });
    return;
  }
  try {
    const client = await getClientForOwner(params.data.id, req.user!.uid);
    if (!client) {
      res.status(404).json({ error: 'Client not found' });
      return;
    }
    res.json(GetClientResponse.parse(publicClient(client)));
  } catch (error) {
    console.error('Failed to load client:', error);
    res.status(500).json({ error: 'Could not load client file. Please try again.' });
  }
});

router.patch('/clients/:id', async (req: AuthRequest, res): Promise<void> => {
  const params = UpdateClientParams.safeParse(req.params);
  const input = UpdateClientBody.safeParse(req.body);
  if (
    !params.success ||
    !input.success ||
    !Object.keys(input.data).length ||
    (input.data.name !== undefined && !cleanName(input.data.name)) ||
    (input.data.savingsState !== undefined && !validSnapshotSize(input.data.savingsState)) ||
    (input.data.withdrawalInputs !== undefined && !validSnapshotSize(input.data.withdrawalInputs))
  ) {
    res.status(400).json({ error: 'Invalid client plan or plan is too large' });
    return;
  }
  try {
    const client = await updateClientForOwner(params.data.id, req.user!.uid, {
      ...(input.data.name !== undefined ? { name: cleanName(input.data.name) } : {}),
      ...(input.data.savingsState !== undefined ? { savingsState: input.data.savingsState } : {}),
      ...(input.data.withdrawalInputs !== undefined ? { withdrawalInputs: input.data.withdrawalInputs } : {}),
    });
    if (!client) {
      res.status(404).json({ error: 'Client not found' });
      return;
    }
    res.json(UpdateClientResponse.parse(publicClient(client)));
  } catch (error) {
    console.error('Failed to update client:', error);
    res.status(500).json({ error: 'Could not save client plan. Please try again.' });
  }
});

router.post('/clients/:id/share', async (req: AuthRequest, res): Promise<void> => {
  const params = CreateClientShareParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid client ID' });
    return;
  }
  const token = randomBytes(32).toString('base64url');
  try {
    const client = await setClientShareTokenHash(params.data.id, req.user!.uid, hashToken(token));
    if (!client) {
      res.status(404).json({ error: 'Client not found' });
      return;
    }
    res.set('Cache-Control', 'no-store');
    res.json(CreateClientShareResponse.parse({ token }));
  } catch (error) {
    console.error('Failed to create share link:', error);
    res.status(500).json({ error: 'Could not create share link. Please try again.' });
  }
});

router.delete('/clients/:id/share', async (req: AuthRequest, res): Promise<void> => {
  const params = RevokeClientShareParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid client ID' });
    return;
  }
  try {
    const client = await setClientShareTokenHash(params.data.id, req.user!.uid, null);
    if (!client) {
      res.status(404).json({ error: 'Client not found' });
      return;
    }
    res.sendStatus(204);
  } catch (error) {
    console.error('Failed to revoke share link:', error);
    res.status(500).json({ error: 'Could not revoke share link. Please try again.' });
  }
});

router.delete('/clients/:id', async (req: AuthRequest, res): Promise<void> => {
  const params = DeleteClientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: 'Invalid client ID' });
    return;
  }
  try {
    const client = await deleteClientForOwner(params.data.id, req.user!.uid);
    if (!client) {
      res.status(404).json({ error: 'Client not found' });
      return;
    }
    res.sendStatus(204);
  } catch (error) {
    console.error('Failed to delete client:', error);
    res.status(500).json({ error: 'Could not delete client file. Please try again.' });
  }
});

export default router;
