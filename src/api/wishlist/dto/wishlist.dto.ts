import { z } from 'zod'
import { createZodDto } from 'nestjs-zod'

// Inline profile images (InputFile.vue) are capped client-side at 200x200 px —
// a pixel cap does NOT bound bytes, so this URL cap is transport-aligned:
// Express parses JSON bodies up to the body-parser default of 100 KiB
// (102,400 B); ~100k chars keeps the whole payload below that, so oversized
// uploads get a clean 400 instead of a transport-level 413/500.
// High-entropy 200x200 PNGs (~215k chars) exceed it on purpose — client-side
// re-encode/downscale is the proper follow-up.
// SVG is excluded (script-containing markup is an XSS vector outside <img>).
const MAX_IMAGE_DATA_URL_LENGTH = 100_000
const isValidImageSrc = (val: string): boolean =>
  val === '' ||
  /^https:\/\/.+/.test(val) ||
  (val.length <= MAX_IMAGE_DATA_URL_LENGTH &&
    /^data:image\/(?!svg)[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/.test(val))

export const WishlistItemSchema = z.object({
  id: z.number(),
  title: z.string().min(1),
  description: z.string().default(''),
  imageSrc: z
    .string()
    .default('')
    .refine((val) => val === '' || /^https:\/\/.+/.test(val), {
      message: 'Only HTTPS image URLs are allowed',
    }),
  url: z
    .string()
    .default('')
    .refine(
      (val) =>
        val === '' ||
        /^(https?:\/\/)?[\da-z.-]+\.[a-z.]{2,6}([/\w .-]*)?\/?$/.test(val),
      { message: 'Invalid URL format' }
    ),
  bought: z.boolean().default(false),
  wishlistId: z.string(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
})

export const WishlistSchema = z.object({
  id: z.string(),
  userId: z.string(),
  public: z.boolean(),
  title: z.string().min(1),
  slugUrlText: z.string().min(1),
  description: z.string().default(''),
  imageSrc: z.string().default('').refine(isValidImageSrc, {
    message: 'Only HTTPS image URLs or inline image data URLs are allowed',
  }),
  createdAt: z.string(),
  updatedAt: z.string(),
  items: z.array(WishlistItemSchema).default([]),
})

class WishlistDto extends createZodDto(WishlistSchema) {}

export const CreateWishlistSchema = WishlistSchema.omit({
  id: true,
  userId: true,
  items: true,
  createdAt: true,
  updatedAt: true,
}).strict()
export class CreateWishlistDto extends createZodDto(CreateWishlistSchema) {}

export const UpdateWishlistSchema = CreateWishlistSchema.strict()
export class UpdateWishlistDto extends createZodDto(UpdateWishlistSchema) {}

export const CreateWishlistItemSchema = WishlistItemSchema.omit({
  id: true,
  wishlistId: true,
  bought: true,
})
  .extend({
    bought: z.boolean().default(false),
  })
  .strict()
export class CreateWishlistItemDto extends createZodDto(
  CreateWishlistItemSchema
) {}

export const UpdateWishlistItemSchema = WishlistItemSchema.omit({
  id: true,
  wishlistId: true,
})
  .extend({
    id: z.number().optional(),
    wishlistId: z.string().optional(),
  })
  .strict()
export class UpdateWishlistItemDto extends createZodDto(
  UpdateWishlistItemSchema
) {}
