import { z } from "zod";

const userMessage = z.object({
  role: z.literal("user"),
  text: z.string({ error: "Write a message" }).trim().min(1, "Write a message").max(500, "Message must be 500 characters or less"),
});
const assistantMessage = z.object({
  role: z.literal("assistant"),
  text: z.string().trim().min(1).max(1500),
});

// POST /ai/chat. The browser sends the last few messages, because the API does not store chats.
export const chatBodySchema = z.object({
  messages: z
    .array(z.discriminatedUnion("role", [userMessage, assistantMessage]), { error: "messages is required" })
    .min(1, "Write a message")
    .max(10, "Send at most the last 10 messages")
    .refine((messages) => messages.at(-1)?.role === "user", "The last message must be from the user"),
});

export type ChatBody = z.infer<typeof chatBodySchema>;
export type ChatMessage = ChatBody["messages"][number];
