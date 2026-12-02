import {
  GatewayError,
  PaymentRequiredError,
  PermissionDeniedError,
  RateLimitError,
  RequestRejectedError,
  streamResponse,
} from "@lovable.dev/ai-gateway";

import {
  additionalServices,
  assistantInstructions,
  services,
} from "@/lib/craniomed-content";
import type { AssistantChatMessage } from "@/lib/craniomed-assistant-validation";

function buildGroundedReply(messages: AssistantChatMessage[]): string {
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const q = lastUser.trim().toLowerCase();

  // 1. Short greeting
  if (
    /^(hi|hello|hey|good\s*(morning|afternoon|evening)|salam|greetings|assalam)[!.,?\s]*$/i.test(
      q,
    )
  ) {
    return (
      "Hello! I’m CRANIOMED’s information assistant. You can ask me about our clinical neurodiagnostic services " +
      "(Ambulatory EEG, Home EEG, ICU EEG, IONM, QSART/QEEG, Transcranial Doppler, NCS, or Polysomnography Sleep Studies), " +
      "medical equipment rental, Craniomed Academy training, turnaround times, or UAE coverage."
    );
  }

  // 2. Medical diagnosis / personal symptom guardrail
  if (
    /\b(diagnos|symptom|pain|dizzy|seizure|headache|numbness|tingling|prescri|treat|medicine|cure|wrong with me)\b/.test(
      q,
    )
  ) {
    return (
      "I can share general information about CRANIOMED’s neurodiagnostic services, but I cannot diagnose symptoms or recommend medical treatment. " +
      "Personal health concerns should always be evaluated by a physician or neurologist.\n\n" +
      "If your clinician has ordered a study—such as EEG, NCS, or Polysomnography—our ABRET-certified team can schedule it within 48 hours across the UAE & Middle East, with neurologist reports delivered in 5 business days."
    );
  }

  // 3. Specific service matching (core clinical services)
  const matchedCore = services.filter((s) => {
    if (s.id === "ambulatory-eeg" && /\bambulatory\b/.test(q)) return true;
    if (s.id === "home-eeg" && /\bhome\b/.test(q)) return true;
    if (s.id === "icu-eeg" && /\bicu\b|critical\s*care/.test(q)) return true;
    if (
      s.id === "ionm" &&
      /\bionm\b|intraoperative|neuromonitoring|neurophysiological\s*monitoring|\bsurgery\b|\bsurgical\b|\bor\b/.test(
        q,
      )
    ) {
      return true;
    }
    if (
      s.id === "qsart" &&
      /\bqsart\b|\bqeeg\b|sudomotor|brain\s*map|autonomic|quantitative/.test(q)
    ) {
      return true;
    }
    if (s.id === "tcp" && /\btcp\b|doppler|transcranial|hemodynamic|blood\s*flow/.test(q)) {
      return true;
    }
    if (
      s.id === "ncs" &&
      /\bncs\b|\bemg\b|nerve\s*conduction|electrodiagnostic|neuropath/.test(q)
    ) {
      return true;
    }
    if (
      s.id === "polysomnography" &&
      /\bpolysomnography\b|\bpsg\b|\bsleep\b|level\s*[234]|apnea/.test(q)
    ) {
      return true;
    }
    return false;
  });

  if (matchedCore.length > 0 && !/\b(all|list|what services|services do you)\b/.test(q)) {
    const details = matchedCore
      .map((s) => `• **${s.name}** (${s.fullName}): ${s.description}`)
      .join("\n");
    return (
      `${details}\n\n` +
      "Studies are performed across the United Arab Emirates & Middle East by ABRET-certified technologists with remote board-certified neurologist oversight (48-hour scheduling, 5-business-day reports). " +
      "Would you like to submit an enquiry via our contact form or email jishnubsv@gmail.com?"
    );
  }

  // 4. General EEG overview (when user mentions EEG broadly without a specific subtype)
  if (/\beeg\b/.test(q) && !/\b(all|list|what services|services do you)\b/.test(q)) {
    return (
      "CRANIOMED offers four specialized EEG & brain-mapping modalities:\n\n" +
      "• **Ambulatory EEG**: Extended studies while patients continue daily activities.\n" +
      "• **Home EEG**: Comfortable home-based monitoring with on-site technologist setup.\n" +
      "• **ICU EEG**: Continuous critical-care hospital monitoring.\n" +
      "• **QSART / QEEG**: Quantitative EEG brain mapping and autonomic assessment.\n\n" +
      "Scheduling takes place within 48 hours and board-certified neurologist reports are delivered in 5 business days."
    );
  }

  // 5. Equipment Rental / Craniomed Academy / Training
  if (
    /\b(academy|train|workshop|seminar|education|student|vep|bera|rental|equipment|rent|lease|course|learn)\b/.test(
      q,
    )
  ) {
    const wantsRental = /\b(rent|rental|equipment|lease|machine|device)\b/.test(q);
    const wantsTraining =
      /\b(academy|train|workshop|seminar|education|student|vep|bera|course|learn)\b/.test(q);

    if (wantsRental && !wantsTraining) {
      const rental = additionalServices.find((s) => s.id === "medical-equipment-rental");
      return (
        `**${rental?.name}**: ${rental?.description}\n\n` +
        "We support hospitals and clinics across the UAE & Middle East. Use the Enquiry Form or email jishnubsv@gmail.com to discuss equipment availability and terms."
      );
    }

    return (
      "Through **Craniomed Academy** (`/academy`) and our additional services, we offer:\n\n" +
      "• **Educational Training**: Workshops, seminars, practical demonstrations, and professional education.\n" +
      "• **Neurophysiology Technician Training**: Practical training in EEG, ICU EEG, NCS, VEP, BERA, and IONM.\n" +
      "• **Medical Equipment Rental**: EEG, IONM, and neurodiagnostic equipment rental for hospitals and clinics.\n\n" +
      "You can ask about upcoming workshops or training areas anytime via the **Craniomed Academy** enquiry form or at jishnubsv@gmail.com."
    );
  }

  // 6. Pricing / Cost / Insurance
  if (/\b(price|pricing|cost|fee|rate|how much|quote|charge|insurance|pay|payment)\b/.test(q)) {
    return (
      "Specific fees and insurance arrangements depend on the type of neurodiagnostic study, setting (home, ICU, or operating room), and clinical requirements, and are not published as fixed rates.\n\n" +
      "For an accurate quote or hospital coordination details, please send a general enquiry through the form below, call **+971 4 123 4567**, or email **jishnubsv@gmail.com**."
    );
  }

  // 7. Booking / Scheduling / How it works / Turnaround
  if (
    /\b(book|schedule|appoint|turnaround|how long|how fast|when|days|hours|48|report|process|how does it work|how it works|step|prepare)\b/.test(
      q,
    )
  ) {
    return (
      "Here is how CRANIOMED arranges and delivers studies:\n\n" +
      "1. **Scheduling (48 hours)**: Submit a general enquiry or clinical request, and our desk coordinates on-site scheduling across the UAE within 48 hours.\n" +
      "2. **On-Site Recording / Monitoring**: An ABRET-certified technologist brings hospital-grade equipment to the patient’s home, ICU, or operating room.\n" +
      "3. **Physician Oversight & Report (5 business days)**: Data is transmitted securely (HIPAA-compliant) to board-certified neurologists, with reports delivered within 5 business days.\n\n" +
      "To begin, fill out the Enquiry Form or email **jishnubsv@gmail.com**."
    );
  }

  // 8. Location / Contact / UAE Coverage
  if (
    /\b(where|location|address|uae|dubai|abu dhabi|sharjah|emirates|middle east|contact|email|phone|call|reach)\b/.test(
      q,
    )
  ) {
    return (
      "CRANIOMED serves hospitals, clinics, and patients across the **United Arab Emirates & Middle East** (including Dubai, Abu Dhabi, and the Northern Emirates) — in the home, the ICU, and the operating room.\n\n" +
      "• **Email**: jishnubsv@gmail.com\n" +
      "• **Phone**: +971 4 123 4567\n" +
      "• **Online**: Use the General Enquiry form on the homepage or the Training Enquiry form on Craniomed Academy."
    );
  }

  // 9. Who We Are / Credentials / Team Experience / HIPAA
  if (
    /\b(who|about|team|experience|20|years|abret|neurolog|doctor|credential|qualif|hipaa|security|privacy|confidential|trust)\b/.test(
      q,
    )
  ) {
    return (
      "Craniomed combines hospital-grade precision with convenience across the UAE:\n\n" +
      "• **Experience That Makes a Difference**: Over **20 years** of combined professional experience in clinical neurophysiology, EEG monitoring, electrodiagnostic studies, and IONM.\n" +
      "• **Credentialed Team**: On-site ABRET-certified technologists paired with remote board-certified neurologists.\n" +
      "• **Rapid Turnaround**: Scheduling in 48 hours, clinical reports in 5 business days.\n" +
      "• **HIPAA Compliant**: Hospital-grade security standards, patient confidentiality, and encrypted neurophysiological data transmission."
    );
  }

  // 10. Explicit request for all services OR friendly guided fallback
  if (/\b(service|services|offer|provide|do you do|list|what all)\b/.test(q)) {
    const allServices = services.map((s) => `• **${s.name}** — ${s.fullName}`).join("\n");
    return (
      "CRANIOMED provides eight confirmed hospital-grade neurodiagnostic services across the UAE & Middle East:\n\n" +
      `${allServices}\n\n` +
      "We also provide **Medical Equipment Rental**, **Educational Training**, and **Neurophysiology Technician Training** through Craniomed Academy. Which service would you like to know more about?"
    );
  }

  return (
    `I can help with general information about CRANIOMED’s services, turnaround times, UAE coverage, equipment rental, or Craniomed Academy—though I don’t have specific details outside those topics for "${lastUser.slice(0, 80).trim()}".\n\n` +
    "Try asking about a specific study (such as **Ambulatory EEG**, **Home EEG**, **ICU EEG**, **IONM**, **QSART / QEEG**, **TCP**, **NCS**, or **Polysomnography**), **48-hour scheduling**, **Craniomed Academy**, or reach our team directly at **jishnubsv@gmail.com**."
  );
}

