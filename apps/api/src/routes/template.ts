```typescript
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const templateSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  category: z.string().min(1),
  content: z.string().min(1),
  isPublic: z.boolean(),
  usageCount: z.number().int().min(0),
  workspaceId: z.string().min(1),
  userId: z.string().min(1),
});

const updateTemplateSchema = templateSchema.partial();

const querySchema = z.object({
  page: z.string().optional().transform(val => val ? parseInt(val) : 1),
  limit: z.string().optional().transform(val => val ? parseInt(val) : 10),
  category: z.string().optional(),
  isPublic: z.string().optional().transform(val => val === 'true'),
  workspaceId: z.string().optional(),
  userId: z.string().optional(),
});

const paramsSchema = z.object({
  id: z.string().min(1),
});

interface TemplateRequest extends FastifyRequest {
  body: z.infer<typeof templateSchema>;
}

interface UpdateTemplateRequest extends FastifyRequest {
  body: z.infer<typeof updateTemplateSchema>;
  params: z.infer<typeof paramsSchema>;
}

interface GetTemplateRequest extends FastifyRequest {
  params: z.infer<typeof paramsSchema>;
}

interface ListTemplatesRequest extends FastifyRequest {
  query: z.infer<typeof querySchema>;
}

interface DeleteTemplateRequest extends FastifyRequest {
  params: z.infer<typeof paramsSchema>;
}

async function auditLog(prisma: PrismaClient, action: string, entityId: string, userId: string, changes?: any) {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        entityType: 'Template',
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
  // List templates
  app.get('/templates', async (request: ListTemplatesRequest, reply: FastifyReply) => {
    try {
      const query = querySchema.parse(request.query);
      const { page, limit, category, isPublic, workspaceId, userId } = query;
      
      const skip = (page - 1) * limit;
      
      const where: any = {};
      if (category) where.category = category;
      if (isPublic !== undefined) where.isPublic = isPublic;
      if (workspaceId) where.workspaceId = workspaceId;
      if (userId) where.userId = userId;

      const [templates, total] = await Promise.all([
        prisma.template.findMany({
          where,
          skip,
          take: limit,
          include: {
            workspace: {
              select: { id: true, name: true }
            },
            user: {
              select: { id: true, name: true, email: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        }),
        prisma.template.count({ where })
      ]);

      return {
        data: templates,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid query parameters', details: error.errors });
      }
      console.error('Error listing templates:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Get template by ID
  app.get('/templates/:id', async (request: GetTemplateRequest, reply: FastifyReply) => {
    try {
      const { id } = paramsSchema.parse(request.params);

      const template = await prisma.template.findUnique({
        where: { id },
        include: {
          workspace: {
            select: { id: true, name: true }
          },
          user: {
            select: { id: true, name: true, email: true }
          }
        }
      });

      if (!template) {
        return reply.status(404).send({ error: 'Template not found' });
      }

      return { data: template };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid parameters', details: error.errors });
      }
      console.error('Error getting template:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Create template
  app.post('/templates', async (request: TemplateRequest, reply: FastifyReply) => {
    try {
      const data = templateSchema.parse(request.body);

      // Verify workspace and user exist
      const [workspace, user] = await Promise.all([
        prisma.workspace.findUnique({ where: { id: data.workspaceId } }),
        prisma.user.findUnique({ where: { id: data.userId } })
      ]);

      if (!workspace) {
        return reply.status(404).send({ error: 'Workspace not found' });
      }

      if (!user) {
        return reply.status(404).send({ error: 'User not found' });
      }

      const template = await prisma.template.create({
        data: {
          ...data,
          createdAt: new Date(),
        },
        include: {
          workspace: {
            select: { id: true, name: true }
          },
          user: {
            select: { id: true, name: true, email: true }
          }
        }
      });

      await auditLog(prisma, 'CREATE', template.id, data.userId, data);

      return reply.status(201).send({ data: template });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid request data', details: error.errors });
      }
      console.error('Error creating template:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Update template
  app.put('/templates/:id', async (request: UpdateTemplateRequest, reply: FastifyReply) => {
    try {
      const { id } = paramsSchema.parse(request.params);
      const data = updateTemplateSchema.parse(request.body);

      // Check if template exists
      const existingTemplate = await prisma.template.findUnique({
        where: { id }
      });

      if (!existingTemplate) {
        return reply.status(404).send({ error: 'Template not found' });
      }

      // Verify workspace and user exist if they're being updated
      if (data.workspaceId) {
        const workspace = await prisma.workspace.findUnique({ where: { id: data.workspaceId } });
        if (!workspace) {
          return reply.status(404).send({ error: 'Workspace not found' });
        }
      }

      if (data.userId) {
        const user = await prisma.user.findUnique({ where: { id: data.userId } });
        if (!user) {
          return reply.status(404).send({ error: 'User not found' });
        }
      }

      const template = await prisma.template.update({
        where: { id },
        data,
        include: {
          workspace: {
            select: { id: true, name: true }
          },
          user: {
            select: { id: true, name: true, email: true }
          }
        }
      });

      await auditLog(prisma, 'UPDATE', id, data.userId || existingTemplate.userId, data);

      return { data: template };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid request data', details: error.errors });
      }
      console.error('Error updating template:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Delete template
  app.delete('/templates/:id', async (request: DeleteTemplateRequest, reply: FastifyReply) => {
    try {
      const { id } = paramsSchema.parse(request.params);

      const existingTemplate = await prisma.template.findUnique({
        where: { id }
      });

      if (!existingTemplate) {
        return reply.status(404).send({ error: 'Template not found' });
      }

      await prisma.template.delete({
        where: { id }
      });

      await auditLog(prisma, 'DELETE', id, existingTemplate.userId);

      return reply.status(204).send();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid parameters', details: error.errors });
      }
      console.error('Error deleting template:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });
}
```