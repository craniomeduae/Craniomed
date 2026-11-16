import { createFileRoute } from "@tanstack/react-router";

import { assistantRequestSchema } from "@/lib/craniomed-assistant-validation";

export const Route = createFileRoute("/api/assistant")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;

        try {
          body = await request.json();
        } catch {
          return Response.json(
            { error: "The message could not be read." },
            { status: 400 },
          );
        }

        const parsed = assistantRequestSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json(
            { error: "Please shorten your message and try again." },
            { status: 400 },
          );
        }

        const abortController = new AbortController();
        request.signal.addEventListener(
          "abort",
          () => abortController.abort(request.signal.reason),
          { once: true },
        );

        try {
          const { streamCraniomedAssistant } = await import(
            "@/lib/craniomed-assistant.server"
          );
          return await streamCraniomedAssistant(
            parsed.data.messages,
            abortController.signal,
          );
        } catch (error) {
          const { assistantGatewayError } = await import(
            "@/lib/craniomed-assistant.server"
          );
          return assistantGatewayError(error);
        }
      },
    },
  },
});