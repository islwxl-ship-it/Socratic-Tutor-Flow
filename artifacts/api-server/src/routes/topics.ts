import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { topicsTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import { RecordTopicErrorParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/topics", async (_req, res) => {
  try {
    const topics = await db.select().from(topicsTable).orderBy(asc(topicsTable.name));
    res.json(topics.map((t) => ({ ...t, lastPracticed: t.lastPracticed ?? null })));
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch topics" });
  }
});

router.post("/topics/:id/record-error", async (req, res) => {
  try {
    const { id } = RecordTopicErrorParams.parse({ id: Number(req.params.id) });
    const [topic] = await db.select().from(topicsTable).where(eq(topicsTable.id, id)).limit(1);
    if (!topic) return res.status(404).json({ error: "Not found" });

    const newErrorCount = topic.errorCount + 1;
    const total = topic.correctCount + newErrorCount;
    const newScore = total === 0 ? 0.5 : topic.correctCount / total;

    const [updated] = await db
      .update(topicsTable)
      .set({
        errorCount: newErrorCount,
        score: newScore,
        lastPracticed: new Date().toISOString().split("T")[0],
      })
      .where(eq(topicsTable.id, id))
      .returning();

    res.json({ ...updated, lastPracticed: updated.lastPracticed ?? null });
  } catch (err) {
    res.status(500).json({ error: "Failed to record error" });
  }
});

export default router;
