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

function buildGroundedReply(userQuery: string): string {
  const q = userQuery.toLowerCase();

  // Check if the user is asking about personal symptoms / medical diagnosis
  if (
    /\b(diagnos|symptom|pain|dizzy|seizure|headache|numbness|tingling|prescri|treat|medicine|what is wrong with me)\b/.test(
      q,
    )
  ) {
    return (
      "I can share general information about CRANIOMED’s neurodiagnostic services, but I cannot diagnose symptoms or recommend medical treatment. " +
      "Personal clinical questions should be evaluated by your physician or neurologist.\n\n" +
      "If you or your care team are looking to arrange a diagnostic study—such as EEG, Nerve Conduction Studies (NCS), or Polysomnography—our team provides hospital-grade testing across the UAE & Middle East with scheduling in 48 hours and reports in 5 business days. " +
      "You can submit a general enquiry via our contact form or email jishnubsv@gmail.com."
    );
  }

  // Specific service queries
  const matchedCore = services.filter((s) => {
    const terms = `${s.name} ${s.fullName} ${s.id}`.toLowerCase();
    if (q.includes("ambulatory") && terms.includes("ambulatory")) return true;
    if (q.includes("home") && terms.includes("home")) return true;
    if (q.includes("icu") && terms.includes("icu")) return true;
    if ((q.includes("ionm") || q.includes("surgery") || q.includes("intraoperative")) && terms.includes("ionm")) return true;
    if ((q.includes("qsart") || q.includes("qeeg") || q.includes("autonomic") || q.includes("mapping")) && terms.includes("qsart")) return true;
    if ((q.includes("tcp") || q.includes("doppler") || q.includes("transcranial")) && terms.includes("tcp")) return true;
    if ((q.includes("ncs") || q.includes("nerve") || q.includes("emg") || q.includes("conduction")) && terms.includes("ncs")) return true;
    if ((q.includes("sleep") || q.includes("polysomnography") || q.includes("psg")) && terms.includes("polysomnography")) return true;
    return false;
  });

  if (matchedCore.length > 0) {
    const details = matchedCore
      .map((s) => `• **${s.name}** (${s.fullName}): ${s.description}`)
      .join("\n");
    return (
      `Here is general information on the requested CRANIOMED service${matchedCore.length > 1 ? "s" : ""}:\n\n` +
      `${details}\n\n` +
      "All studies are performed across the United Arab Emirates (in the home, ICU, or operating room) by ABRET-certified technologists with remote board-certified neurologist oversight. Scheduling is available within 48 hours, with reports delivered in 5 business days."
    );
  }

  // General EEG query
  if (/\beeg\b/.test(q)) {
    return (
      "CRANIOMED provides comprehensive hospital-grade EEG services across the UAE & Middle East:\n\n" +
      "• **Ambulatory EEG**: Extended EEG studies while patients continue daily activities.\n" +
      "• **Home EEG**: Comfortable home-based EEG monitoring with on-site technologist setup and remote physician oversight.\n" +
      "• **ICU EEG**: Continuous critical care monitoring for non-convulsive seizure detection and acute evaluation.\n" +
      "• **QSART / QEEG**: Quantitative EEG brain mapping and autonomic evaluation.\n\n" +
      "Studies are scheduled within 48 hours, and board-certified neurologist reports are delivered in 5 business days. Would you like to make an enquiry via our contact form or at jishnubsv@gmail.com?"
    );
  }

  // Academy / Training / Equipment Rental
  if (/\b(academy|train|workshop|seminar|education|student|vep|bera|rental|equipment|rent)\b/.test(q)) {
    const extras = additionalServices
      .map((s) => `• **${s.name}**: ${s.description}`)
      .join("\n");
    return (
      "Alongside clinical diagnostics, CRANIOMED supports hospitals and clinicians with equipment rental and structured neurophysiology education:\n\n" +
      `${extras}\n\n` +
      "Through **Craniomed Academy** (`/academy`), we focus on EEG monitoring, EMG & Nerve Conduction Studies (NCS), and VEP, BERA & IONM through theoretical seminars, practical demonstrations, and hands-on workshops."
    );
  }

  // Team / Who We Are / Credentials / Turnaround / Contact
  if (/\b(who|about|team|experience|abret|doctor|neurolog|turnaround|hour|day|hipaa|contact|email|phone|where|uae|dubai|location|book|schedule)\b/.test(q)) {
    return (
      "CRANIOMED provides hospital-grade neurodiagnostic services across the United Arab Emirates & Middle East — in the home, the ICU, and the operating room.\n\n" +
      "• **Experience & Credentialed Team**: Over 20 years of combined clinical and technical experience, uniting on-site ABRET-certified technologists with remote board-certified neurologists.\n" +
      "• **Rapid Turnaround**: Scheduling within 48 hours and clinical reports in 5 business days.\n" +
      "• **HIPAA Compliant**: Hospital-grade security standards, patient confidentiality, and encrypted neurophysiological data transmission.\n" +
      "• **Contact**: Reach us through the Enquiry Form on this page, call +971 4 123 4567, or email jishnubsv@gmail.com."
    );
  }

  // Default overview
  const allServices = services.map((s) => `• **${s.name}** — ${s.fullName}`).join("\n");
  return (
    "Welcome to CRANIOMED. We provide hospital-grade neurodiagnostic services across the United Arab Emirates & Middle East — in the home, the ICU, and the operating room:\n\n" +
    `${allServices}\n\n` +
    "We also offer **Medical Equipment Rental**, **Educational Training**, and **Neurophysiology Technician Training** through Craniomed Academy.\n\n" +
    "Studies are supported by ABRET-certified technologists and board-certified neurologists (20+ years combined experience), with scheduling in 48 hours and reports in 5 business days. Feel free to ask about any specific test or send an enquiry to jishnubsv@gmail.com."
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
      console.warn("CRANIOMED gateway unavailable, falling back to grounded responder.");
    }
  }

  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  return streamTextAsSseResponse(buildGroundedReply(lastUserMessage));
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
