import { and, desc, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/index.ts";
import { collections, flashcards } from "../db/schema.ts";
import { toCollectionDto } from "../lib/mappers.ts";
import { requireOwnedCollection } from "../lib/ownership.ts";
import { deleteUploadedFile } from "../lib/upload.ts";
import { checkAuth } from "../middleware/checkAuth.ts";
import { validateBody, validateParams } from "../middleware/validate.ts";
import {
  collectionIdParamSchema,
  createCollectionSchema,
  updateCollectionSchema,
  type CreateCollectionInput,
  type UpdateCollectionInput,
} from "../validation-schemas/collections.ts";

export const collectionsRouter = Router();

collectionsRouter.use(checkAuth);

async function countCollectionCards(collectionId: number): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(flashcards)
    .where(eq(flashcards.collectionId, collectionId));
  return row?.count ?? 0;
}

collectionsRouter.get("/", async (req, res) => {
  const userId = req.user!.userId;

  const rows = await db
    .select({
      collection: collections,
      cardCount: sql<number>`cast(count(${flashcards.id}) as int)`,
    })
    .from(collections)
    .leftJoin(flashcards, eq(flashcards.collectionId, collections.id))
    .where(eq(collections.userId, userId))
    .groupBy(collections.id)
    .orderBy(desc(collections.createdAt), desc(collections.id));

  res.json({
    collections: rows.map((row) => toCollectionDto(row.collection, row.cardCount)),
  });
});

collectionsRouter.get(
  "/:collectionId",
  validateParams(collectionIdParamSchema),
  async (req, res) => {
    const userId = req.user!.userId;
    const collectionId = Number(req.params.collectionId);

    const collection = await requireOwnedCollection(collectionId, userId);
    const cardCount = await countCollectionCards(collectionId);

    res.json({ collection: toCollectionDto(collection, cardCount) });
  },
);

collectionsRouter.post("/", validateBody(createCollectionSchema), async (req, res) => {
  const userId = req.user!.userId;
  const { title } = req.body as CreateCollectionInput;

  const [created] = await db
    .insert(collections)
    .values({ userId, title })
    .returning();

  if (!created) {
    throw new Error("Failed to create collection");
  }

  res.status(201).json({ collection: toCollectionDto(created, 0) });
});

collectionsRouter.patch(
  "/:collectionId",
  validateParams(collectionIdParamSchema),
  validateBody(updateCollectionSchema),
  async (req, res) => {
    const userId = req.user!.userId;
    const collectionId = Number(req.params.collectionId);
    const { title } = req.body as UpdateCollectionInput;

    await requireOwnedCollection(collectionId, userId);

    const [updated] = await db
      .update(collections)
      .set({ title })
      .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
      .returning();

    if (!updated) {
      throw new Error("Failed to update collection");
    }

    const cardCount = await countCollectionCards(collectionId);
    res.json({ collection: toCollectionDto(updated, cardCount) });
  },
);

collectionsRouter.delete(
  "/:collectionId",
  validateParams(collectionIdParamSchema),
  async (req, res) => {
    const userId = req.user!.userId;
    const collectionId = Number(req.params.collectionId);

    await requireOwnedCollection(collectionId, userId);

    const cardImages = await db
      .select({
        frontImagePath: flashcards.frontImagePath,
        backImagePath: flashcards.backImagePath,
      })
      .from(flashcards)
      .where(eq(flashcards.collectionId, collectionId));

    await db
      .delete(collections)
      .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)));

    await Promise.all(
      cardImages.flatMap((card) => [
        deleteUploadedFile(card.frontImagePath),
        deleteUploadedFile(card.backImagePath),
      ]),
    );

    res.json({ ok: true });
  },
);
