import { z } from "zod";

export const flashcardParamsSchema = z.object({
  collectionId: z.coerce
    .number({ error: "Invalid collection ID" })
    .int("Invalid collection ID")
    .positive("Invalid collection ID"),
  cardId: z.coerce
    .number({ error: "Invalid flashcard ID" })
    .int("Invalid flashcard ID")
    .positive("Invalid flashcard ID"),
});

const booleanFlagSchema = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .transform((val) => val === true || val === "true")
  .optional();

export const createFlashcardSchema = z.object({
  frontText: z
    .string({ error: "Front text is required" })
    .trim()
    .min(1, "Front text is required")
    .max(2000, "Front text must be at most 2000 characters"),
  backText: z
    .string({ error: "Back text is required" })
    .trim()
    .min(1, "Back text is required")
    .max(2000, "Back text must be at most 2000 characters"),
});

export const updateFlashcardSchema = z.object({
  frontText: z
    .string()
    .trim()
    .min(1, "Front text is required")
    .max(2000, "Front text must be at most 2000 characters")
    .optional(),
  backText: z
    .string()
    .trim()
    .min(1, "Back text is required")
    .max(2000, "Back text must be at most 2000 characters")
    .optional(),
  removeFrontImage: booleanFlagSchema,
  removeBackImage: booleanFlagSchema,
});

export type CreateFlashcardInput = z.infer<typeof createFlashcardSchema>;
export type UpdateFlashcardInput = z.infer<typeof updateFlashcardSchema>;
