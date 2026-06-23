import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { metaphorsTable } from "@workspace/db";
import { GenerateMetaphorBody } from "@workspace/api-zod";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router: IRouter = Router();

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");
  return new GoogleGenerativeAI(apiKey);
}

router.get("/metaphors", async (_req, res) => {
  try {
    const items = await db.select().from(metaphorsTable).limit(50);
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch metaphors" });
  }
});

router.post("/metaphors/generate", async (req, res) => {
  try {
    const { topic, context } = GenerateMetaphorBody.parse(req.body);

    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const contextStr = context ? ` в контексте "${context}"` : "";
    const prompt = `Ты помогаешь школьнику понять тему "${topic}"${contextStr} для подготовки к ЕНТ/SAT.

Придумай ОДНУ яркую и понятную метафору или аналогию, которая объяснит эту тему через что-то из жизни подростка: игры, соцсети, спорт, еда, YouTube, ТикТок, и т.п.

Отвечай только самой аналогией, без вводных слов. Максимум 3-4 предложения. Пиши живо и интересно! 🎯`;

    const result = await model.generateContent(prompt);
    const metaphorText = result.response.text();

    res.json({ metaphor: metaphorText, topic, context: context ?? null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to generate metaphor" });
  }
});

export default router;
