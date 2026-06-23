import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userProfileTable, conversationsTable, topicsTable } from "@workspace/db";
import { eq, desc, asc, sql } from "drizzle-orm";

const router: IRouter = Router();

const DEFAULT_PROFILE_ID = 1;

router.get("/dashboard", async (_req, res) => {
  try {
    const [profile] = await db
      .select()
      .from(userProfileTable)
      .where(eq(userProfileTable.id, DEFAULT_PROFILE_ID))
      .limit(1);

    const streakDays = profile?.streakDays ?? 0;
    const totalSessions = profile?.totalSessions ?? 0;

    const today = new Date().toISOString().split("T")[0];
    const todayStart = new Date(today + "T00:00:00.000Z");

    const todayConvs = await db
      .select()
      .from(conversationsTable)
      .where(sql`${conversationsTable.createdAt} >= ${todayStart}`);
    const todaySessionCount = todayConvs.length;

    const allTopics = await db.select().from(topicsTable);

    const topTopics = [...allTopics]
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((t) => ({ ...t, lastPracticed: t.lastPracticed ?? null }));

    const weakTopics = [...allTopics]
      .sort((a, b) => a.score - b.score)
      .slice(0, 3)
      .map((t) => ({ ...t, lastPracticed: t.lastPracticed ?? null }));

    const subjectMap: Record<string, { topicCount: number; totalScore: number }> = {};
    for (const t of allTopics) {
      if (!subjectMap[t.subject]) subjectMap[t.subject] = { topicCount: 0, totalScore: 0 };
      subjectMap[t.subject].topicCount++;
      subjectMap[t.subject].totalScore += t.score;
    }
    const subjectBreakdown = Object.entries(subjectMap).map(([subject, data]) => ({
      subject,
      topicCount: data.topicCount,
      avgScore: data.topicCount > 0 ? data.totalScore / data.topicCount : 0,
    }));

    const recentConversations = await db
      .select()
      .from(conversationsTable)
      .orderBy(desc(conversationsTable.updatedAt))
      .limit(5);

    res.json({
      streakDays,
      totalSessions,
      todaySessionCount,
      topTopics,
      weakTopics,
      subjectBreakdown,
      recentConversations,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch dashboard" });
  }
});

export default router;
