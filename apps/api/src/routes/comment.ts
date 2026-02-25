import { FastifyInstance } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const commentSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  blockId: z.string().optional(),
  parentId: z.string().optional(),
  isResolved: z.boolean(),
  userId: z.string().min(1, 'User ID is required'),
  pageId: z.string().min(1, 'Page ID is required'),
});

const updateCommentSchema = commentSchema.partial();

const querySchema = z.object({
  page: z.string().transform(Number).optional(),
  limit: z.string().transform(Number).optional(),
  blockId: z.string().optional(),
  parentId: z.string().optional(),
  isResolved: z.boolean().optional(),
  userId: z.string().optional(),
  pageId: z.string().optional(),
});

interface CommentBody {
  content: string;
  blockId?: string;
  parentId?: string;
  isResolved: boolean;
  userId: string;
  pageId: string;
}

interface UpdateCommentBody extends Partial<CommentBody> {}

interface CommentQuery {
  page?: number;
  limit?: number;
  blockId?: string;
  parentId?: string;
  isResolved?: boolean;
  userId?: string;
  pageId?: string;
}

async function logAudit(prisma: PrismaClient, action: string, entityId: string, userId?: string, data?: any) {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        entityType: 'Comment',
        entityId,
        userId,
        data: data ? JSON.stringify(data) : null,
        timestamp: new Date(),
      },
    });
  } catch (error) {
    console.error('Failed to log audit:', error);
  }
}

export async function register(app: FastifyInstance, prisma: PrismaClient) {
  // List comments
  app.get<{ Querystring: CommentQuery }>('/comments', {
    schema: {
      querystring: querySchema,
    },
    handler: async (request, reply) => {
      try {
        const { page = 1, limit = 10, ...filters } = request.query;
        const skip = (page - 1) * limit;

        const where: any = {};
        
        if (filters.blockId) where.blockId = filters.blockId;
        if (filters.parentId) where.parentId = filters.parentId;
        if (filters.isResolved !== undefined) where.isResolved = filters.isResolved;
        if (filters.userId) where.userId = filters.userId;
        if (filters.pageId) where.pageId = filters.pageId;

        const [comments, total] = await Promise.all([
          prisma.comment.findMany({
            where,
            skip,
            take: limit,
            include: {
              user: {
                select: { id: true, name: true, email: true }
              },
              page: {
                select: { id: true, title: true }
              }
            },
            orderBy: { createdAt: 'desc' },
          }),
          prisma.comment.count({ where }),
        ]);

        return {
          data: comments,
          meta: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
          },
        };
      } catch (error) {
        app.log.error(error);
        return reply.status(500).send({
          error: 'Internal Server Error',
          message: 'Failed to fetch comments',
        });
      }
    },
  });

  // Get comment by ID
  app.get<{ Params: { id: string } }>('/comments/:id', {
    handler: async (request, reply) => {
      try {
        const { id } = request.params;

        const comment = await prisma.comment.findUnique({
          where: { id },
          include: {
            user: {
              select: { id: true, name: true, email: true }
            },
            page: {
              select: { id: true, title: true }
            }
          },
        });

        if (!comment) {
          return reply.status(404).send({
            error: 'Not Found',
            message: 'Comment not found',
          });
        }

        return { data: comment };
      } catch (error) {
        app.log.error(error);
        return reply.status(500).send({
          error: 'Internal Server Error',
          message: 'Failed to fetch comment',
        });
      }
    },
  });

  // Create comment
  app.post<{ Body: CommentBody }>('/comments', {
    schema: {
      body: commentSchema,
    },
    handler: async (request, reply) => {
      try {
        const data = request.body;

        // Verify user exists
        const userExists = await prisma.user.findUnique({
          where: { id: data.userId },
        });

        if (!userExists) {
          return reply.status(400).send({
            error: 'Bad Request',
            message: 'User not found',
          });
        }

        // Verify page exists
        const pageExists = await prisma.page.findUnique({
          where: { id: data.pageId },
        });

        if (!pageExists) {
          return reply.status(400).send({
            error: 'Bad Request',
            message: 'Page not found',
          });
        }

        // Verify parent comment exists if parentId is provided
        if (data.parentId) {
          const parentExists = await prisma.comment.findUnique({
            where: { id: data.parentId },
          });

          if (!parentExists) {
            return reply.status(400).send({
              error: 'Bad Request',
              message: 'Parent comment not found',
            });
          }
        }

        const comment = await prisma.comment.create({
          data: {
            ...data,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          include: {
            user: {
              select: { id: true, name: true, email: true }
            },
            page: {
              select: { id: true, title: true }
            }
          },
        });

        await logAudit(prisma, 'CREATE', comment.id, data.userId, data);

        return reply.status(201).send({ data: comment });
      } catch (error) {
        app.log.error(error);
        return reply.status(500).send({
          error: 'Internal Server Error',
          message: 'Failed to create comment',
        });
      }
    },
  });

  // Update comment
  app.patch<{ Params: { id: string }; Body: UpdateCommentBody }>('/comments/:id', {
    schema: {
      body: updateCommentSchema,
    },
    handler: async (request, reply) => {
      try {
        const { id } = request.params;
        const data = request.body;

        const existingComment = await prisma.comment.findUnique({
          where: { id },
        });

        if (!existingComment) {
          return reply.status(404).send({
            error: 'Not Found',
            message: 'Comment not found',
          });
        }

        // Verify user exists if userId is being updated
        if (data.userId) {
          const userExists = await prisma.user.findUnique({
            where: { id: data.userId },
          });

          if (!userExists) {
            return reply.status(400).send({
              error: 'Bad Request',
              message: 'User not found',
            });
          }
        }

        // Verify page exists if pageId is being updated
        if (data.pageId) {
          const pageExists = await prisma.page.findUnique({
            where: { id: data.pageId },
          });

          if (!pageExists) {
            return reply.status(400).send({
              error: 'Bad Request',
              message: 'Page not found',
            });
          }
        }

        // Verify parent comment exists if parentId is being updated
        if (data.parentId) {
          const parentExists = await prisma.comment.findUnique({
            where: { id: data.parentId },
          });

          if (!parentExists) {
            return reply.status(400).send({
              error: 'Bad Request',
              message: 'Parent comment not found',
            });
          }
        }

        const comment = await prisma.comment.update({
          where: { id },
          data: {
            ...data,
            updatedAt: new Date(),
          },
          include: {
            user: {
              select: { id: true, name: true, email: true }
            },
            page: {
              select: { id: true, title: true }
            }
          },
        });

        await logAudit(prisma, 'UPDATE', id, data.userId || existingComment.userId, data);

        return { data: comment };
      } catch (error) {
        app.log.error(error);
        return reply.status(500).send({
          error: 'Internal Server Error',
          message: 'Failed to update comment',
        });
      }
    },
  });

  // Delete comment
  app.delete<{ Params: { id: string } }>('/comments/:id', {
    handler: async (request, reply) => {
      try {
        const { id } = request.params;

        const existingComment = await prisma.comment.findUnique({
          where: { id },
        });

        if (!existingComment) {
          return reply.status(404).send({
            error: 'Not Found',
            message: 'Comment not found',
          });
        }

        await prisma.comment.delete({
          where: { id },
        });

        await logAudit(prisma, 'DELETE', id, existingComment.userId);

        return reply.status(204).send();
      } catch (error) {
        app.log.error(error);
        return reply.status(500).send({
          error: 'Internal Server Error',
          message: 'Failed to delete comment',
        });
      }
    },
  });
}