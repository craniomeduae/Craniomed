import { z } from "zod";

export const MAX_ASSISTANT_MESSAGES = 20;
export const MAX_ASSISTANT_MESSAGE_CHARACTERS = 4_000;
export const MAX_ASSISTANT_HISTORY_CHARACTERS = 12_000;

export const assistantRequestSchema = z
  .object({
    messages: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          content: z.string().min(1).max(MAX_ASSISTANT_MESSAGE_CHARACTERS),
        }),
      )
      .min(1)
      .max(MAX_ASSISTANT_MESSAGES),
  })
  .strict()
  .refine(
    ({ messages }) =>
      messages.reduce((total, message) => total + message.content.length, 0) <=
      MAX_ASSISTANT_HISTORY_CHARACTERS,
    "Conversation history is too long.",
  );

export type AssistantChatMessage = z.infer<
  typeof assistantRequestSchema
>["messages"][number];

export function prepareAssistantHistory(
  messages: AssistantChatMessage[],
): AssistantChatMessage[] {
  const recent: AssistantChatMessage[] = [];
  let characterTotal = 0;

  for (const message of messages.slice(-MAX_ASSISTANT_MESSAGES).reverse()) {
    if (
      characterTotal + message.content.length >
      MAX_ASSISTANT_HISTORY_CHARACTERS
    ) {
      continue;
    }

    recent.unshift(message);
    characterTotal += message.content.length;
  }

  return recent;
}