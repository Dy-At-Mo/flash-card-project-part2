import type { CollectionRow, FlashcardRow, UserRow } from "../db/schema.ts";
import type { CollectionDto, FlashcardDto, UserDto } from "../shared/types.ts";

export function toUserDto(row: UserRow): UserDto {
  return {
    id: row.id,
    email: row.email,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toCollectionDto(
  row: CollectionRow,
  cardCount: number,
): CollectionDto {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    cardCount,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toFlashcardDto(row: FlashcardRow): FlashcardDto {
  return {
    id: row.id,
    collectionId: row.collectionId,
    frontText: row.frontText,
    frontImageUrl: row.frontImagePath ? `/uploads/${row.frontImagePath}` : null,
    backText: row.backText,
    backImageUrl: row.backImagePath ? `/uploads/${row.backImagePath}` : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
