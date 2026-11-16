import { createFileRoute } from "@tanstack/react-router";

import { assistantRequestSchema } from "@/lib/craniomed-assistant-validation";

export const Route = createFileRoute("/api/assistant")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const declaredLength = request.headers.get("content-length");
        if (declaredLength && Number(declaredLength) > 32_000) {
          return Response.json(
            { error: "Please shorten your message and try again." },
            { status: 413 },
          );
        }

        const reader = request.body?.getReader();
        if (!reader) {
          return Response.json({ error: "The message could not be read." }, { status: 400 });
        }

        const chunks: Uint8Array[] = [];
        let receivedBytes = 0;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            receivedBytes += value.byteLength;
            if (receivedBytes > 32_000) {
              await reader.cancel();
              return Response.json(
                { error: "Please shorten your message and try again." },
                { status: 413 },
              );
            }
            chunks.push(value);
          }
        } catch {
          return Response.json({ error: "The message could not be read." }, { status: 400 });
        }

        const bytes = new Uint8Array(receivedBytes);
        let offset = 0;
        for (const chunk of chunks) {
          bytes.set(chunk, offset);
          offset += chunk.byteLength;
        }

        let body: unknown;
        try {
          body = JSON.parse(new TextDecoder().decode(bytes));
        } catch {
          return Response.json({ error: "The message could not be read." }, { status: 400 });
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
          const { streamCraniomedAssistant } = await import("@/lib/craniomed-assistant.server");
          return await streamCraniomedAssistant(parsed.data.messages, abortController.signal);
        } catch (error) {
          const { assistantGatewayError } = await import("@/lib/craniomed-assistant.server");
          return assistantGatewayError(error);
        }
      },
    },
  },
});
