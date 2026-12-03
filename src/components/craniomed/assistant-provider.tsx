import { Button } from "@/components/ui/button";
import {
  MAX_ASSISTANT_MESSAGES,
  prepareAssistantHistory,
} from "@/lib/craniomed-assistant-validation";
import type { UIMessage } from "ai";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import {
  createContext,
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "@tanstack/react-router";

const LazyRobotStage = lazy(() =>
  import("@/components/ui/robot-hero").then((mod) => ({
    default: mod.RobotStage,
  })),
);

export type ConversationRecord = {
  id: string;
  title: string;
  messages: UIMessage[];
  updatedAt: number;
};

export type RequestState = "idle" | "submitted" | "streaming" | "error";

export type ChatContextValue = {
  conversations: ConversationRecord[];
  ensureConversation: (id: string) => void;
  createConversation: () => string;
  deleteConversation: (id: string) => void;
  sendMessage: (id: string, text: string) => void;
  stopMessage: (id: string) => void;
  retryMessage: (id: string) => void;
  requestState: (id: string) => RequestState;
  errorFor: (id: string) => string | undefined;
};

const ChatContext = createContext<ChatContextValue | null>(null);

function createMessage(role: "user" | "assistant", text: string): UIMessage {
  return {
    id: crypto.randomUUID(),
    role,
    parts: [{ type: "text", text }],
  };
}

export function messageText(message: UIMessage): string {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");
}

export function AssistantChatProvider({ children }: { children: ReactNode }) {
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [states, setStates] = useState<Record<string, RequestState>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const activeControllers = useRef(new Map<string, AbortController>());

  useEffect(
    () => () => {
      for (const controller of activeControllers.current.values()) {
        controller.abort();
      }
    },
    [],
  );

  const ensureConversation = useCallback((id: string) => {
    setConversations((current) => {
      if (current.some((conversation) => conversation.id === id)) return current;
      return [
        {
          id,
          title: "New conversation",
          messages: [],
          updatedAt: Date.now(),
        },
        ...current,
      ];
    });
  }, []);

  const createConversation = useCallback(() => {
    const id = crypto.randomUUID();
    setConversations((current) => [
      { id, title: "New conversation", messages: [], updatedAt: Date.now() },
      ...current,
    ]);
    return id;
  }, []);

  const deleteConversation = useCallback((id: string) => {
    activeControllers.current.get(id)?.abort();
    activeControllers.current.delete(id);
    setConversations((current) => current.filter((conversation) => conversation.id !== id));
    setStates((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setDrafts((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }, []);

  const updateAssistantText = useCallback((id: string, assistantId: string, text: string) => {
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id !== id
          ? conversation
          : {
              ...conversation,
              messages: conversation.messages.map((message) =>
                message.id === assistantId
                  ? { ...message, parts: [{ type: "text", text }] }
                  : message,
              ),
              updatedAt: Date.now(),
            },
      ),
    );
  }, []);

  const runMessage = useCallback(
    async (id: string, text: string, isRetry = false) => {
      const conversation = conversations.find((item) => item.id === id);
      if (
        !conversation ||
        activeControllers.current.has(id) ||
        states[id] === "submitted" ||
        states[id] === "streaming"
      ) {
        return;
      }

      const userMessage = isRetry ? undefined : createMessage("user", text);
      const assistantMessage = createMessage("assistant", "");
      const prior = isRetry ? conversation.messages.slice(0, -1) : conversation.messages;
      const nextMessages = [...prior, ...(userMessage ? [userMessage] : []), assistantMessage];

      setConversations((current) =>
        current.map((item) =>
          item.id !== id
            ? item
            : {
                ...item,
                title:
                  item.title === "New conversation" && userMessage
                    ? text.slice(0, 42).trim() || "New conversation"
                    : item.title,
                messages: nextMessages,
                updatedAt: Date.now(),
              },
        ),
      );
      setStates((current) => ({ ...current, [id]: "submitted" }));
      setErrors((current) => ({ ...current, [id]: "" }));

      const controller = new AbortController();
      activeControllers.current.set(id, controller);

      try {
        const history = prepareAssistantHistory(
          nextMessages
            .filter((message) => message.id !== assistantMessage.id)
            .map((message) => ({
              role: message.role as "user" | "assistant",
              content: messageText(message),
            }))
            .filter((message) => message.content.length > 0)
            .slice(-MAX_ASSISTANT_MESSAGES),
        );
        const response = await fetch("/api/assistant", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: history }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const result: unknown = await response.json().catch(() => null);
          const message =
            result &&
            typeof result === "object" &&
            "error" in result &&
            typeof result.error === "string"
              ? result.error
              : "The assistant could not reply. Please try again.";
          throw new Error(message);
        }

        if (!response.body) {
          throw new Error("The assistant response could not be read.");
        }

        setStates((current) => ({ ...current, [id]: "streaming" }));
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffered = "";
        let answer = "";

        const consumeEvents = (source: string) => {
          buffered += source;
          let boundary = /\r?\n\r?\n/.exec(buffered);
          while (boundary && boundary.index !== undefined) {
            const frame = buffered.slice(0, boundary.index);
            buffered = buffered.slice(boundary.index + boundary[0].length);
            for (const line of frame.split("\n")) {
              if (!line.startsWith("data:")) continue;
              const data = line.slice(5).trim();
              if (!data || data === "[DONE]") continue;
              let event: { type?: unknown; delta?: unknown; error?: unknown };
              try {
                event = JSON.parse(data) as typeof event;
              } catch {
                continue;
              }
              if (event.type === "response.output_text.delta" && typeof event.delta === "string") {
                answer += event.delta;
                updateAssistantText(id, assistantMessage.id, answer);
              }
              if (event.type === "response.failed" || event.type === "error") {
                throw new Error("The assistant could not finish that reply.");
              }
            }
            boundary = /\r?\n\r?\n/.exec(buffered);
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          consumeEvents(decoder.decode(value, { stream: true }));
        }
        consumeEvents(decoder.decode());

        if (!answer.trim()) {
          throw new Error("The assistant returned an empty reply. Please try again.");
        }
        setStates((current) => ({ ...current, [id]: "idle" }));
      } catch (error) {
        if (controller.signal.aborted) {
          setConversations((current) =>
            current.map((item) =>
              item.id !== id
                ? item
                : {
                    ...item,
                    messages: item.messages.filter(
                      (message) =>
                        message.id !== assistantMessage.id || messageText(message).length > 0,
                    ),
                  },
            ),
          );
          setStates((current) => ({ ...current, [id]: "idle" }));
        } else {
          setStates((current) => ({ ...current, [id]: "error" }));
          setErrors((current) => ({
            ...current,
            [id]:
              error instanceof Error
                ? error.message
                : "The assistant could not reply. Please try again.",
          }));
          setDrafts((current) => ({ ...current, [id]: text }));
        }
      } finally {
        if (activeControllers.current.get(id) === controller) {
          activeControllers.current.delete(id);
        }
      }
    },
    [conversations, states, updateAssistantText],
  );

  const sendMessage = useCallback(
    (id: string, text: string) => {
      void runMessage(id, text);
    },
    [runMessage],
  );

  const stopMessage = useCallback((id: string) => {
    activeControllers.current.get(id)?.abort();
  }, []);

  const retryMessage = useCallback(
    (id: string) => {
      const conversation = conversations.find((item) => item.id === id);
      const text = drafts[id];
      if (!conversation || !text) return;
      void runMessage(id, text, true);
    },
    [conversations, drafts, runMessage],
  );

  const value = useMemo<ChatContextValue>(
    () => ({
      conversations,
      ensureConversation,
      createConversation,
      deleteConversation,
      sendMessage,
      stopMessage,
      retryMessage,
      requestState: (id) => states[id] ?? "idle",
      errorFor: (id) => errors[id],
    }),
    [
      conversations,
      ensureConversation,
      createConversation,
      deleteConversation,
      sendMessage,
      stopMessage,
      retryMessage,
      states,
      errors,
    ],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useAssistantChat() {
  const value = useContext(ChatContext);
  if (!value) throw new Error("AssistantChatProvider is missing.");
  return value;
}

export function WebsiteAssistant() {
  const { createConversation } = useAssistantChat();
  const navigate = useNavigate();
  const previewRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [ctaHovered, setCtaHovered] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const startConversation = useCallback(() => {
    const id = createConversation();
    void navigate({ to: "/chat/$threadId", params: { threadId: id } });
  }, [createConversation, navigate]);

  return (
    <div ref={previewRef} className="assistant-preview">
      <div className="assistant-preview-copy">
        <p className="section-eyebrow">
          <span /> A HELPFUL PLACE TO BEGIN
        </p>
        <h3>Questions about neurophysiology?</h3>
        <p>
          Start a conversation for general information about EEG, intraoperative neuromonitoring, or
          sleep studies.
        </p>
        <div className="assistant-start-wrap">
          <Button
            className="assistant-start-button"
            onClick={startConversation}
            onMouseEnter={() => setCtaHovered(true)}
            onMouseLeave={() => setCtaHovered(false)}
            onFocus={() => setCtaHovered(true)}
            onBlur={() => setCtaHovered(false)}
            type="button"
            variant="signal"
          >
            <span className="assistant-start-visor" aria-hidden="true">
              <span className="assistant-start-eye" />
              <span className="assistant-start-eye" />
            </span>
            <span>Start a conversation</span>
            <ArrowUpRight aria-hidden="true" className="size-4 assistant-start-arrow" />
            <span className="assistant-start-hover-bar" aria-hidden="true" />
          </Button>
        </div>
        <p className="assistant-privacy-line">
          <ShieldCheck aria-hidden="true" className="size-4" /> Conversations are not saved after
          this visit.
        </p>
      </div>
      <div className="assistant-robot-slot">
        {mounted ? (
          <Suspense fallback={<div className="robot-stage robot-stage-loading" style={{ height: 340 }} />}>
            <LazyRobotStage
              eventSource={previewRef}
              height={340}
              scale={1.55}
              isHovered={ctaHovered}
              caption=""
            />
          </Suspense>
        ) : (
          <div className="robot-stage robot-stage-loading" style={{ height: 340 }} />
        )}
      </div>
    </div>
  );
}
