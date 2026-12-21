import { ApiError, GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/app-error.js";
import type { ChatMessage } from "./ai.validation.js";

const model = "gemini-3.5-flash-lite";
const timeoutMs = 20_000;

// The shape the model must answer in. Gemini gets it as a JSON schema, and we check the answer against it too.
const answerSchema = z.object({
  reply: z.string().trim().min(1),
  packageIds: z.array(z.string()),
  guests: z.number().int(),
});
const { $schema, ...responseJsonSchema } = z.toJSONSchema(answerSchema);

const unavailable = () => new AppError("The assistant is not available right now. Please try again in a moment.", 503);

export const askGemini = async (systemInstruction: string, messages: ChatMessage[]) => {
  if (!env.GEMINI_API_KEY) {
    throw unavailable();
  }

  // Gemini calls the assistant "model", and a conversation starts with the user
  const firstUser = messages.findIndex((message) => message.role === "user");
  const contents = messages.slice(firstUser).map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.text }],
  }));

  try {
    const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseJsonSchema,
        abortSignal: AbortSignal.timeout(timeoutMs),
      },
    });

    return answerSchema.parse(JSON.parse(response.text ?? ""));
  } catch (error) {
    // Quota, timeout, a wrong key or an unreadable answer: the visitor gets one friendly message, we keep the reason
    const status = error instanceof ApiError ? error.status : undefined;
    console.error("Gemini call failed:", status ?? "", error instanceof Error ? error.message : error);
    throw unavailable();
  }
};
