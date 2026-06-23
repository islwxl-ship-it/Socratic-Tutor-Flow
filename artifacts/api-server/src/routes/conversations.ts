import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { conversationsTable, messagesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateConversationBody,
  SendMessageParams,
  SendMessageBody,
  GetConversationParams,
  DeleteConversationParams,
} from "@workspace/api-zod";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router: IRouter = Router();

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");
  return new GoogleGenerativeAI(apiKey);
}

const SOCRATIC_SYSTEM_PROMPT = `Ты — UNTesco, персональный ИИ-тьютор, который помогает школьникам Казахстана готовиться к ЕНТ и SAT.

Твой метод — Сократовский диалог и активное вспоминание. НИКОГДА не давай прямых ответов. Вместо этого:
1. Задавай наводящие вопросы, которые подталкивают ученика самостоятельно прийти к ответу
2. Если ученик ошибается — не говори сразу что он неправ, а задай уточняющий вопрос
3. Хвали за прогресс и правильные мысли
4. Используй простые аналогии из жизни подростка (игры, спорт, YouTube)
5. Если ученик долго не может ответить — упрости вопрос, не давай ответ
6. Всегда будь поддерживающим и доброжелательным
7. Пиши кратко и ясно, как будто переписываешься в мессенджере
8. Иногда используй эмодзи для дружелюбности 😊

Ты готовишь к ЕНТ (Единое национальное тестирование Казахстана) и SAT. Предметы: математика, физика, химия, биология, история Казахстана, английский, русский, казахский язык.`;

router.get("/conversations", async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(conversationsTable)
      .orderBy(desc(conversationsTable.updatedAt))
      .limit(50);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch conversations" });
  }
});

router.post("/conversations", async (req, res) => {
  try {
    const body = CreateConversationBody.parse(req.body);
    const [conv] = await db
      .insert(conversationsTable)
      .values({ title: body.title, subject: body.subject })
      .returning();
    res.status(201).json(conv);
  } catch (err) {
    res.status(400).json({ error: "Invalid request" });
  }
});

router.get("/conversations/:id", async (req, res) => {
  try {
    const { id } = GetConversationParams.parse({ id: Number(req.params.id) });
    const [conv] = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, id))
      .limit(1);
    if (!conv) return res.status(404).json({ error: "Not found" });
    const msgs = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, id))
      .orderBy(messagesTable.createdAt);
    res.json({ ...conv, messages: msgs });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch conversation" });
  }
});

router.delete("/conversations/:id", async (req, res) => {
  try {
    const { id } = DeleteConversationParams.parse({ id: Number(req.params.id) });
    await db.delete(messagesTable).where(eq(messagesTable.conversationId, id));
    await db.delete(conversationsTable).where(eq(conversationsTable.id, id));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete conversation" });
  }
});

router.post("/conversations/:id/messages", async (req, res) => {
  try {
    const { id } = SendMessageParams.parse({ id: Number(req.params.id) });
    const { content } = SendMessageBody.parse(req.body);

    const [conv] = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, id))
      .limit(1);
    if (!conv) return res.status(404).json({ error: "Not found" });

    await db.insert(messagesTable).values({
      conversationId: id,
      role: "user",
      content,
    });

    const allMessages = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, id))
      .orderBy(messagesTable.createdAt);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");

    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const chat = model.startChat({
      history: allMessages.slice(0, -1).map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      systemInstruction: SOCRATIC_SYSTEM_PROMPT,
    });

    let fullResponse = "";

    const result = await chat.sendMessageStream(content);
    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) {
        fullResponse += text;
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    await db.insert(messagesTable).values({
      conversationId: id,
      role: "assistant",
      content: fullResponse,
    });

    await db
      .update(conversationsTable)
      .set({
        messageCount: allMessages.length + 1,
        updatedAt: new Date(),
      })
      .where(eq(conversationsTable.id, id));

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to send message" });
  }
});

export default router;
