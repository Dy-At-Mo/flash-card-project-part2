import { and, eq } from "drizzle-orm";
import { db } from "../db/index.ts";
import {
  collections,
  flashcards,
  type CollectionRow,
  type FlashcardRow,
} from "../db/schema.ts";
import { NotFoundError } from "./errors.ts";

export async function requireOwnedCollection(
  collectionId: number,
  userId: number,
): Promise<CollectionRow> {
  const [collection] = await db
    .select()
    .from(collections)
    .where(
      and(eq(collections.id, collectionId), eq(collections.userId, userId)),
    )
    .limit(1);

  if (!collection) {
    throw new NotFoundError("Collection not found");
  }

  return collection;
}

export async function requireOwnedFlashcard(
  collectionId: number,
  cardId: number,
  userId: number,
): Promise<FlashcardRow> {
  await requireOwnedCollection(collectionId, userId);

  const [card] = await db
    .select()
    .from(flashcards)
    .where(
      and(
        eq(flashcards.id, cardId),
        eq(flashcards.collectionId, collectionId),
      ),
    )
    .limit(1);

  if (!card) {
    throw new NotFoundError("Flashcard not found");
  }

  return card;
}
