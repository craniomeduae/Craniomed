import {
  GatewayError,
  PaymentRequiredError,
  PermissionDeniedError,
  RateLimitError,
  RequestRejectedError,
  streamResponse,
} from "@lovable.dev/ai-gateway";

import { assistantInstructions } from "@/lib/craniomed-content";
import type { AssistantChatMessage } from "@/lib/craniomed-assistant-validation";

export async function streamCraniomedAssistant(
  messages: AssistantChatMessage[],
  signal: AbortSignal,
): Promise<Response> {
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