function streamTextAsSseResponse(text: string): Response {
  const encoder = new TextEncoder();
  const words = text.split(/(?<=\s)/);

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of words) {
        const frame = `data: ${JSON.stringify({ type: "response.output_text.delta", delta: chunk })}\n\n`;
        controller.enqueue(encoder.encode(frame));
      }
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });

  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store, no-transform",
    },
  });
}

async function streamOpenAiDirect(
  apiKey: string,
  messages: AssistantChatMessage[],
  signal: AbortSignal,
): Promise<Response> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      stream: true,
      max_tokens: 700,
      messages: [
        { role: "system", content: assistantInstructions },
        ...messages.map(({ role, content }) => ({ role, content })),
      ],
    }),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`OpenAI API status ${res.status}`);
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = res.body.getReader();

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data) as {
                choices?: Array<{ delta?: { content?: string } }>;
              };
              const delta = parsed.choices?.[0]?.delta?.content;
              if (delta) {
                controller.enqueue(
                  encoder.encode(
                    `data: ${JSON.stringify({ type: "response.output_text.delta", delta })}\n\n`,
                  ),
                );
              }
            } catch {
              continue;
            }
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
    cancel() {
      void reader.cancel();
    },
  });

  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store, no-transform",
    },
  });
}

async function streamGeminiDirect(
  apiKey: string,
  messages: AssistantChatMessage[],
  signal: AbortSignal,
): Promise<Response> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: assistantInstructions }] },
      contents: messages.map(({ role, content }) => ({
        role: role === "assistant" ? "model" : "user",
        parts: [{ text: content }],
      })),
      generationConfig: { maxOutputTokens: 700 },
    }),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`Gemini API status ${res.status}`);
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = res.body.getReader();

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data) as {
                candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
              };
              const delta = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
              if (delta) {
                controller.enqueue(
                  encoder.encode(
                    `data: ${JSON.stringify({ type: "response.output_text.delta", delta })}\n\n`,
                  ),
                );
              }
            } catch {
              continue;
            }
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
    cancel() {
      void reader.cancel();
    },
  });

  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store, no-transform",
    },
  });
}

