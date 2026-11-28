import { loadEnvLocal } from "./load-env";
import { getDb } from "./index";
import { awardCategories, batchAllowlist } from "./schema";

loadEnvLocal();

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

const initialAllowlist = [
  {
    email: "steward@tkmce.ac.in",
    rollNumber: "TKM25CS001",
    fullName: "Batch Steward",
    inviteCode: "KAHANNI-STEWARD-25",
    defaultRole: "steward" as const,
  },
];

async function seed() {
  const db = getDb();

  for (const cat of initialAwardCategories) {
    await db
      .insert(awardCategories)
      .values(cat)
      .onConflictDoNothing({ target: awardCategories.slug });
  }

  for (const entry of initialAllowlist) {
    await db
      .insert(batchAllowlist)
      .values({ ...entry, email: entry.email.toLowerCase() })
      .onConflictDoNothing({ target: batchAllowlist.email });
  }

  console.log("Seeded KAHAANI award categories and initial steward allowlist.");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
