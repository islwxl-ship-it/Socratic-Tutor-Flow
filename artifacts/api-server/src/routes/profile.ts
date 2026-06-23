import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userProfileTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateProfileBody } from "@workspace/api-zod";

const router: IRouter = Router();

const DEFAULT_PROFILE_ID = 1;

async function ensureProfile() {
  const [existing] = await db
    .select()
    .from(userProfileTable)
    .where(eq(userProfileTable.id, DEFAULT_PROFILE_ID))
    .limit(1);
  if (existing) return existing;
  const [created] = await db
    .insert(userProfileTable)
    .values({ name: "Ученик", subject: "ENT", difficultyLevel: 2 })
    .returning();
  return created;
}

router.get("/profile", async (_req, res) => {
  try {
    const profile = await ensureProfile();
    res.json({
      ...profile,
      lastActiveDate: profile.lastActiveDate ?? null,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch profile" });
  }
});

router.put("/profile", async (req, res) => {
  try {
    const body = UpdateProfileBody.parse(req.body);
    const profile = await ensureProfile();

    const today = new Date().toISOString().split("T")[0];
    let newStreakDays = profile.streakDays;
    let newTotalSessions = profile.totalSessions;

    if (profile.lastActiveDate !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0];
      newStreakDays = profile.lastActiveDate === yesterdayStr ? profile.streakDays + 1 : 1;
      newTotalSessions = profile.totalSessions + 1;
    }

    const [updated] = await db
      .update(userProfileTable)
      .set({
        name: body.name ?? profile.name,
        subject: body.subject ?? profile.subject,
        difficultyLevel: body.difficultyLevel ?? profile.difficultyLevel,
        streakDays: newStreakDays,
        lastActiveDate: today,
        totalSessions: newTotalSessions,
      })
      .where(eq(userProfileTable.id, DEFAULT_PROFILE_ID))
      .returning();

    res.json({ ...updated, lastActiveDate: updated.lastActiveDate ?? null });
  } catch (err) {
    res.status(400).json({ error: "Invalid request" });
  }
});

export default router;
