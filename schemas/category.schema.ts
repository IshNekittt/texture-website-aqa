import * as z from "zod";
import { BaseResponseSchema } from "./base.schema";

export const CategorySchema = z.object({
  categoryName: z.string(),
  _id: z.string().regex(/^[0-9a-fA-F]{24}$/),
  createdAt: z.iso.datetime({ offset: true }).optional(),
  updatedAt: z.iso.datetime({ offset: true }).optional(),
});

export const SingleCategorySchema = BaseResponseSchema.extend({
  data: CategorySchema,
});

export const MultipleCategorySchema = BaseResponseSchema.extend({
  data: z.array(CategorySchema),
});

export type Category = z.infer<typeof CategorySchema>;
