import { z } from 'zod';

export const chatSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().trim().min(1, 'Message must not be empty').max(4000, 'Message is too long'),
  modelId: z.string().optional(),
  stream: z.boolean().optional()
});

export const chatStreamSchema = chatSchema;
export const chatNonStreamSchema = chatSchema;
