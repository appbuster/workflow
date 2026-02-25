```typescript
import { FastifyInstance } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const BlockTypeEnum = z.enum(['text', 'heading', 'image', 'code', 'list', 'quote', 'divider']);

const BlockCreateSchema = z.object({
  id: z.string().min(1),
  type: BlockTypeEnum,
  content: z.string().optional(),
  position: z.number().int().min(0),
  properties: z.string().optional(),
  parentId: z.string().optional(),
  pageId: z.string().min(1),
  userId: z.string().min(1)
});

const BlockUpdateSchema = z.object({
  type: BlockTypeEnum.optional(),
  content: z.string().optional(),
  position: z.number().int().min(0).optional(),
  properties: z.string().optional(),
  parentId: z.string().optional(),
  pageId: z.string().optional(),
  userId: z.string().optional()
});

const BlockParamsSchema = z.object({
  id: z.string().min(1)
});

const BlockQuerySchema = z.object({
  pageId: z.string().optional(),
  type: BlockTypeEnum.optional(),
  parentId: z.string().optional(),
  limit: z.string().transform(val => parseInt(val)).pipe(z.number().int().min(1).max(100)).default('10'),
  offset: z.string().transform(val => parseInt(val)).pipe(z.number().int().min(0)).default('0')
});

interface AuditLog {
  action: string;
  entityType: string;
  entityId: string;
  userId?: string;
  changes?: any;
  timestamp: Date;
}

async function createAuditLog(prisma: PrismaClient, log: AuditLog) {
  try {
    console.log(`Audit Log: ${log.action} ${log.entityType} ${log.entityId}`, log);
  } catch (error) {
    console.error('Failed to create audit log:', error);
  }
}

export async function register(app: FastifyInstance, prisma: PrismaClient) {
  // List blocks
  app.get('/blocks', {
    schema: {
      querystring: BlockQuerySchema
    }
  }, async (request, reply) => {
    try {
      const { pageId, type, parentId, limit, offset } = request.query as z.infer<typeof BlockQuerySchema>;
      
      const where: any = {};
      if (pageId) where.pageId = pageId;
      if (type) where.type = type;
      if (parentId) where.parentId = parentId;

      const [blocks, total] = await Promise.all([
        prisma.block.findMany({
          where,
          include: {
            page: true,
            user: true
          },
          orderBy: [
            { position: 'asc' },
            { createdAt: 'desc' }
          ],
          take: limit,
          skip: offset
        }),
        prisma.block.count({ where })
      ]);

      return {
        data: blocks,
        meta: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total
        }
      };
    } catch (error) {
      app.log.error('Error fetching blocks:', error);
      reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Get block by ID
  app.get('/blocks/:id', {
    schema: {
      params: BlockParamsSchema
    }
  }, async (request, reply) => {
    try {
      const { id } = request.params as z.infer<typeof BlockParamsSchema>;

      const block = await prisma.block.findUnique({
        where: { id },
        include: {
          page: true,
          user: true
        }
      });

      if (!block) {
        reply.status(404).send({ error: 'Block not found' });
        return;
      }

      return { data: block };
    } catch (error) {
      app.log.error('Error fetching block:', error);
      reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Create block
  app.post('/blocks', {
    schema: {
      body: BlockCreateSchema
    }
  }, async (request, reply) => {
    try {
      const data = request.body as z.infer<typeof BlockCreateSchema>;

      // Check if page exists
      const page = await prisma.page.findUnique({ where: { id: data.pageId } });
      if (!page) {
        reply.status(400).send({ error: 'Page not found' });
        return;
      }

      // Check if user exists
      const user = await prisma.user.findUnique({ where: { id: data.userId } });
      if (!user) {
        reply.status(400).send({ error: 'User not found' });
        return;
      }

      // Check if parentId exists (if provided)
      if (data.parentId) {
        const parent = await prisma.block.findUnique({ where: { id: data.parentId } });
        if (!parent) {
          reply.status(400).send({ error: 'Parent block not found' });
          return;
        }
      }

      const block = await prisma.block.create({
        data: {
          ...data,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        include: {
          page: true,
          user: true
        }
      });

      await createAuditLog(prisma, {
        action: 'CREATE',
        entityType: 'Block',
        entityId: block.id,
        userId: data.userId,
        changes: data,
        timestamp: new Date()
      });

      reply.status(201).send({ data: block });
    } catch (error) {
      app.log.error('Error creating block:', error);
      if (error.code === 'P2002') {
        reply.status(409).send({ error: 'Block with this ID already exists' });
      } else {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  });

  // Update block
  app.put('/blocks/:id', {
    schema: {
      params: BlockParamsSchema,
      body: BlockUpdateSchema
    }
  }, async (request, reply) => {
    try {
      const { id } = request.params as z.infer<typeof BlockParamsSchema>;
      const updates = request.body as z.infer<typeof BlockUpdateSchema>;

      // Check if block exists
      const existingBlock = await prisma.block.findUnique({ where: { id } });
      if (!existingBlock) {
        reply.status(404).send({ error: 'Block not found' });
        return;
      }

      // Validate foreign key references if provided
      if (updates.pageId) {
        const page = await prisma.page.findUnique({ where: { id: updates.pageId } });
        if (!page) {
          reply.status(400).send({ error: 'Page not found' });
          return;
        }
      }

      if (updates.userId) {
        const user = await prisma.user.findUnique({ where: { id: updates.userId } });
        if (!user) {
          reply.status(400).send({ error: 'User not found' });
          return;
        }
      }

      if (updates.parentId) {
        const parent = await prisma.block.findUnique({ where: { id: updates.parentId } });
        if (!parent) {
          reply.status(400).send({ error: 'Parent block not found' });
          return;
        }
      }

      const block = await prisma.block.update({
        where: { id },
        data: {
          ...updates,
          updatedAt: new Date()
        },
        include: {
          page: true,
          user: true
        }
      });

      await createAuditLog(prisma, {
        action: 'UPDATE',
        entityType: 'Block',
        entityId: id,
        userId: updates.userId || existingBlock.userId,
        changes: updates,
        timestamp: new Date()
      });

      return { data: block };
    } catch (error) {
      app.log.error('Error updating block:', error);
      reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Delete block
  app.delete('/blocks/:id', {
    schema: {
      params: BlockParamsSchema
    }
  }, async (request, reply) => {
    try {
      const { id } = request.params as z.infer<typeof BlockParamsSchema>;

      // Check if block exists
      const existingBlock = await prisma.block.findUnique({ where: { id } });
      if (!existingBlock) {
        reply.status(404).send({ error: 'Block not found' });
        return;
      }

      await prisma.block.delete({
        where: { id }
      });

      await createAuditLog(prisma, {
        action: 'DELETE',
        entityType: 'Block',
        entityId: id,
        userId: existingBlock.userId,
        timestamp: new Date()
      });

      reply.status(204).send();
    } catch (error) {
      app.log.error('Error deleting block:', error);
      if (error.code === 'P2003') {
        reply.status(409).send({ error: 'Cannot delete block due to existing references' });
      } else {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  });
}
```