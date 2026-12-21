import { ApiError, GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/app-error.js";
import type { ChatMessage } from "./ai.validation.js";

// Free models are often "busy", so when one fails the next one is tried
const models = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemma-4-26b-a4b-it"];
const totalTimeoutMs = 20_000; // the longest a visitor waits
const attemptTimeoutMs = 8_000; // one slow model must leave time for the next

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

  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const deadline = AbortSignal.timeout(totalTimeoutMs);

  // The list is gone through twice: a busy model is often free a few seconds later
  for (const model of [...models, ...models]) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseJsonSchema,
          abortSignal: AbortSignal.any([deadline, AbortSignal.timeout(attemptTimeoutMs)]),
        },
      });

      return answerSchema.parse(JSON.parse(response.text ?? ""));
    } catch (error) {
      // Busy, quota, timeout, a wrong key or an unreadable answer: keep the reason for us
      const status = error instanceof ApiError ? error.status : undefined;
      console.error(`Gemini call failed (${model}):`, status ?? "", error instanceof Error ? error.message : error);
      if (deadline.aborted) break; // the visitor has waited long enough
    }
  }

  // Nothing worked: the visitor gets one friendly message
  throw unavailable();
};
