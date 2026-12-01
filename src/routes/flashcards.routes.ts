import { and, asc, eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/index.ts";
import { flashcards } from "../db/schema.ts";
import { ValidationError } from "../lib/errors.ts";
import { toFlashcardDto } from "../lib/mappers.ts";
import { requireOwnedCollection, requireOwnedFlashcard } from "../lib/ownership.ts";
import {
  cardImageUpload,
  deleteUploadedFile,
  type UploadedCardFiles,
} from "../lib/upload.ts";
import { checkAuth } from "../middleware/checkAuth.ts";
import { validateBody, validateParams } from "../middleware/validate.ts";
import { collectionIdParamSchema } from "../validation-schemas/collections.ts";
import {
  createFlashcardSchema,
  flashcardParamsSchema,
  updateFlashcardSchema,
  type CreateFlashcardInput,
  type UpdateFlashcardInput,
} from "../validation-schemas/flashcards.ts";

export const flashcardsRouter = Router({ mergeParams: true });

flashcardsRouter.use(checkAuth);

flashcardsRouter.get("/", validateParams(collectionIdParamSchema), async (req, res) => {
  const userId = req.user!.userId;
  const collectionId = Number(req.params.collectionId);

  await requireOwnedCollection(collectionId, userId);

  const rows = await db
    .select()
    .from(flashcards)
    .where(eq(flashcards.collectionId, collectionId))
    .orderBy(asc(flashcards.id));

  res.json({ cards: rows.map(toFlashcardDto) });
});

flashcardsRouter.post(
  "/",
  validateParams(collectionIdParamSchema),
  cardImageUpload,
  validateBody(createFlashcardSchema),
  async (req, res) => {
    const userId = req.user!.userId;
    const collectionId = Number(req.params.collectionId);
    const { frontText, backText } = req.body as CreateFlashcardInput;

    await requireOwnedCollection(collectionId, userId);

    const files = (req.files ?? {}) as UploadedCardFiles;
    const frontImagePath = files.frontImage?.[0]?.filename ?? null;
    const backImagePath = files.backImage?.[0]?.filename ?? null;

    const [created] = await db
      .insert(flashcards)
      .values({
        collectionId,
        frontText,
        frontImagePath,
        backText,
        backImagePath,
      })
      .returning();

    if (!created) {
      throw new Error("Failed to create flashcard");
    }

    res.status(201).json({ card: toFlashcardDto(created) });
  },
);

flashcardsRouter.patch(
  "/:cardId",
  validateParams(flashcardParamsSchema),
  cardImageUpload,
  validateBody(updateFlashcardSchema),
  async (req, res) => {
    const userId = req.user!.userId;
    const collectionId = Number(req.params.collectionId);
    const cardId = Number(req.params.cardId);
    const { frontText, backText, removeFrontImage, removeBackImage } =
      req.body as UpdateFlashcardInput;

    const files = (req.files ?? {}) as UploadedCardFiles;
    const frontFile = files.frontImage?.[0];
    const backFile = files.backImage?.[0];

    const existing = await requireOwnedFlashcard(collectionId, cardId, userId);

    const hasUpdates =
      frontText !== undefined ||
      backText !== undefined ||
      removeFrontImage === true ||
      removeBackImage === true ||
      frontFile !== undefined ||
      backFile !== undefined;

    if (!hasUpdates) {
      throw new ValidationError("At least one field or image must be provided");
    }

    const oldFilesToDelete: string[] = [];

    let nextFrontImagePath = existing.frontImagePath;
    if (frontFile) {
      if (existing.frontImagePath) oldFilesToDelete.push(existing.frontImagePath);
      nextFrontImagePath = frontFile.filename;
    } else if (removeFrontImage) {
      if (existing.frontImagePath) oldFilesToDelete.push(existing.frontImagePath);
      nextFrontImagePath = null;
    }

    let nextBackImagePath = existing.backImagePath;
    if (backFile) {
      if (existing.backImagePath) oldFilesToDelete.push(existing.backImagePath);
      nextBackImagePath = backFile.filename;
    } else if (removeBackImage) {
      if (existing.backImagePath) oldFilesToDelete.push(existing.backImagePath);
      nextBackImagePath = null;
    }

    const [updated] = await db
      .update(flashcards)
      .set({
        frontText: frontText ?? existing.frontText,
        backText: backText ?? existing.backText,
        frontImagePath: nextFrontImagePath,
        backImagePath: nextBackImagePath,
        updatedAt: new Date(),
      })
      .where(and(eq(flashcards.id, cardId), eq(flashcards.collectionId, collectionId)))
      .returning();

    if (!updated) {
      throw new Error("Failed to update flashcard");
    }

    await Promise.all(oldFilesToDelete.map((filename) => deleteUploadedFile(filename)));

    res.json({ card: toFlashcardDto(updated) });
  },
);

flashcardsRouter.delete("/:cardId", validateParams(flashcardParamsSchema), async (req, res) => {
  const userId = req.user!.userId;
  const collectionId = Number(req.params.collectionId);
  const cardId = Number(req.params.cardId);

  const existing = await requireOwnedFlashcard(collectionId, cardId, userId);

  await db
    .delete(flashcards)
    .where(and(eq(flashcards.id, cardId), eq(flashcards.collectionId, collectionId)));

  await Promise.all([
    deleteUploadedFile(existing.frontImagePath),
    deleteUploadedFile(existing.backImagePath),
  ]);

  res.json({ ok: true });
});
