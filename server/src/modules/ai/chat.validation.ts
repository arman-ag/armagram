import { z } from 'zod';

export const characterSchema = z.object({
  name: z.string().trim().min(1, 'Character name is required').max(80),
  username: z.string().trim().max(80).optional(),
  bio: z.string().trim().max(600).optional()
});

export const chatSchema = z.object({
  conversationId: z.string().uuid().optional(),
  clientKey: z.string().trim().min(1).max(100).optional(),
  character: characterSchema.optional(),
  message: z.string().trim().min(1, 'Message must not be empty').max(4000, 'Message is too long'),
  stream: z.boolean().optional()
});

export const chatStreamSchema = chatSchema;
export const chatNonStreamSchema = chatSchema;
