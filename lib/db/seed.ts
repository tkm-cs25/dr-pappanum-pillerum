import fs from "fs";
import path from "path";
import { eq, sql } from "drizzle-orm";
import { loadEnvLocal } from "./load-env";
import { getDb } from "./index";
import { awardCategories, batchAllowlist, user } from "./schema";
import { createCredentialUserWithoutSession } from "../auth/provision";

loadEnvLocal();

interface AllowlistSeedEntry {
  email: string;
  rollNumber: string;
  fullName: string;
  defaultRole: "batchmate" | "steward";
}

const initialAwardCategories = [
  {
    slug: "2am-debugger",
    title: "The 2 AM Debugger",
    subtitle: "For fixing what broke at 1:59 AM",
    displayOrder: 1,
  },
  {
    slug: "human-google",
    title: "The Human Google",
    subtitle: "Knows a guy who knows the answer",
    displayOrder: 2,
  },
  {
    slug: "last-minute-legend",
    title: "Last-Minute Legend",
    subtitle: "Deadline? What deadline?",
    displayOrder: 3,
  },
  {
    slug: "playlist-keeper",
    title: "Keeper of the Playlist",
    subtitle: "Sets the soundtrack for every trip and lab break",
    displayOrder: 4,
  },
];

function loadAllowlistSeedEntries(): AllowlistSeedEntry[] {
  const filePath = process.env.ALLOWLIST_SEED_PATH
    ? path.resolve(process.env.ALLOWLIST_SEED_PATH)
    : path.join(process.cwd(), "data", "allowlist.local.json");

  if (!fs.existsSync(filePath)) {
    console.warn(
      `No allowlist seed file found at ${filePath}. Skipping batchmate provisioning (award categories will still be seeded).`
    );
    return [];
  }

  const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as AllowlistSeedEntry[];
  return raw.map((entry) => ({
    email: entry.email.trim().toLowerCase(),
    rollNumber: entry.rollNumber.trim().toUpperCase(),
    fullName: entry.fullName.trim(),
    defaultRole: entry.defaultRole === "steward" ? "steward" : "batchmate",
  }));
}

async function seedBatchmate(
  db: ReturnType<typeof getDb>,
  entry: AllowlistSeedEntry
): Promise<"created" | "existing"> {
  await db
    .insert(batchAllowlist)
    .values({
      email: entry.email,
      rollNumber: entry.rollNumber,
      fullName: entry.fullName,
      defaultRole: entry.defaultRole,
    })
    .onConflictDoNothing({ target: batchAllowlist.email });

  const [existingUser] = await db
    .select({ id: user.id, role: user.role })
    .from(user)
    .where(eq(user.email, entry.email))
    .limit(1);

  if (existingUser) {
    if (entry.defaultRole === "steward" && existingUser.role !== "steward") {
      await db.update(user).set({ role: "steward", updatedAt: sql`now()` }).where(eq(user.id, existingUser.id));
    }
    await db
      .update(batchAllowlist)
      .set({
        claimedByUserId: existingUser.id,
        defaultRole: entry.defaultRole === "steward" ? "steward" : existingUser.role,
      })
      .where(eq(batchAllowlist.email, entry.email));
    return "existing";
  }

  await createCredentialUserWithoutSession({
    name: entry.fullName,
    email: entry.email,
    password: entry.rollNumber,
    role: entry.defaultRole,
  });
  return "created";
}

async function seed() {
  const db = getDb();

  for (const cat of initialAwardCategories) {
    await db
      .insert(awardCategories)
      .values(cat)
      .onConflictDoNothing({ target: awardCategories.slug });
  }

  const entries = loadAllowlistSeedEntries();
  let createdAccounts = 0;
  let existingAccounts = 0;
  const BATCH_SIZE = 8;

  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const chunk = entries.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(chunk.map((entry) => seedBatchmate(db, entry)));
    for (const r of results) {
      if (r === "created") createdAccounts += 1;
      else existingAccounts += 1;
    }
    console.log(`Processed ${Math.min(i + BATCH_SIZE, entries.length)}/${entries.length} batchmates...`);
  }

  console.log(
    `Seeded Kahanni award categories and ${entries.length} batchmates (${createdAccounts} created, ${existingAccounts} already existed).`
  );
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
