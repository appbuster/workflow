```typescript
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const workspaceSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  icon: z.string().optional(),
  isPublic: z.boolean(),
  settings: z.string().optional(),
});

const updateWorkspaceSchema = workspaceSchema.partial();

const paramsSchema = z.object({
  id: z.string().uuid('Invalid workspace ID format'),
});

const querySchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default('10'),
  search: z.string().optional(),
  isPublic: z.string().transform(val => val === 'true').optional(),
});

interface WorkspaceRoutes {
  '/workspaces': {
    GET: {
      Querystring: z.infer<typeof querySchema>;
      Reply: {
        workspaces: any[];
        total: number;
        page: number;
        limit: number;
      };
    };
    POST: {
      Body: z.infer<typeof workspaceSchema>;
      Reply: any;
    };
  };
  '/workspaces/:id': {
    GET: {
      Params: z.infer<typeof paramsSchema>;
      Reply: any;
    };
    PUT: {
      Params: z.infer<typeof paramsSchema>;
      Body: z.infer<typeof updateWorkspaceSchema>;
      Reply: any;
    };
    DELETE: {
      Params: z.infer<typeof paramsSchema>;
      Reply: { message: string };
    };
  };
}

async function auditLog(
  prisma: PrismaClient,
  action: string,
  entityType: string,
  entityId: string,
  userId?: string,
  changes?: any
) {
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
  // List workspaces
  app.get<WorkspaceRoutes['/workspaces']['GET']>('/workspaces', {
    schema: {
      querystring: querySchema,
      response: {
        200: {
          type: 'object',
          properties: {
            workspaces: { type: 'array' },
            total: { type: 'number' },
            page: { type: 'number' },
            limit: { type: 'number' },
          },
        },
      },
    },
  }, async (request: FastifyRequest<WorkspaceRoutes['/workspaces']['GET']>, reply: FastifyReply) => {
    try {
      const { page, limit, search, isPublic } = request.query;
      const skip = (page - 1) * limit;

      const where: any = {};
      
      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ];
      }

      if (isPublic !== undefined) {
        where.isPublic = isPublic;
      }

      const [workspaces, total] = await Promise.all([
        prisma.workspace.findMany({
          where,
          skip,
          take: limit,
          include: {
            users: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            pages: {
              select: {
                id: true,
                title: true,
                createdAt: true,
              },
            },
            templates: {
              select: {
                id: true,
                name: true,
                createdAt: true,
              },
            },
            _count: {
              select: {
                users: true,
                pages: true,
                templates: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.workspace.count({ where }),
      ]);

      return reply.send({
        workspaces,
        total,
        page,
        limit,
      });
    } catch (error) {
      app.log.error(error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Get workspace by ID
  app.get<WorkspaceRoutes['/workspaces/:id']['GET']>('/workspaces/:id', {
    schema: {
      params: paramsSchema,
      response: {
        200: {
          type: 'object',
        },
        404: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (request: FastifyRequest<WorkspaceRoutes['/workspaces/:id']['GET']>, reply: FastifyReply) => {
    try {
      const { id } = request.params;

      const workspace = await prisma.workspace.findUnique({
        where: { id },
        include: {
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
          pages: {
            select: {
              id: true,
              title: true,
              createdAt: true,
              updatedAt: true,
            },
            orderBy: { updatedAt: 'desc' },
          },
          templates: {
            select: {
              id: true,
              name: true,
              description: true,
              createdAt: true,
            },
            orderBy: { createdAt: 'desc' },
          },
          _count: {
            select: {
              users: true,
              pages: true,
              templates: true,
            },
          },
        },
      });

      if (!workspace) {
        return reply.status(404).send({ error: 'Workspace not found' });
      }

      return reply.send(workspace);
    } catch (error) {
      app.log.error(error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Create workspace
  app.post<WorkspaceRoutes['/workspaces']['POST']>('/workspaces', {
    schema: {
      body: workspaceSchema,
      response: {
        201: {
          type: 'object',
        },
        400: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            details: { type: 'array' },
          },
        },
      },
    },
  }, async (request: FastifyRequest<WorkspaceRoutes['/workspaces']['POST']>, reply: FastifyReply) => {
    try {
      const validatedData = workspaceSchema.parse(request.body);

      const workspace = await prisma.workspace.create({
        data: {
          ...validatedData,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        include: {
          users: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          _count: {
            select: {
              users: true,
              pages: true,
              templates: true,
            },
          },
        },
      });

      await auditLog(
        prisma,
        'CREATE',
        'Workspace',
        workspace.id,
        request.user?.id,
        validatedData
      );

      return reply.status(201).send(workspace);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          error: 'Validation error',
          details: error.errors,
        });
      }
      app.log.error(error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Update workspace
  app.put<WorkspaceRoutes['/workspaces/:id']['PUT']>('/workspaces/:id', {
    schema: {
      params: paramsSchema,
      body: updateWorkspaceSchema,
      response: {
        200: {
          type: 'object',
        },
        400: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            details: { type: 'array' },
          },
        },
        404: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (request: FastifyRequest<WorkspaceRoutes['/workspaces/:id']['PUT']>, reply: FastifyReply) => {
    try {
      const { id } = request.params;
      const validatedData = updateWorkspaceSchema.parse(request.body);

      const existingWorkspace = await prisma.workspace.findUnique({
        where: { id },
      });

      if (!existingWorkspace) {
        return reply.status(404).send({ error: 'Workspace not found' });
      }

      const workspace = await prisma.workspace.update({
        where: { id },
        data: {
          ...validatedData,
          updatedAt: new Date(),
        },
        include: {
          users: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          pages: {
            select: {
              id: true,
              title: true,
            },
          },
          templates: {
            select: {
              id: true,
              name: true,
            },
          },
          _count: {
            select: {
              users: true,
              pages: true,
              templates: true,
            },
          },
        },
      });

      await auditLog(
        prisma,
        'UPDATE',
        'Workspace',
        id,
        request.user?.id,
        {
          before: existingWorkspace,
          after: validatedData,
        }
      );

      return reply.send(workspace);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          error: 'Validation error',
          details: error.errors,
        });
      }
      app.log.error(error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Delete workspace
  app.delete<WorkspaceRoutes['/workspaces/:id']['DELETE']>('/workspaces/:id', {
    schema: {
      params: paramsSchema,
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
        404: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
        409: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (request: FastifyRequest<WorkspaceRoutes['/workspaces/:id']['DELETE']>, reply: FastifyReply) => {
    try {
      const { id } = request.params;

      const workspace = await prisma.workspace.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              pages: true,
              templates: true,
            },
          },
        },
      });

      if (!workspace) {
        return reply.status(404).send({ error: 'Workspace not found' });
      }

      if (workspace._count.pages > 0 || workspace._count.templates > 0) {
        return reply.status(409).send({
          error: 'Cannot delete workspace with existing pages or templates',
        });
      }

      await prisma.workspace.delete({
        where: { id },
      });

      await auditLog(
        prisma,
        'DELETE',
        'Workspace',
        id,
        request.user?.id,
        { deletedWorkspace: workspace }
      );

      return reply.send({ message: 'Workspace deleted successfully' });
    } catch (error) {
      app.log.error(error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });
}
```