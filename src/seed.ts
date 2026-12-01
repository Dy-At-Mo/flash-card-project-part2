import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { db, pool } from "./db/index.ts";
import { collections, flashcards, users } from "./db/schema.ts";

const DEMO_EMAIL = "student@example.com";
const DEMO_PASSWORD = "password123";

async function seed(): Promise<void> {
  let [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, DEMO_EMAIL))
    .limit(1);

  if (!user) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    [user] = await db
      .insert(users)
      .values({ email: DEMO_EMAIL, passwordHash })
      .returning();
    console.log(`Created demo user: ${DEMO_EMAIL}`);
  } else {
    console.log(`Demo user already exists: ${DEMO_EMAIL}`);
  }

  if (!user) {
    throw new Error("Failed to resolve demo user");
  }

  const existingCollections = await db
    .select()
    .from(collections)
    .where(eq(collections.userId, user.id));

  if (existingCollections.length > 0) {
    console.log("Demo collections already exist, skipping seed data.");
    return;
  }

  const [bio] = await db
    .insert(collections)
    .values({ userId: user.id, title: "Biology Chapter 1" })
    .returning();

  const [ts] = await db
    .insert(collections)
    .values({ userId: user.id, title: "TypeScript & Express" })
    .returning();

  if (bio) {
    await db.insert(flashcards).values([
      {
        collectionId: bio.id,
        frontText: "What is the powerhouse of the cell?",
        backText: "Mitochondria",
      },
      {
        collectionId: bio.id,
        frontText: "Where does photosynthesis occur in plant cells?",
        backText: "Chloroplast",
      },
      {
        collectionId: bio.id,
        frontText: "What molecule carries genetic information in most organisms?",
        backText: "DNA (Deoxyribonucleic acid)",
      },
    ]);
  }

  if (ts) {
    await db.insert(flashcards).values([
      {
        collectionId: ts.id,
        frontText: "Which HTTP status code indicates a newly created resource?",
        backText: "201 Created",
      },
      {
        collectionId: ts.id,
        frontText: "What cookie flag prevents client-side JavaScript from reading a cookie?",
        backText: "HttpOnly",
      },
    ]);
  }

  console.log("Seeded demo collections and flashcards.");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
