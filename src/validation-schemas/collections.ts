import { z } from "zod";

export const collectionIdParamSchema = z.object({
  collectionId: z.coerce
    .number({ error: "Invalid collection ID" })
    .int("Invalid collection ID")
    .positive("Invalid collection ID"),
});

export const createCollectionSchema = z.object({
  title: z
    .string({ error: "Title is required" })
    .trim()
    .min(1, "Title is required")
    .max(100, "Title must be at most 100 characters"),
});

export const updateCollectionSchema = createCollectionSchema;

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
