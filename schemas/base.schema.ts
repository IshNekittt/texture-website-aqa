import * as z from "zod";

export const BaseResponseSchema = z.object({
  status: z.number(),
  message: z.string(),
});

export const HttpErrorResponseSchema = BaseResponseSchema.extend({
  data: z.string(),
});

export const ValidationErrorResponseSchema = BaseResponseSchema.extend({
  data: z
    .array(
      z.object({
        message: z.string(),
        path: z.array(z.union([z.string(), z.number()])),
        type: z.string(),
        context: z.record(z.string(), z.unknown()).optional(),
      }),
    )
    .optional(),
});

export const ConflictErrorResponseSchema = BaseResponseSchema.extend({
  data: z.object({
    field: z.string(),
    value: z.string(),
  }),
});
