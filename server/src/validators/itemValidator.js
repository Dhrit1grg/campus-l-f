import { z } from 'zod';
import {
  CATEGORIES,
  COLORS,
  CONTACT_PREFERENCES,
  ITEM_STATUSES,
  ITEM_TYPES,
  MAX_DATE_RANGE_DAYS,
  ZONES
} from '../config/constants.js';

function isValidDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

const dayString = z.string().trim().refine(isValidDay, 'Enter a valid date (YYYY-MM-DD).');

export const createItemSchema = z
  .object({
    type: z.enum(ITEM_TYPES, { message: 'Choose lost or found.' }),
    category: z.enum(CATEGORIES, { message: 'Choose a valid category, color, and campus zone.' }),
    color: z.enum(COLORS, { message: 'Choose a valid category, color, and campus zone.' }),
    brand: z.string().trim().max(60).optional().default(''),
    zone: z.enum(ZONES, { message: 'Choose a valid category, color, and campus zone.' }),
    exactLocationNote: z.string().trim().max(160).optional().default(''),
    title: z
      .string()
      .trim()
      .min(1, 'Add a title up to 70 characters and a description up to 700 characters.')
      .max(70, 'Add a title up to 70 characters and a description up to 700 characters.'),
    description: z
      .string()
      .trim()
      .min(1, 'Add a title up to 70 characters and a description up to 700 characters.')
      .max(700, 'Add a title up to 70 characters and a description up to 700 characters.'),
    privateDetails: z.string().trim().max(500).optional().default(''),
    dateFrom: dayString,
    dateTo: dayString.optional(),
    contactPreference: z.enum(CONTACT_PREFERENCES).optional().default('Email')
  })
  .superRefine((data, ctx) => {
    const fromMs = Date.parse(`${data.dateFrom}T00:00:00.000Z`);
    const toMs = Date.parse(`${data.dateTo || data.dateFrom}T00:00:00.000Z`);
    if (fromMs > toMs) {
      ctx.addIssue({ code: 'custom', path: ['dateTo'], message: 'Enter a valid date range.' });
    } else if (toMs - fromMs > MAX_DATE_RANGE_DAYS * 86400000) {
      ctx.addIssue({
        code: 'custom',
        path: ['dateTo'],
        message: 'Date range cannot exceed 31 days.'
      });
    }
  });

export const updateItemSchema = z.object({
  title: z.string().trim().min(1).max(70).optional(),
  description: z.string().trim().min(1).max(700).optional(),
  category: z.enum(CATEGORIES).optional(),
  color: z.enum(COLORS).optional(),
  brand: z.string().trim().max(60).optional(),
  zone: z.enum(ZONES).optional(),
  exactLocationNote: z.string().trim().max(160).optional(),
  privateDetails: z.string().trim().max(500).optional(),
  contactPreference: z.enum(CONTACT_PREFERENCES).optional()
});

export const previewMatchesSchema = z.object({
  type: z.enum(ITEM_TYPES, { message: 'Choose lost or found.' }),
  category: z.enum(CATEGORIES, { message: 'Choose a valid category.' }).optional().or(z.literal('')),
  color: z.enum(COLORS, { message: 'Choose a valid color.' }).optional().or(z.literal('')),
  zone: z.enum(ZONES, { message: 'Choose a valid campus zone.' }).optional().or(z.literal('')),
  brand: z.string().max(60).optional(),
  title: z.string().max(70).optional(),
  description: z.string().max(700).optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional()
});

export const listItemsQuerySchema = z.object({
  type: z.enum(ITEM_TYPES).optional(),
  category: z.enum(CATEGORIES).optional(),
  color: z.enum(COLORS).optional(),
  zone: z.enum(ZONES).optional(),
  status: z.enum(ITEM_STATUSES).optional(),
  mine: z.enum(['true', 'false']).optional(),
  dateFrom: dayString.optional(),
  dateTo: dayString.optional(),
  sort: z.enum(['newest', 'nearest_date']).optional().default('newest'),
  search: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(18)
});

export const flagItemSchema = z.object({
  reason: z.enum(['spam', 'inappropriate', 'duplicate', 'fake', 'other']),
  details: z.string().trim().max(500).optional().default('')
});
