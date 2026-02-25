```typescript
import { FastifyInstance } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

// Validation schemas
const createActivitySchema = z.object({
  type: z.enum(['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'VIEW', 'EXPORT', 'IMPORT']),
  description: z.string().min(1),
  entityId: z.string().min(1),
  entityType: z.string().min(1),
  metadata: z.string().optional(),
  userId: z.string().min(1),
  workspaceId: z.string().min(1),
});

const updateActivitySchema = z.object({
  type: z.enum(['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'VIEW', 'EXPORT', 'IMPORT']).optional(),
  description: z.string().min(1).optional(),
  entityId: z.string().min(1).optional(),
  entityType: z.string().min(1).optional(),
  metadata: z.string().optional(),
  userId: z.string().min(1).optional(),
  workspaceId: z.string().min(1).optional(),
});

const paramsSchema = z.object({
  id: z.string().min(1),
});

const querySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  type: z.enum(['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'VIEW', 'EXPORT', 'IMPORT']).optional(),
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  userId: z.string().optional(),
  workspaceId: z.string().optional(),
});

async function logActivity(prisma: PrismaClient, action: string, entityId: string, userId?: string) {
  try {
    await prisma.activity.create({
      data: {
        type: action as any,
        description: `Activity ${action.toLowerCase()}d`,
        entityId,
        entityType: 'Activity',
        userId: userId || 'system',
        workspaceId: 'system',
      },
    });
  } catch (error) {
    console.error('Failed to log activity:', error);
  }
}

export async function register(app: FastifyInstance, prisma: PrismaClient) {
  // List activities
  app.get('/activities', {
    schema: {
      querystring: querySchema,
    },
  }, async (request, reply) => {
    try {
      const { page, limit, type, entityType, entityId, userId, workspaceId } = request.query as z.infer<typeof querySchema>;
      const offset = (page - 1) * limit;

      const where: any = {};
      if (type) where.type = type;
      if (entityType) where.entityType = entityType;
      if (entityId) where.entityId = entityId;
      if (userId) where.userId = userId;
      if (workspaceId) where.workspaceId = workspaceId;

      const [activities, total] = await Promise.all([
        prisma.activity.findMany({
          where,
          include: {
            user: true,
            workspace: true,
          },
          skip: offset,
          take: limit,
          orderBy: { createdAt: 'desc' },
        }),
        prisma.activity.count({ where }),
      ]);

      return {
        data: activities,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      app.log.error('Error listing activities:', error);
      return reply.status(500).send({
        error: 'Internal server error',
        message: 'Failed to retrieve activities',
      });
    }
  });

  // Get activity by ID
  app.get('/activities/:id', {
    schema: {
      params: paramsSchema,
    },
  }, async (request, reply) => {
    try {
      const { id } = request.params as z.infer<typeof paramsSchema>;

      const activity = await prisma.activity.findUnique({
        where: { id },
        include: {
          user: true,
          workspace: true,
        },
      });

      if (!activity) {
        return reply.status(404).send({
          error: 'Not found',
          message: 'Activity not found',
        });
      }

      return { data: activity };
    } catch (error) {
      app.log.error('Error getting activity:', error);
      return reply.status(500).send({
        error: 'Internal server error',
        message: 'Failed to retrieve activity',
      });
    }
  });

  // Create activity
  app.post('/activities', {
    schema: {
      body: createActivitySchema,
    },
  }, async (request, reply) => {
    try {
      const data = request.body as z.infer<typeof createActivitySchema>;

      const activity = await prisma.activity.create({
        data: {
          ...data,
          createdAt: new Date(),
        },
        include: {
          user: true,
          workspace: true,
        },
      });

      await logActivity(prisma, 'CREATE', activity.id, data.userId);

      return reply.status(201).send({ data: activity });
    } catch (error) {
      app.log.error('Error creating activity:', error);
      
      if (error instanceof Error && error.message.includes('Foreign key constraint')) {
        return reply.status(400).send({
          error: 'Bad request',
          message: 'Referenced user or workspace does not exist',
        });
      }

      return reply.status(500).send({
        error: 'Internal server error',
        message: 'Failed to create activity',
      });
    }
  });

  // Update activity
  app.put('/activities/:id', {
    schema: {
      params: paramsSchema,
      body: updateActivitySchema,
    },
  }, async (request, reply) => {
    try {
      const { id } = request.params as z.infer<typeof paramsSchema>;
      const data = request.body as z.infer<typeof updateActivitySchema>;

      const existingActivity = await prisma.activity.findUnique({
        where: { id },
      });

      if (!existingActivity) {
        return reply.status(404).send({
          error: 'Not found',
          message: 'Activity not found',
        });
      }

      const activity = await prisma.activity.update({
        where: { id },
        data,
        include: {
          user: true,
          workspace: true,
        },
      });

      await logActivity(prisma, 'UPDATE', activity.id, data.userId);

      return { data: activity };
    } catch (error) {
      app.log.error('Error updating activity:', error);

      if (error instanceof Error && error.message.includes('Foreign key constraint')) {
        return reply.status(400).send({
          error: 'Bad request',
          message: 'Referenced user or workspace does not exist',
        });
      }

      return reply.status(500).send({
        error: 'Internal server error',
        message: 'Failed to update activity',
      });
    }
  });

  // Delete activity
  app.delete('/activities/:id', {
    schema: {
      params: paramsSchema,
    },
  }, async (request, reply) => {
    try {
      const { id } = request.params as z.infer<typeof paramsSchema>;

      const existingActivity = await prisma.activity.findUnique({
        where: { id },
      });

      if (!existingActivity) {
        return reply.status(404).send({
          error: 'Not found',
          message: 'Activity not found',
        });
      }

      await prisma.activity.delete({
        where: { id },
      });

      await logActivity(prisma, 'DELETE', id, existingActivity.userId);

      return reply.status(204).send();
    } catch (error) {
      app.log.error('Error deleting activity:', error);
      return reply.status(500).send({
        error: 'Internal server error',
        message: 'Failed to delete activity',
      });
    }
  });
}
```