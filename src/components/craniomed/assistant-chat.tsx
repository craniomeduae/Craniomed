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
import { RobotStage, RobotVisorMark } from "@/components/ui/robot-hero";
import { messageText, useAssistantChat } from "@/components/craniomed/assistant-provider";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CircleAlert,
  MessageCircle,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";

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
  const chatShellRef = useRef<HTMLDivElement>(null);
  const [starterHovered, setStarterHovered] = useState(false);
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
    <>
      <div className="chat-bg-robot" aria-hidden="true">
        <RobotStage
          eventSource={chatShellRef}
          height="100%"
          scale={1.85}
          isHovered={starterHovered || state === "submitted" || state === "streaming"}
          caption=""
        />
      </div>
      <div ref={chatShellRef} className="chat-shell">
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
            <RobotVisorMark active={state === "submitted" || state === "streaming"} />
          </div>
          <div className="chat-room-name">
            <h3>{conversation?.title ?? "New conversation"}</h3>
            <p>
              <span aria-hidden="true" className="chat-status-dot" /> CRANIOMED service information
            </p>
          </div>
          <Link className="chat-back-link" to="/">
            <ArrowLeft aria-hidden="true" className="size-4" />
            <span>Back</span>
          </Link>
        </div>

        <Conversation
          aria-label="Conversation with the CRANIOMED information assistant"
          className="chat-transcript"
        >
          <ConversationContent className="chat-transcript-content">
            {messages.length === 0 ? (
              <ConversationEmptyState className="chat-empty-state">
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
                        onMouseEnter={() => setStarterHovered(true)}
                        onMouseLeave={() => setStarterHovered(false)}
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
    </>
  );
}
