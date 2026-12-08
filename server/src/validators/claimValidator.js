import { z } from 'zod';

export const createClaimSchema = z.object({
  note: z.string().trim().max(500).optional().default(''),
  proofAnswers: z
    .preprocess(val => {
      if (typeof val === 'string') {
        try {
          return JSON.parse(val);
        } catch {
          return [];
        }
      }
      return val;
    }, z.array(z.object({ question: z.string().trim().max(200), answer: z.string().trim().min(1).max(500) })))
    .optional()
    .default([])
});

export const rejectClaimSchema = z.object({
  reason: z.string().trim().max(300).optional().default('')
});

export const handoverSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit handover code.')
});

export const createMessageSchema = z.object({
  body: z.string().trim().min(1, 'Message cannot be empty.').max(1000)
});
