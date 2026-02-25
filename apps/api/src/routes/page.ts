```typescript
import { FastifyInstance } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const PageSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string().optional(),
  parentId: z.string().optional(),
  position: z.number(),
  icon: z.string().optional(),
  coverImage: z.string().optional(),
  isPublished: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
  viewCount: z.number(),
  userId: z.string(),
  workspaceId: z.string(),
});

const CreatePageSchema = z.object({
  title: z.string().min(1),
  content: z.string().optional(),
  parentId: z.string().optional(),
  position: z.number(),
  icon: z.string().optional(),
  coverImage: z.string().optional(),
  isPublished: z.boolean(),
  userId: z.string(),
  workspaceId: z.string(),
});

const UpdatePageSchema = z.object({
  title: z.string().min(1).optional(),
  content: z.string().optional(),
  parentId: z.string().optional(),
  position: z.number().optional(),
  icon: z.string().optional(),
  coverImage: z.string().optional(),
  isPublished: z.boolean().optional(),
  userId: z.string().optional(),
  workspaceId: z.string().optional(),
});

const PageQuerySchema = z.object({
  limit: z.string().transform(Number).optional(),
  offset: z.string().transform(Number).optional(),
  workspaceId: z.string().optional(),
  parentId: z.string().optional(),
  isPublished: z.boolean().optional(),
});

const PageParamsSchema = z.object({
  id: z.string(),
});

async function auditLog(prisma: PrismaClient, action: string, entityType: string, entityId: string, userId?: string, changes?: any) {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        entityType,
        entityId,
        userId,
        changes: changes ? JSON.stringify(changes) : null,
        timestamp: new Date(),
      },
    });
  } catch (error) {
    console.error('Audit logging failed:', error);
  }
}

export async function register(app: FastifyInstance, prisma: PrismaClient) {
  // List pages
  app.get('/pages', {
    schema: {
      querystring: PageQuerySchema,
    },
  }, async (request, reply) => {
    try {
      const { limit = 20, offset = 0, workspaceId, parentId, isPublished } = request.query as z.infer<typeof PageQuerySchema>;

      const where: any = {};
      if (workspaceId) where.workspaceId = workspaceId;
      if (parentId !== undefined) where.parentId = parentId;
      if (isPublished !== undefined) where.isPublished = isPublished;

      const [pages, total] = await Promise.all([
        prisma.page.findMany({
          where,
          skip: offset,
          take: limit,
          include: {
            user: {
              select: { id: true, name: true, email: true }
            },
            workspace: {
              select: { id: true, name: true }
            },
            blocks: {
              select: { id: true, type: true, content: true }
            },
            comments: {
              select: { id: true, content: true, createdAt: true }
            },
            tags: {
              select: { id: true, name: true, color: true }
            }
          },
          orderBy: { position: 'asc' },
        }),
        prisma.page.count({ where }),
      ]);

      return {
        data: pages,
        meta: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total,
        },
      };
    } catch (error) {
      app.log.error(error);
      reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Get page by ID
  app.get('/pages/:id', {
    schema: {
      params: PageParamsSchema,
    },
  }, async (request, reply) => {
    try {
      const { id } = request.params as z.infer<typeof PageParamsSchema>;

      const page = await prisma.page.findUnique({
        where: { id },
        include: {
          user: {
            select: { id: true, name: true, email: true }
          },
          workspace: {
            select: { id: true, name: true }
          },
          blocks: {
            select: { id: true, type: true, content: true, position: true },
            orderBy: { position: 'asc' }
          },
          comments: {
            select: { id: true, content: true, createdAt: true, user: { select: { id: true, name: true } } },
            orderBy: { createdAt: 'desc' }
          },
          tags: {
            select: { id: true, name: true, color: true }
          }
        },
      });

      if (!page) {
        return reply.status(404).send({ error: 'Page not found' });
      }

      // Increment view count
      await prisma.page.update({
        where: { id },
        data: { viewCount: { increment: 1 } },
      });

      return { data: page };
    } catch (error) {
      app.log.error(error);
      reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Create page
  app.post('/pages', {
    schema: {
      body: CreatePageSchema,
    },
  }, async (request, reply) => {
    try {
      const data = request.body as z.infer<typeof CreatePageSchema>;

      const page = await prisma.page.create({
        data: {
          ...data,
          viewCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        include: {
          user: {
            select: { id: true, name: true, email: true }
          },
          workspace: {
            select: { id: true, name: true }
          },
          blocks: true,
          comments: true,
          tags: true,
        },
      });

      await auditLog(prisma, 'CREATE', 'Page', page.id, data.userId, data);

      reply.status(201).send({ data: page });
    } catch (error) {
      app.log.error(error);
      if (error.code === 'P2002') {
        reply.status(409).send({ error: 'Page already exists' });
      } else if (error.code === 'P2003') {
        reply.status(400).send({ error: 'Referenced entity not found' });
      } else {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  });

  // Update page
  app.put('/pages/:id', {
    schema: {
      params: PageParamsSchema,
      body: UpdatePageSchema,
    },
  }, async (request, reply) => {
    try {
      const { id } = request.params as z.infer<typeof PageParamsSchema>;
      const data = request.body as z.infer<typeof UpdatePageSchema>;

      const existingPage = await prisma.page.findUnique({ where: { id } });
      if (!existingPage) {
        return reply.status(404).send({ error: 'Page not found' });
      }

      const page = await prisma.page.update({
        where: { id },
        data: {
          ...data,
          updatedAt: new Date(),
        },
        include: {
          user: {
            select: { id: true, name: true, email: true }
          },
          workspace: {
            select: { id: true, name: true }
          },
          blocks: {
            select: { id: true, type: true, content: true, position: true },
            orderBy: { position: 'asc' }
          },
          comments: {
            select: { id: true, content: true, createdAt: true, user: { select: { id: true, name: true } } },
            orderBy: { createdAt: 'desc' }
          },
          tags: {
            select: { id: true, name: true, color: true }
          }
        },
      });

      await auditLog(prisma, 'UPDATE', 'Page', id, data.userId, { before: existingPage, after: data });

      return { data: page };
    } catch (error) {
      app.log.error(error);
      if (error.code === 'P2002') {
        reply.status(409).send({ error: 'Constraint violation' });
      } else if (error.code === 'P2003') {
        reply.status(400).send({ error: 'Referenced entity not found' });
      } else {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  });

  // Delete page
  app.delete('/pages/:id', {
    schema: {
      params: PageParamsSchema,
    },
  }, async (request, reply) => {
    try {
      const { id } = request.params as z.infer<typeof PageParamsSchema>;
      const userId = request.headers['x-user-id'] as string;

      const existingPage = await prisma.page.findUnique({ where: { id } });
      if (!existingPage) {
        return reply.status(404).send({ error: 'Page not found' });
      }

      await prisma.page.delete({
        where: { id },
      });

      await auditLog(prisma, 'DELETE', 'Page', id, userId, existingPage);

      reply.status(204).send();
    } catch (error) {
      app.log.error(error);
      if (error.code === 'P2003') {
        reply.status(409).send({ error: 'Cannot delete page with existing references' });
      } else {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  });

  // Add tag to page
  app.post('/pages/:id/tags/:tagId', {
    schema: {
      params: z.object({
        id: z.string(),
        tagId: z.string(),
      }),
    },
  }, async (request, reply) => {
    try {
      const { id, tagId } = request.params as { id: string; tagId: string };
      const userId = request.headers['x-user-id'] as string;

      const page = await prisma.page.update({
        where: { id },
        data: {
          tags: {
            connect: { id: tagId },
          },
        },
        include: {
          tags: {
            select: { id: true, name: true, color: true }
          }
        },
      });

      await auditLog(prisma, 'ADD_TAG', 'Page', id, userId, { tagId });

      return { data: page.tags };
    } catch (error) {
      app.log.error(error);
      if (error.code === 'P2002') {
        reply.status(409).send({ error: 'Tag already associated with page' });
      } else if (error.code === 'P2025') {
        reply.status(404).send({ error: 'Page or tag not found' });
      } else {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  });

  // Remove tag from page
  app.delete('/pages/:id/tags/:tagId', {
    schema: {
      params: z.object({
        id: z.string(),
        tagId: z.string(),
      }),
    },
  }, async (request, reply) => {
    try {
      const { id, tagId } = request.params as { id: string; tagId: string };
      const userId = request.headers['x-user-id'] as string;

      const page = await prisma.page.update({
        where: { id },
        data: {
          tags: {
            disconnect: { id: tagId },
          },
        },
        include: {
          tags: {
            select: { id: true, name: true, color: true }
          }
        },
      });

      await auditLog(prisma, 'REMOVE_TAG', 'Page', id, userId, { tagId });

      return { data: page.tags };
    } catch (error) {
      app.log.error(error);
      if (error.code === 'P2025') {
        reply.status(404).send({ error: 'Page or tag not found' });
      } else {
        reply.status(500).send({ error: 'Internal server error' });
      }
    }
  });
}
```