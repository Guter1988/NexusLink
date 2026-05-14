import Fastify from 'fastify';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { serializerCompiler, validatorCompiler, ZodTypeProvider } from 'fastify-type-provider-zod';
import { fileURLToPath } from 'url';
import { nanoid } from 'nanoid';
import { isValidFusionLinkUrl } from './utils/url-validator';
import { ClickService } from './services/ClickService';
import { CreditService } from './services/CreditService';
import { StatsService } from './services/StatsService';
import { DbMock } from './plugins/db.mock';
import { RedisMock } from './plugins/redis.mock';
import { config } from './config';
import { hash } from './utils/hash';

export function buildApp() {
  const app = Fastify({ logger: true }).withTypeProvider<ZodTypeProvider>();
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  const db = new DbMock();
  const redis = new RedisMock();
  const creditService = new CreditService(db);
  const clickService = new ClickService(db.clickRepo, creditService, redis);
  const statsService = new StatsService(db.clickRepo, db.ledgerRepo, db.linkRepo);

  // Mock Auth Middleware
  app.addHook('preHandler', async (req) => {
    // In production, this would verify a JWT
    (req as any).user = { id: req.headers['x-seller-id'] || 'default-seller' };
  });

  // 1. Create Link
  app.post('/api/links', {
    schema: {
      body: z.object({ url: z.string().url() })
    }
  }, async (req, reply) => {
    const { url } = req.body;
    const sellerId = (req as any).user.id;

    if (!isValidFusionLinkUrl(url)) {
      return reply.status(400).send({ error: 'Invalid FusionLink URL' });
    }

    const slug = nanoid(6);
    const link = await db.linkRepo.create({
      id: nanoid(),
      sellerId,
      slug,
      originalUrl: url,
      creatorFingerprintHash: hash(req.ip + (req.headers['user-agent'] || '')),
      createdAt: new Date()
    });

    await redis.set(`slug:${slug}`, url, 3600);
    return reply.status(201).send({
      shortUrl: `${config.BASE_URL}/s/${slug}`,
      slug
    });
  });

  // 2. Redirect
  app.get('/s/:slug', async (req, reply) => {
    const { slug } = req.params as { slug: string };
    let url = await redis.get(`slug:${slug}`);
    let link: any = null;

    if (!url) {
      link = await db.linkRepo.findBySlug(slug);
      if (!link) return reply.status(404).send({ error: 'Not found' });
      url = link.originalUrl;
      await redis.set(`slug:${slug}`, url, 3600);
    }

    reply.status(302).redirect(url);

    // Background process
    setImmediate(async () => {
      try {
        if (!link) link = await db.linkRepo.findBySlug(slug);
        if (link) {
          await clickService.handleIncomingClick(link, {
            ip: req.ip,
            ua: req.headers['user-agent'] || '',
            referer: req.headers['referer'],
            visitorId: (req as any).user?.id
          });
        }
      } catch (err) {
        app.log.error(err);
      }
    });
  });

  // 3. Stats
  app.get('/api/stats', async (req) => {
    const sellerId = (req as any).user.id;
    return await statsService.getDashboardData(sellerId); // Reusing logic or simplified version
  });

  // 4. Dashboard
  app.get('/api/dashboard/credits', async (req) => {
    const sellerId = (req as any).user.id;
    return await statsService.getDashboardData(sellerId);
  });

  // 5. Dashboard UI
  app.get('/dashboard', async (req, reply) => {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const html = fs.readFileSync(path.join(__dirname, 'dashboard.html'), 'utf8');
    reply.type('text/html').send(html);
  });

  return app;
}
