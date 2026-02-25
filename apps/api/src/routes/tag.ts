```typescript
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';

const TagSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string().optional(),
  createdAt: z.date(),
});

const CreateTagSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  color: z.string().optional(),
});

const UpdateTagSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  color: z.string().optional(),
});

const TagParamsSchema = z.object({
  id: z.string(),
});

const TagQuerySchema = z.object({
  page: z.string().transform(Number).optional().default('1'),
  limit: z.string().transform(Number).optional().default('10'),
  search: z.string().optional(),
});

type CreateTagBody = z.infer<typeof CreateTagSchema>;
type UpdateTagBody = z.infer<typeof UpdateTagSchema>;
type TagParams = z.infer<typeof TagParamsSchema>;
type TagQuery = z.infer<typeof TagQuerySchema>;

async function auditLog(prisma: PrismaClient, action: string, entityId: string, userId?: string) {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        entityType: 'Tag',
        entityId,
        userId,
        timestamp: new Date(),
      },
    });
  } catch (error) {
    console.error('Audit logging failed:', error);
  }
}

export async function register(app: FastifyInstance, prisma: PrismaClient) {
  // List tags
  app.get('/tags', async (request: FastifyRequest<{ Querystring: TagQuery }>, reply: FastifyReply) => {
    try {
      const { page, limit, search } = TagQuerySchema.parse(request.query);
      const skip = (page - 1) * limit;

      const where = search ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
        ],
      } : {};

      const [tags, total] = await Promise.all([
        prisma.tag.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            pages: {
              select: { id: true, title: true },
            },
          },
        }),
        prisma.tag.count({ where }),
      ]);

      return reply.send({
        data: tags,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid query parameters', details: error.errors });
      }
      console.error('Error listing tags:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Get tag by ID
  app.get('/tags/:id', async (request: FastifyRequest<{ Params: TagParams }>, reply: FastifyReply) => {
    try {
      const { id } = TagParamsSchema.parse(request.params);

      const tag = await prisma.tag.findUnique({
        where: { id },
        include: {
          pages: {
            select: { id: true, title: true },
          },
        },
      });

      if (!tag) {
        return reply.status(404).send({ error: 'Tag not found' });
      }

      return reply.send({ data: tag });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid parameters', details: error.errors });
      }
      console.error('Error getting tag:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Create tag
  app.post('/tags', async (request: FastifyRequest<{ Body: CreateTagBody }>, reply: FastifyReply) => {
    try {
      const data = CreateTagSchema.parse(request.body);

      // Check if tag with same name already exists
      const existingTag = await prisma.tag.findFirst({
        where: { name: { equals: data.name, mode: 'insensitive' } },
      });

      if (existingTag) {
        return reply.status(409).send({ error: 'Tag with this name already exists' });
      }

      const tag = await prisma.tag.create({
        data: {
          ...data,
          createdAt: new Date(),
        },
        include: {
          pages: {
            select: { id: true, title: true },
          },
        },
      });

      await auditLog(prisma, 'CREATE', tag.id, request.user?.id);

      return reply.status(201).send({ data: tag });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid request body', details: error.errors });
      }
      console.error('Error creating tag:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Update tag
  app.put('/tags/:id', async (request: FastifyRequest<{ Params: TagParams; Body: UpdateTagBody }>, reply: FastifyReply) => {
    try {
      const { id } = TagParamsSchema.parse(request.params);
      const data = UpdateTagSchema.parse(request.body);

      // Check if tag exists
      const existingTag = await prisma.tag.findUnique({ where: { id } });
      if (!existingTag) {
        return reply.status(404).send({ error: 'Tag not found' });
      }

      // Check if another tag with same name already exists (if name is being updated)
      if (data.name && data.name !== existingTag.name) {
        const duplicateTag = await prisma.tag.findFirst({
          where: { 
            name: { equals: data.name, mode: 'insensitive' },
            id: { not: id },
          },
        });

        if (duplicateTag) {
          return reply.status(409).send({ error: 'Tag with this name already exists' });
        }
      }

      const tag = await prisma.tag.update({
        where: { id },
        data,
        include: {
          pages: {
            select: { id: true, title: true },
          },
        },
      });

      await auditLog(prisma, 'UPDATE', tag.id, request.user?.id);

      return reply.send({ data: tag });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid request', details: error.errors });
      }
      console.error('Error updating tag:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Delete tag
  app.delete('/tags/:id', async (request: FastifyRequest<{ Params: TagParams }>, reply: FastifyReply) => {
    try {
      const { id } = TagParamsSchema.parse(request.params);

      // Check if tag exists
      const existingTag = await prisma.tag.findUnique({
        where: { id },
        include: { _count: { select: { pages: true } } },
      });

      if (!existingTag) {
        return reply.status(404).send({ error: 'Tag not found' });
      }

      // Check if tag is associated with any pages
      if (existingTag._count.pages > 0) {
        return reply.status(409).send({ 
          error: 'Cannot delete tag that is associated with pages',
          details: { associatedPages: existingTag._count.pages },
        });
      }

      await prisma.tag.delete({
        where: { id },
      });

      await auditLog(prisma, 'DELETE', id, request.user?.id);

      return reply.status(204).send();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid parameters', details: error.errors });
      }
      console.error('Error deleting tag:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });
}
```