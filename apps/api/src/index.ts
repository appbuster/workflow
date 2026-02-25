import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import pino from 'pino';
import { registerUserRoutes } from './routes/user.js';
import { registerWorkspaceRoutes } from './routes/workspace.js';
import { registerPageRoutes } from './routes/page.js';
import { registerBlockRoutes } from './routes/block.js';
import { registerCommentRoutes } from './routes/comment.js';
import { registerTemplateRoutes } from './routes/template.js';
import { registerTagRoutes } from './routes/tag.js';
import { registerActivityRoutes } from './routes/activity.js';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });
const prisma = new PrismaClient();
const app = Fastify({ logger });

await app.register(cors, {
  origin: process.env.WEB_URL || 'http://localhost:3000',
  credentials: true,
});

app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  registerUserRoutes(app, prisma);
  registerWorkspaceRoutes(app, prisma);
  registerPageRoutes(app, prisma);
  registerBlockRoutes(app, prisma);
  registerCommentRoutes(app, prisma);
  registerTemplateRoutes(app, prisma);
  registerTagRoutes(app, prisma);
  registerActivityRoutes(app, prisma);

const port = parseInt(process.env.PORT || '3001');
const host = process.env.HOST || '0.0.0.0';

try {
  await app.listen({ port, host });
  logger.info(`API server running on ${host}:${port}`);
} catch (err) {
  logger.error(err);
  process.exit(1);
}
