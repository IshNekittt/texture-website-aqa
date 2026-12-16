import * as z from "zod";
import { BaseResponseSchema } from "./base.schema";

const CategorySchema = z.object({
  categoryName: z.string(),
  _id: z.string().regex(/^[0-9a-fA-F]{24}$/),
  createdAt: z.iso.date().optional(),
  updatedAt: z.iso.date().optional(),
});

export const SingleCategorySchema = BaseResponseSchema.extend({
  data: CategorySchema,
});

export const MultipleCategorySchema = BaseResponseSchema.extend({
  data: z.array(CategorySchema),
});

export type Category = z.infer<typeof CategorySchema>;
