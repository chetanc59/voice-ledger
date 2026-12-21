import { z } from 'zod';

export const shopLanguageSchema = z.enum(['HI', 'EN']);
export type ShopLanguage = z.infer<typeof shopLanguageSchema>;

export const createShopBodySchema = z.strictObject({
  name: z.string({ error: 'Shop name is required' }).trim().min(1).max(80),
  language: shopLanguageSchema.default('HI'),
});
export type CreateShopBody = z.infer<typeof createShopBodySchema>;
