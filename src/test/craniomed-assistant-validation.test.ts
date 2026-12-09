import { describe, expect, it } from "vitest";

import {
  MAX_ASSISTANT_HISTORY_CHARACTERS,
  MAX_ASSISTANT_MESSAGE_CHARACTERS,
  MAX_ASSISTANT_MESSAGES,
  assistantRequestSchema,
  prepareAssistantHistory,
} from "@/lib/craniomed-assistant-validation";
import { additionalServices, services } from "@/lib/craniomed-content";
import { streamCraniomedAssistant } from "@/lib/craniomed-assistant.server";

describe("CRANIOMED assistant request limits", () => {
  it("lists all confirmed CRANIOMED services", () => {
    expect(services.map((service) => service.name)).toEqual([
      "Ambulatory EEG",
      "Home EEG",
      "ICU EEG",
      "IONM",
      "QSART / QEEG",
      "TCD",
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

  it("streams a grounded SSE reply tailored to user intent even without external API keys", async () => {
    const prevLovable = process.env["LOVABLE_API_KEY"];
    const prevOpenAi = process.env["OPENAI_API_KEY"];
    const prevGemini = process.env["GEMINI_API_KEY"];
    delete process.env["LOVABLE_API_KEY"];
    delete process.env["OPENAI_API_KEY"];
    delete process.env["GEMINI_API_KEY"];

    async function ask(prompt: string) {
      const response = await streamCraniomedAssistant(
        [{ role: "user", content: prompt }],
        new AbortController().signal,
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("text/event-stream");
      const text = await response.text();
      expect(text).toContain("response.output_text.delta");
      expect(text).toContain("data: [DONE]");
      return text
        .split("\n")
        .filter((line) => line.startsWith("data:") && !line.includes("[DONE]"))
        .map((line) => (JSON.parse(line.slice(5).trim()) as { delta?: string }).delta ?? "")
        .join("");
    }

    try {
      const greeting = await ask("hi");
      expect(greeting).toContain("CRANIOMED’s assistant");
      expect(greeting).not.toContain("Welcome to CRANIOMED");

      const pricing = await ask("How much does it cost?");
      expect(pricing).toContain("insurance");
      expect(pricing).toContain("info@craniomed.me");

      const eegReply = await ask("What EEG services do you offer?");
      expect(eegReply).toContain("Ambulatory EEG");

      const ecgReply = await ask("what is ECG");
      expect(ecgReply).toContain("heart");
      expect(ecgReply).toContain("Electroencephalogram");
      expect(ecgReply).toContain("Home EEG");

      const sleepCompare = await ask("What is the difference between sleep study level 2 and 3?");
      expect(sleepCompare).toContain("Level 2");
      expect(sleepCompare).toContain("Level 3");

      const experience = await ask("what is yor experience");
      expect(experience).toContain("20+ years");

      const security = await ask("what is security ypu provide");
      expect(security).toContain("Encrypted Neuro Telemetry");

      const trust = await ask("how trust");
      expect(trust).toContain(
        "American Board Certified EEG / EMG / Polysomnography Technologist",
      );

      const weakness = await ask("what is your team weakness");
      expect(weakness).toContain("scope and boundaries");

      const academy = await ask("what acadamical services");
      expect(academy).toContain("Craniomed Academy");

      const additional = await ask("additional service");
      expect(additional).toContain("Additional Services");
      expect(additional).toContain("Medical Equipment Rental");
      expect(additional).not.toContain("eight core neurodiagnostic services");

      const contact = await ask("how contact");
      expect(contact).not.toContain("+971 4 123 4567");
      expect(contact).toContain("+971 54 385 0963");

      const about = await ask("who are you");
      expect(about).toContain("Record");
      expect(about).toContain("Monitor");
      expect(about).toContain("Evaluate");

      const websiteGuide = await ask("tell me about the website forms");
      expect(websiteGuide).toContain("General Enquiry Form");
      expect(websiteGuide).toContain("Academy Training Enquiry Form");

      const distinctReplies = new Set([
        experience,
        security,
        trust,
        weakness,
        academy,
        additional,
        contact,
        about,
        websiteGuide,
      ]);
      expect(distinctReplies.size).toBe(9);

      const prepRes = await streamCraniomedAssistant(
        [
          { role: "user", content: "Tell me about Nerve Conduction Studies" },
          { role: "assistant", content: "NCS measures peripheral nerve function." },
          { role: "user", content: "Does it hurt and how should I prepare?" },
        ],
        new AbortController().signal,
      );
      const prepText = (await prepRes.text())
        .split("\n")
        .filter((line) => line.startsWith("data:") && !line.includes("[DONE]"))
        .map((line) => (JSON.parse(line.slice(5).trim()) as { delta?: string }).delta ?? "")
        .join("");
      expect(prepText).toContain("Nerve Conduction Studies");
      expect(prepText).toContain("lotions");
    } finally {
      if (prevLovable !== undefined) process.env["LOVABLE_API_KEY"] = prevLovable;
      if (prevOpenAi !== undefined) process.env["OPENAI_API_KEY"] = prevOpenAi;
      if (prevGemini !== undefined) process.env["GEMINI_API_KEY"] = prevGemini;
    }
  });
});