export async function streamCraniomedAssistant(
  messages: AssistantChatMessage[],
  signal: AbortSignal,
): Promise<Response> {
  const lovableKey = process.env["LOVABLE_API_KEY"]?.trim();
  if (lovableKey) {
    try {
      const stream = await streamResponse(
        {
          model: "openai/gpt-6-astra",
          input: [
            { role: "developer", content: assistantInstructions },
            ...messages.map(({ role, content }) => ({ role, content })),
          ],
          max_output_tokens: 700,
        },
        { signal },
      );

      return stream.toResponse({
        headers: { "cache-control": "no-store, no-transform" },
      });
    } catch (error) {
      if (signal.aborted) throw error;
      console.warn("CRANIOMED gateway unavailable, trying direct LLM or grounded responder.");
    }
  }

  const openAiKey = process.env["OPENAI_API_KEY"]?.trim();
  if (openAiKey) {
    try {
      return await streamOpenAiDirect(openAiKey, messages, signal);
    } catch (error) {
      if (signal.aborted) throw error;
      console.warn("OpenAI direct call failed, falling back to grounded responder.");
    }
  }

  const geminiKey = process.env["GEMINI_API_KEY"]?.trim();
  if (geminiKey) {
    try {
      return await streamGeminiDirect(geminiKey, messages, signal);
    } catch (error) {
      if (signal.aborted) throw error;
      console.warn("Gemini direct call failed, falling back to grounded responder.");
    }
  }

  return streamTextAsSseResponse(buildGroundedReply(messages));
}

export function assistantGatewayError(error: unknown): Response {
  if (!(error instanceof GatewayError)) {
    console.error("CRANIOMED assistant request failed.");
    return Response.json({ error: "The assistant is temporarily unavailable." }, { status: 503 });
  }

  console.error("CRANIOMED assistant gateway failure", {
    attemptCount: error.attemptCount,
    code: error.code,
    httpStatus: error.httpStatus,
    ids: error.ids,
    outcome: error.outcome,
    recovery: error.recovery,
    remote: error.remote,
  });

  if (error instanceof PaymentRequiredError) {
    return Response.json({ error: "The assistant is temporarily unavailable." }, { status: 402 });
  }

  if (error instanceof RateLimitError) {
    return Response.json(
      { error: "Please wait a moment before sending another message." },
      { status: 429 },
    );
  }

  if (error instanceof PermissionDeniedError) {
    return Response.json(
      { error: "The assistant is not available for this request." },
      { status: 403 },
    );
  }

  if (error instanceof RequestRejectedError) {
    return Response.json(
      { error: "The assistant could not process that message." },
      { status: 400 },
    );
  }

  return Response.json({ error: "The assistant is temporarily unavailable." }, { status: 503 });
}
