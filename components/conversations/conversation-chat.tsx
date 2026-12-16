"use client";

import {
  AlertCircle,
  Check,
  LoaderCircle,
  RotateCw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useEffect, useRef } from "react";

import { ConversationDraftSummary } from "@/components/conversations/conversation-draft-summary";
import { ConversationTransactionReview } from "@/components/conversations/conversation-transaction-review";
import { ConversationTransactionSuccess } from "@/components/conversations/conversation-transaction-success";
import { useConversationChat } from "@/components/conversations/use-conversation-chat";
import type {
  Conversation,
  ConversationMessage,
  Transaction,
} from "@/db/schema";

type ConversationChatProps = {
  businessName: string;
  initialConversation: Conversation;
  initialMessages: ConversationMessage[];
  initialTransactions: Transaction[];
};

const statusConfig = {
  active: {
    label: "In progress",
    className: "border-accent/40 bg-accent/10 text-foreground",
  },
  completed: {
    label: "Completed",
    className: "border-success/30 bg-success/10 text-success-text",
  },
  abandoned: {
    label: "Abandoned",
    className: "border-border bg-surface-muted text-muted",
  },
} satisfies Record<
  Conversation["status"],
  { label: string; className: string }
>;

function MessageBubble({
  message,
  assistantName,
}: {
  message: ConversationMessage;
  assistantName: string;
}) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-6 sm:max-w-[78%] ${
          isUser
            ? "rounded-br-md bg-accent text-accent-foreground"
            : "rounded-bl-md border border-border bg-surface text-foreground"
        }`}
      >
        <p
          className={`text-[10px] font-medium uppercase tracking-[0.12em] ${
            isUser ? "text-accent-foreground/70" : "text-subtle"
          }`}
        >
          {isUser ? "You" : assistantName}
        </p>
        <p className="mt-0.5 whitespace-pre-wrap break-words">
          {message.content}
        </p>
      </div>
    </div>
  );
}

function AssistantThinking() {
  return (
    <div className="flex justify-start">
      <div className="rounded-2xl rounded-bl-md border border-border bg-surface px-3.5 py-2.5">
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-muted"
        >
          <LoaderCircle
            aria-hidden="true"
            className="size-4 animate-spin motion-reduce:animate-none"
          />
          Reviewing your message…
        </p>
      </div>
    </div>
  );
}

export function ConversationChat({
  businessName,
  initialConversation,
  initialMessages,
  initialTransactions,
}: ConversationChatProps) {
  const chat = useConversationChat(
    initialConversation,
    initialMessages,
    initialTransactions,
  );
  const listRef = useRef<HTMLDivElement>(null);
  const messageCount =
    chat.messages.length +
    (chat.pending === "send" || chat.pending === "retry" ? 1 : 0);
  const rowVirtualizer = useVirtualizer({
    count: messageCount,
    getScrollElement: () => listRef.current,
    estimateSize: () => 84,
    getItemKey: (index) =>
      index < chat.messages.length ? chat.messages[index].id : "thinking",
    overscan: 8,
  });
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const assistantName = "AI assistant";
  const isWorking = chat.pending === "send" || chat.pending === "retry";
  const status = statusConfig[chat.status];
  const visibleError = chat.error?.kind === "confirm" ? null : chat.error;
  const reviewError =
    chat.error?.kind === "confirm" ? chat.error.message : null;

  function focusComposer() {
    composerRef.current?.scrollIntoView({
      block: "center",
      behavior: "smooth",
    });
    composerRef.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (messageCount > 0) {
      rowVirtualizer.scrollToIndex(messageCount - 1, { align: "end" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat.messages, chat.pending, visibleError, messageCount]);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_27rem]">
      <section className="flex h-[62dvh] min-h-[26rem] flex-col overflow-hidden rounded-2xl border border-border bg-surface lg:h-[min(42rem,calc(100dvh_-_19rem))] lg:min-h-[30rem]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${status.className}`}
            >
              {chat.status === "completed" ? (
                <Check aria-hidden="true" className="size-3" />
              ) : null}
              {chat.status === "abandoned" ? (
                <X aria-hidden="true" className="size-3" />
              ) : null}
              {status.label}
            </span>
          </div>

          {chat.active ? (
            <button
              type="button"
              onClick={chat.requestAbandon}
              disabled={chat.pending !== null}
              className="rounded-lg px-2 py-1 text-sm font-medium text-muted transition hover:bg-surface-muted hover:text-error focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-error/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Abandon conversation
            </button>
          ) : null}
        </div>

        {chat.confirmingAbandon ? (
          <div className="border-b border-error-border bg-error-surface px-4 py-3 sm:px-5">
            <p className="text-sm font-medium text-error">
              Abandon this conversation?
            </p>
            <p className="mt-1 text-[13px] leading-5 text-muted">
              You won&apos;t be able to send more messages. The draft will stay
              visible until you start a new conversation.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void chat.confirmAbandon()}
                disabled={chat.pending !== null}
                className="inline-flex items-center justify-center rounded-lg bg-error min-h-11 px-3 py-2.5 text-sm font-medium text-surface transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-error/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {chat.pending === "abandon" ? "Abandoning…" : "Yes, abandon"}
              </button>
              <button
                type="button"
                onClick={chat.cancelAbandon}
                disabled={chat.pending !== null}
                className="inline-flex items-center justify-center rounded-lg border border-border bg-surface min-h-11 px-3 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Keep conversation
              </button>
            </div>
          </div>
        ) : null}

        <div
          ref={listRef}
          aria-label="Conversation messages"
          className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5"
        >
          {chat.messages.length === 0 && !isWorking ? (
            <div className="rounded-xl border border-dashed border-border-strong bg-surface-muted px-4 py-5 text-center">
              <Sparkles aria-hidden="true" className="mx-auto size-5 text-accent" />
              <p className="mt-2 text-sm font-medium text-foreground">
                Tell {assistantName} what happened.
              </p>
              <p className="mx-auto mt-1 max-w-sm text-[13px] leading-5 text-muted">
                Include what each transaction was for, how much, when, and how
                you paid. You can describe more than one transaction at a time.
              </p>
            </div>
          ) : (
            <div className="relative w-full" style={{ height: rowVirtualizer.getTotalSize() }}>
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const message = chat.messages[virtualRow.index];
                return (
                  <div
                    key={virtualRow.key}
                    data-index={virtualRow.index}
                    ref={rowVirtualizer.measureElement}
                    className="absolute left-0 top-0 w-full pb-3"
                    style={{ transform: 'translateY(' + virtualRow.start + 'px)' }}
                  >
                    {message ? (
                      <MessageBubble message={message} assistantName={assistantName} />
                    ) : (
                      <AssistantThinking />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-border px-4 py-3 sm:px-5">
          {visibleError ? (
            <div
              role="alert"
              className="mb-3 rounded-xl border border-error-border bg-error-surface px-3.5 py-2.5"
            >
              <div className="flex items-start gap-2">
                <AlertCircle
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-error"
                />
                <div className="min-w-0">
                  <p className="text-sm leading-5 text-error">
                    {visibleError.message}
                  </p>
                  {visibleError.kind === "send" && visibleError.content ? (
                    <button
                      type="button"
                      onClick={chat.retrySend}
                      disabled={chat.pending !== null}
                      className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-error underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-error/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RotateCw aria-hidden="true" className="size-3.5" />
                      Try again
                    </button>
                  ) : null}
                  {visibleError.kind === "interpretation" &&
                  chat.unansweredUserMessage ? (
                    <button
                      type="button"
                      onClick={() => void chat.retryInterpretation()}
                      disabled={chat.pending !== null}
                      className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-error underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-error/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RotateCw aria-hidden="true" className="size-3.5" />
                      Retry assistant
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ) : chat.unansweredUserMessage ? (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted px-3.5 py-2.5">
              <p className="text-[13px] leading-5 text-muted">
                The assistant didn&apos;t finish its reply.
              </p>
              <button
                type="button"
                onClick={() => void chat.retryInterpretation()}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
              >
                <RotateCw aria-hidden="true" className="size-3.5" />
                Continue with assistant
              </button>
            </div>
          ) : null}

          {chat.active ? (
            <form onSubmit={chat.handleSubmit}>
              <label htmlFor="conversation-message" className="sr-only">
                Message the assistant
              </label>
              <div className="flex items-end gap-2 rounded-xl border border-border-strong bg-surface-muted p-1.5 pl-3 transition focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10">
                <textarea
                  id="conversation-message"
                  ref={composerRef}
                  value={chat.input}
                  onChange={(event) => chat.changeInput(event.target.value)}
                  onKeyDown={chat.handleKeyDown}
                  rows={2}
                  disabled={chat.pending !== null || chat.confirmingAbandon}
                  placeholder={`Describe one or more transactions for ${businessName}…`}
                  className="min-h-11 flex-1 resize-none bg-transparent py-2 text-sm leading-6 text-foreground placeholder:text-placeholder focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={!chat.canSend}
                  aria-label="Send message"
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:bg-border disabled:text-subtle"
                >
                  {chat.pending === "send" ? (
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin motion-reduce:animate-none"
                    />
                  ) : (
                    <Send aria-hidden="true" className="size-4" />
                  )}
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-subtle">
                Enter to send · Shift + Enter for a new line
              </p>
            </form>
          ) : (
            <p className="rounded-xl border border-border bg-surface-muted px-3.5 py-2.5 text-[13px] leading-5 text-muted">
              {chat.status === "completed"
                ? `This conversation is complete. ${
                    chat.transactions.length > 1
                      ? "Your transactions have"
                      : "Your transaction has"
                  } been recorded. Start a new AI conversation to record more.`
                : "This conversation was abandoned. Start a new AI conversation to record transactions."}
            </p>
          )}
        </div>
      </section>

      <aside className="self-start lg:sticky lg:top-6 lg:max-h-[calc(100dvh_-_3rem)] lg:overflow-y-auto lg:pr-1">
        {chat.status === "completed" && chat.transactions.length > 0 ? (
          <ConversationTransactionSuccess
            transactions={chat.transactions}
          />
        ) : chat.readyDrafts ? (
          <ConversationTransactionReview
            drafts={chat.readyDrafts}
            pending={chat.pending === "confirm"}
            disabled={chat.pending !== null || chat.confirmingAbandon}
            error={reviewError}
            onConfirm={() => void chat.confirmReadyTransaction()}
            onMakeChanges={focusComposer}
          />
        ) : (
          <ConversationDraftSummary drafts={chat.drafts} />
        )}
      </aside>
    </div>
  );
}
