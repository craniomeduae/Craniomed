import { describe, expect, it } from "vitest";

import {
  MAX_ASSISTANT_HISTORY_CHARACTERS,
  MAX_ASSISTANT_MESSAGE_CHARACTERS,
  MAX_ASSISTANT_MESSAGES,
  assistantRequestSchema,
  prepareAssistantHistory,
} from "@/lib/craniomed-assistant-validation";
import { additionalServices, services } from "@/lib/craniomed-content";

describe("CRANIOMED assistant request limits", () => {
  it("lists all confirmed CRANIOMED services", () => {
    expect(services.map((service) => service.name)).toEqual([
      "Ambulatory EEG",
      "Home EEG",
      "ICU EEG",
      "IONM",
      "QSART / QEEG",
      "TCP",
      "Nerve Conduction Studies (NCS)",
      "Polysomnography (Sleep Study Level 2–4)",
    ]);
    expect(additionalServices.map((service) => service.name)).toEqual([
      "Medical Equipment Rental",
      "Educational Training",
      "Neurophysiology Technician Training",
    ]);
  });

  it("accepts a message at the 4,000-character limit and rejects one above it", () => {
    const accepted = "a".repeat(MAX_ASSISTANT_MESSAGE_CHARACTERS);
    const rejected = `${accepted}a`;

    expect(
      assistantRequestSchema.safeParse({
        messages: [{ role: "user", content: accepted }],
      }).success,
    ).toBe(true);
    expect(
      assistantRequestSchema.safeParse({
        messages: [{ role: "user", content: rejected }],
      }).success,
    ).toBe(false);
  });

  it("accepts 20 recent messages and rejects 21 messages", () => {
    const message = { role: "user" as const, content: "question" };

    expect(
      assistantRequestSchema.safeParse({
        messages: Array.from({ length: MAX_ASSISTANT_MESSAGES }, () => message),
      }).success,
    ).toBe(true);
    expect(
      assistantRequestSchema.safeParse({
        messages: Array.from({ length: MAX_ASSISTANT_MESSAGES + 1 }, () => message),
      }).success,
    ).toBe(false);
  });

  it("keeps the newest history within the 12,000-character total", () => {
    const messages = [
      { role: "user" as const, content: "older".repeat(2_000) },
      { role: "assistant" as const, content: "recent".repeat(1_000) },
      { role: "user" as const, content: "latest" },
    ];
    const recent = prepareAssistantHistory(messages);

    expect(recent.reduce((total, item) => total + item.content.length, 0)).toBeLessThanOrEqual(
      MAX_ASSISTANT_HISTORY_CHARACTERS,
    );
    expect(recent.at(-1)?.content).toBe("latest");
    expect(recent.some((item) => item.content === messages[0]?.content)).toBe(false);
  });

  it("accepts exactly 12,000 conversation characters and rejects one more", () => {
    const accepted = {
      messages: [
        { role: "user" as const, content: "a".repeat(4_000) },
        { role: "assistant" as const, content: "b".repeat(4_000) },
        { role: "user" as const, content: "c".repeat(4_000) },
      ],
    };
    const rejected = {
      messages: [...accepted.messages, { role: "assistant" as const, content: "d" }],
    };

    expect(assistantRequestSchema.safeParse(accepted).success).toBe(true);
    expect(assistantRequestSchema.safeParse(rejected).success).toBe(false);
  });
});
