import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Button } from "@/components/ui/button";
import assistantMark from "@/assets/craniomed-symbol.png.asset.json";
import {
  MAX_ASSISTANT_MESSAGES,
  prepareAssistantHistory,
} from "@/lib/craniomed-assistant-validation";
import { cn } from "@/lib/utils";
import type { UIMessage } from "ai";
import {
  ArrowLeft,
  ArrowUpRight,
  AudioLines,
  Check,
  CircleAlert,
  MessageCircle,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  createContext,
  type FormEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useNavigate } from "@tanstack/react-router";

type ConversationRecord = {
  id: string;
  title: string;
  messages: UIMessage[];
  updatedAt: number;
};

type RequestState = "idle" | "submitted" | "streaming" | "error";

type ChatContextValue = {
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

function messageText(message: UIMessage): string {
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

function useAssistantChat() {
  const value = useContext(ChatContext);
  if (!value) throw new Error("AssistantChatProvider is missing.");
  return value;
}

const starterQuestions = [
  "What does an EEG record?",
  "What happens during intraoperative neuromonitoring?",
  "What is measured in a sleep study?",
];

export function ChatWorkspace({ conversationId }: { conversationId: string }) {
  const {
    conversations,
    ensureConversation,
    createConversation,
    deleteConversation,
    sendMessage,
    stopMessage,
    retryMessage,
    requestState,
    errorFor,
  } = useAssistantChat();
  const navigate = useNavigate();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const conversation = conversations.find((item) => item.id === conversationId);
  const state = requestState(conversationId);
  const error = errorFor(conversationId);
  const messages = conversation?.messages ?? [];
  const canSend = state !== "submitted" && state !== "streaming";

  useEffect(() => {
    ensureConversation(conversationId);
  }, [conversationId, ensureConversation]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, [conversationId]);

  useEffect(() => {
    if (state === "idle") textareaRef.current?.focus();
  }, [state]);

  const createNewConversation = useCallback(() => {
    const id = createConversation();
    void navigate({ to: "/chat/$threadId", params: { threadId: id } });
  }, [createConversation, navigate]);

  const handleDeleteConversation = useCallback(
    (deletedId: string) => {
      deleteConversation(deletedId);
      if (deletedId !== conversationId) return;

      const replacement = conversations.find((item) => item.id !== deletedId);
      if (replacement) {
        void navigate({
          to: "/chat/$threadId",
          params: { threadId: replacement.id },
        });
      } else {
        createNewConversation();
      }
    },
    [conversationId, conversations, createNewConversation, deleteConversation, navigate],
  );

  const handleSubmit = useCallback(
    (message: { text: string }) => {
      const text = message.text.trim();
      if (!text || !canSend) return;
      sendMessage(conversationId, text);
      requestAnimationFrame(() => textareaRef.current?.focus());
    },
    [canSend, conversationId, sendMessage],
  );

  return (
    <div className="chat-shell">
      <aside className="chat-sidebar" aria-label="Conversations">
        <div className="chat-sidebar-top">
          <div>
            <p className="chat-sidebar-eyebrow">YOUR VISIT</p>
            <p className="chat-sidebar-title">Conversations</p>
          </div>
          <Button
            aria-label="Start a new conversation"
            className="chat-new-button"
            onClick={createNewConversation}
            size="icon-sm"
            title="Start a new conversation"
            type="button"
            variant="outline"
          >
            <Plus aria-hidden="true" />
          </Button>
        </div>
        <div className="chat-thread-list" role="list">
          {conversations.length === 0 ? (
            <p className="chat-thread-empty">Start a conversation to see it here.</p>
          ) : (
            conversations.map((item) => (
              <div
                className={cn(
                  "chat-thread-row",
                  item.id === conversationId && "chat-thread-row-active",
                )}
                key={item.id}
                role="listitem"
              >
                <Link
                  aria-current={item.id === conversationId ? "page" : undefined}
                  className="chat-thread-link"
                  params={{ threadId: item.id }}
                  to="/chat/$threadId"
                >
                  <MessageCircle aria-hidden="true" className="size-4 shrink-0" />
                  <span>{item.title}</span>
                  <ArrowUpRight aria-hidden="true" className="chat-thread-arrow size-3.5" />
                </Link>
                <Button
                  aria-label={`Delete ${item.title}`}
                  className="chat-delete-button"
                  onClick={() => handleDeleteConversation(item.id)}
                  size="icon-sm"
                  title={`Delete ${item.title}`}
                  type="button"
                  variant="ghost"
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            ))
          )}
        </div>
        <div className="chat-session-note">
          <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
          <p>Conversations stay in this visit only.</p>
        </div>
      </aside>

      <div className="chat-main">
        <div className="chat-room-heading">
          <div className="chat-assistant-mark">
            <AudioLines aria-hidden="true" className="size-5" />
          </div>
          <div className="chat-room-name">
            <h3>{conversation?.title ?? "New conversation"}</h3>
            <p>
              <span aria-hidden="true" className="chat-status-dot" /> CRANIOMED service information
            </p>
          </div>
          <Link className="chat-back-link" to="/">
            <ArrowLeft aria-hidden="true" className="size-4" />
            <span>Website</span>
          </Link>
        </div>

        <Conversation
          aria-label="Conversation with the CRANIOMED information assistant"
          className="chat-transcript"
        >
          <ConversationContent className="chat-transcript-content">
            {messages.length === 0 ? (
              <ConversationEmptyState
                className="chat-empty-state"
                description="Ask about the confirmed services, or choose a question below."
                icon={<img alt="" className="chat-empty-mark" src={assistantMark.url} />}
                title="How can we help?"
              >
                <div className="chat-welcome">
                  <p className="chat-welcome-kicker">CRANIOMED INFORMATION ASSISTANT</p>
                  <h4>Clear answers about neurophysiology.</h4>
                  <p>General information about the services offered by CRANIOMED.</p>
                  <div className="chat-starters" aria-label="Suggested questions">
                    {starterQuestions.map((question) => (
                      <Button
                        className="chat-starter-button"
                        key={question}
                        onClick={() => sendMessage(conversationId, question)}
                        type="button"
                        variant="outline"
                      >
                        {question}
                        <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
                      </Button>
                    ))}
                  </div>
                </div>
              </ConversationEmptyState>
            ) : (
              messages.map((message) => {
                const text = messageText(message);
                const isThinking =
                  message.role === "assistant" &&
                  !text &&
                  (state === "submitted" || state === "streaming");
                return (
                  <Message from={message.role} key={message.id}>
                    <MessageContent>
                      {isThinking ? (
                        <Shimmer className="text-sm" spread={3}>
                          {state === "submitted" ? "Thinking…" : "Writing a reply…"}
                        </Shimmer>
                      ) : (
                        <MessageResponse
                          isAnimating={message.role === "assistant" && state === "streaming"}
                        >
                          {text}
                        </MessageResponse>
                      )}
                    </MessageContent>
                  </Message>
                );
              })
            )}
            {error ? (
              <div className="chat-error" role="alert">
                <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
                <p>{error}</p>
                <Button
                  aria-label="Retry assistant reply"
                  className="chat-retry-button"
                  onClick={() => retryMessage(conversationId)}
                  size="icon-sm"
                  title="Retry assistant reply"
                  type="button"
                  variant="outline"
                >
                  <RotateCcw aria-hidden="true" />
                </Button>
              </div>
            ) : null}
          </ConversationContent>
        </Conversation>

        <div className="chat-composer-area">
          <PromptInput
            aria-label="Ask the CRANIOMED assistant"
            className="chat-composer"
            onSubmit={handleSubmit}
          >
            <PromptInputTextarea
              aria-label="Your message"
              autoFocus
              className="chat-composer-textarea"
              maxLength={4_000}
              placeholder="Ask a question about our services…"
              ref={textareaRef}
              rows={1}
            />
            <PromptInputFooter className="chat-composer-footer">
              <p className="chat-composer-hint">General service information only</p>
              <PromptInputSubmit
                aria-label={canSend ? "Send message" : "Stop response"}
                onStop={() => stopMessage(conversationId)}
                size="icon-sm"
                status={state === "idle" || state === "error" ? "ready" : state}
                title={canSend ? "Send message" : "Stop response"}
                variant="signal"
              />
            </PromptInputFooter>
          </PromptInput>
          <p className="chat-privacy-note">
            <Check aria-hidden="true" className="size-3.5" /> Please don’t share private health
            information.
          </p>
        </div>
      </div>
    </div>
  );
}

export function WebsiteAssistant() {
  const { createConversation } = useAssistantChat();
  const navigate = useNavigate();

  const startConversation = useCallback(() => {
    const id = createConversation();
    void navigate({ to: "/chat/$threadId", params: { threadId: id } });
  }, [createConversation, navigate]);

  return (
    <div className="assistant-preview">
      <div className="assistant-preview-copy">
        <p className="section-eyebrow">
          <span /> A HELPFUL PLACE TO BEGIN
        </p>
        <h3>Questions about neurophysiology?</h3>
        <p>
          Start a conversation for general information about EEG, intraoperative neuromonitoring, or
          sleep studies.
        </p>
        <Button
          className="assistant-start-button"
          onClick={startConversation}
          type="button"
          variant="signal"
        >
          Start a conversation
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Button>
        <p className="assistant-privacy-line">
          <ShieldCheck aria-hidden="true" className="size-4" /> Conversations are not saved after
          this visit.
        </p>
      </div>
      <div className="assistant-preview-lines" aria-hidden="true">
        <div className="assistant-line assistant-line-user">
          <span />
        </div>
        <div className="assistant-line assistant-line-bot">
          <span />
          <span />
          <span />
        </div>
        <div className="assistant-line assistant-line-user">
          <span />
        </div>
        <div className="assistant-line assistant-line-wave">
          <AudioLines />
        </div>
        <span className="assistant-preview-node node-one" />
        <span className="assistant-preview-node node-two" />
      </div>
    </div>
  );
}
