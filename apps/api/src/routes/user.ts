```typescript
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const RoleEnum = z.enum(['ADMIN', 'USER', 'MODERATOR']);

const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  avatar: z.string().optional(),
  role: RoleEnum,
  isActive: z.boolean(),
  lastSeen: z.date().optional(),
  preferences: z.string().optional(),
});

const CreateUserSchema = z.object({
  email: z.string().email(),
  name: z.string(),
  avatar: z.string().optional(),
  role: RoleEnum,
  isActive: z.boolean(),
  lastSeen: z.string().datetime().optional(),
  preferences: z.string().optional(),
});

const UpdateUserSchema = z.object({
  email: z.string().email().optional(),
  name: z.string().optional(),
  avatar: z.string().optional(),
  role: RoleEnum.optional(),
  isActive: z.boolean().optional(),
  lastSeen: z.string().datetime().optional(),
  preferences: z.string().optional(),
});

const ParamsSchema = z.object({
  id: z.string(),
});

const QuerySchema = z.object({
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('10'),
  search: z.string().optional(),
  role: RoleEnum.optional(),
  isActive: z.boolean().optional(),
});

interface UserRequest extends FastifyRequest {
  params: z.infer<typeof ParamsSchema>;
  body: z.infer<typeof CreateUserSchema> | z.infer<typeof UpdateUserSchema>;
  query: z.infer<typeof QuerySchema>;
}

async function logAudit(prisma: PrismaClient, action: string, entityId: string, data: any, userId?: string) {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        entityType: 'User',
        entityId,
        data: JSON.stringify(data),
        userId,
        timestamp: new Date(),
      },
    });
  } catch (error) {
    console.error('Failed to log audit:', error);
  }
}

export async function register(app: FastifyInstance, prisma: PrismaClient) {
  app.get('/users', {
    schema: {
      querystring: QuerySchema,
      response: {
        200: z.object({
          data: z.array(UserSchema),
          pagination: z.object({
            page: z.number(),
            limit: z.number(),
            total: z.number(),
            totalPages: z.number(),
          }),
        }),
      },
    },
  }, async (request: UserRequest, reply: FastifyReply) => {
    try {
      const { page, limit, search, role, isActive } = request.query;
      const skip = (page - 1) * limit;

      const where: any = {};
      
      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ];
      }
      
      if (role) {
        where.role = role;
      }
      
      if (isActive !== undefined) {
        where.isActive = isActive;
      }

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          skip,
          take: limit,
          include: {
            workspaces: true,
            pages: true,
            comments: true,
          },
        }),
        prisma.user.count({ where }),
      ]);

      return {
        data: users,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      app.log.error(error);
      reply.status(500).send({ error: 'Failed to fetch users' });
    }
  });

  app.get('/users/:id', {
    schema: {
      params: ParamsSchema,
      response: {
        200: UserSchema,
        404: z.object({
          error: z.string(),
        }),
      },
    },
  }, async (request: UserRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params;

      const user = await prisma.user.findUnique({
        where: { id },
        include: {
          workspaces: true,
          pages: true,
          comments: true,
        },
      });

      if (!user) {
        reply.status(404).send({ error: 'User not found' });
        return;
      }

      return user;
    } catch (error) {
      app.log.error(error);
      reply.status(500).send({ error: 'Failed to fetch user' });
    }
  });

  app.post('/users', {
    schema: {
      body: CreateUserSchema,
      response: {
        201: UserSchema,
        400: z.object({
          error: z.string(),
        }),
      },
    },
  }, async (request: UserRequest, reply: FastifyReply) => {
    try {
      const userData = request.body as z.infer<typeof CreateUserSchema>;

      const existingUser = await prisma.user.findUnique({
        where: { email: userData.email },
      });

      if (existingUser) {
        reply.status(400).send({ error: 'User with this email already exists' });
        return;
      }

      const createData: any = {
        ...userData,
      };

      if (userData.lastSeen) {
        createData.lastSeen = new Date(userData.lastSeen);
      }

      const user = await prisma.user.create({
        data: createData,
        include: {
          workspaces: true,
          pages: true,
          comments: true,
        },
      });

      await logAudit(prisma, 'CREATE', user.id, userData);

      reply.status(201).send(user);
    } catch (error) {
      app.log.error(error);
      reply.status(500).send({ error: 'Failed to create user' });
    }
  });

  app.put('/users/:id', {
    schema: {
      params: ParamsSchema,
      body: UpdateUserSchema,
      response: {
        200: UserSchema,
        400: z.object({
          error: z.string(),
        }),
        404: z.object({
          error: z.string(),
        }),
      },
    },
  }, async (request: UserRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params;
      const updateData = request.body as z.infer<typeof UpdateUserSchema>;

      const existingUser = await prisma.user.findUnique({
        where: { id },
      });

      if (!existingUser) {
        reply.status(404).send({ error: 'User not found' });
        return;
      }

      if (updateData.email && updateData.email !== existingUser.email) {
        const emailExists = await prisma.user.findUnique({
          where: { email: updateData.email },
        });

        if (emailExists) {
          reply.status(400).send({ error: 'User with this email already exists' });
          return;
        }
      }

      const processedData: any = { ...updateData };

      if (updateData.lastSeen) {
        processedData.lastSeen = new Date(updateData.lastSeen);
      }

      const user = await prisma.user.update({
        where: { id },
        data: processedData,
        include: {
          workspaces: true,
          pages: true,
          comments: true,
        },
      });

      await logAudit(prisma, 'UPDATE', id, updateData);

      return user;
    } catch (error) {
      app.log.error(error);
      reply.status(500).send({ error: 'Failed to update user' });
    }
  });

  app.delete('/users/:id', {
    schema: {
      params: ParamsSchema,
      response: {
        204: z.null(),
        404: z.object({
          error: z.string(),
        }),
      },
    },
  }, async (request: UserRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params;

      const existingUser = await prisma.user.findUnique({
        where: { id },
      });

      if (!existingUser) {
        reply.status(404).send({ error: 'User not found' });
        return;
      }

      await prisma.user.delete({
        where: { id },
      });

      await logAudit(prisma, 'DELETE', id, { id });

      reply.status(204).send();
    } catch (error) {
      app.log.error(error);
      reply.status(500).send({ error: 'Failed to delete user' });
    }
  });
}
```