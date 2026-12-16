"use client";

import { useRouter } from "next/navigation";
import {
  type FormEvent,
  type KeyboardEvent,
  useRef,
  useState,
} from "react";

import {
  abandonConversation,
  addUserMessage,
  confirmConversationTransaction,
  getConversation,
  retryConversationInterpretation,
  type AddUserMessageResult,
} from "@/app/conversations/actions";
import type {
  Conversation,
  ConversationMessage,
  Transaction,
} from "@/db/schema";
import {
  parseReadyTransactionDrafts,
  parseStoredTransactionDrafts,
  type TransactionDraft,
} from "@/libs/transaction-interpretation";
import { formatValidationErrors } from "@/libs/validation-errors";

type PendingAction = "send" | "retry" | "abandon" | "confirm" | null;

type InterpretationResult = Extract<
  AddUserMessageResult,
  { status: "success" }
>["interpretation"];

type ChatError = {
  kind: "send" | "interpretation" | "abandon" | "confirm" | "generic";
  message: string;
  content?: string;
};

function parseDraftBatch(draft: Record<string, unknown> | null) {
  return parseStoredTransactionDrafts(draft);
}

function toOptimisticMessage(
  conversationId: string,
  content: string,
): ConversationMessage {
  return {
    id: `pending-${crypto.randomUUID()}`,
    conversationId,
    role: "user",
    content,
    createdAt: new Date(),
  };
}

export function useConversationChat(
  initialConversation: Conversation,
  initialMessages: ConversationMessage[],
  initialTransactions: Transaction[],
) {
  const router = useRouter();
  const conversationId = initialConversation.id;
  const pendingRef = useRef<PendingAction>(null);
  const [messages, setMessages] =
    useState<ConversationMessage[]>(initialMessages);
  const [status, setStatus] = useState<Conversation["status"]>(
    initialConversation.status,
  );
  const [drafts, setDrafts] = useState<TransactionDraft[]>(() =>
    parseDraftBatch(initialConversation.draft),
  );
  const [transactions, setTransactions] =
    useState<Transaction[]>(initialTransactions);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<PendingAction>(null);
  const [error, setError] = useState<ChatError | null>(null);
  const [confirmingAbandon, setConfirmingAbandon] = useState(false);

  const active = status === "active";
  const readyDrafts = active
    ? parseReadyTransactionDrafts({ drafts })
    : null;
  const lastMessage = messages[messages.length - 1];
  const unansweredUserMessage =
    active && !pending && lastMessage?.role === "user" ? lastMessage : null;
  const canSend =
    active &&
    !pending &&
    !confirmingAbandon &&
    input.trim().length > 0;
  const canConfirm =
    readyDrafts !== null &&
    readyDrafts.length > 0 &&
    pending !== "confirm";

  async function refreshConversation() {
    const result = await getConversation(conversationId);

    if (result.status === "success") {
      setMessages(result.messages);
      setStatus(result.conversation.status);
      setDrafts(parseDraftBatch(result.conversation.draft));
      setTransactions(result.transactions);
      return;
    }

    if (result.status === "unauthenticated") {
      router.push("/api/auth/logout");
      return;
    }

    setError({
      kind: "generic",
      message: "We couldn't refresh this conversation. Please reload the page.",
    });
  }

  function handleInterpretationFailure(
    result: Exclude<InterpretationResult, { status: "success" }>,
  ) {
    if (result.status === "unauthenticated") {
      router.push("/api/auth/logout");
      return;
    }

    if (result.status === "conflict") {
      setError({ kind: "interpretation", message: result.message });
      void refreshConversation();
      return;
    }

    if (result.status === "forbidden") {
      setError({
        kind: "interpretation",
        message: "You no longer have access to this conversation.",
      });
      return;
    }

    if (result.status === "invalid") {
      const details = formatValidationErrors(result.fieldErrors);

      setError({
        kind: "interpretation",
        message:
          details ??
          "The assistant couldn't interpret that message because it was missing or invalid. Check it and try again.",
      });
      return;
    }

    setError({ kind: "interpretation", message: result.message });
  }

  async function sendMessage(rawContent: string) {
    const content = rawContent.trim();

    if (!content || pendingRef.current || status !== "active") {
      return;
    }

    pendingRef.current = "send";
    setPending("send");
    setError(null);
    setConfirmingAbandon(false);

    const optimisticMessage = toOptimisticMessage(conversationId, content);

    setMessages((current) => [...current, optimisticMessage]);

    if (input.trim() === content) {
      setInput("");
    }

    try {
      const result = await addUserMessage({ conversationId, content });

      if (result.status === "success") {
        setMessages((current) =>
          current.map((message) =>
            message.id === optimisticMessage.id ? result.message : message,
          ),
        );

        const interpretation = result.interpretation;

        if (interpretation.status === "success") {
          const assistantMessage = interpretation.message;

          setMessages((current) => [...current, assistantMessage]);
          setDrafts(interpretation.interpretation.drafts);
        } else {
          handleInterpretationFailure(interpretation);
        }

        return;
      }

      setMessages((current) =>
        current.filter((message) => message.id !== optimisticMessage.id),
      );
      setInput(content);

      if (result.status === "unauthenticated") {
        router.push("/api/auth/logout");
        return;
      }

      if (result.status === "conflict") {
        setError({ kind: "send", message: result.message, content });
        void refreshConversation();
        return;
      }

      if (result.status === "forbidden") {
        setError({
          kind: "send",
          message: "You don't have access to this conversation.",
        });
        return;
      }

      if (result.status === "invalid") {
        const details = formatValidationErrors(result.fieldErrors);

        setError({
          kind: "send",
          message: details
            ? `Your message couldn't be sent. ${details}`
            : "Your message couldn't be sent because it is missing or invalid. Check it and try again.",
          content,
        });
        return;
      }

      setError({ kind: "send", message: result.message, content });
    } catch {
      setMessages((current) =>
        current.filter((message) => message.id !== optimisticMessage.id),
      );
      setInput(content);
      setError({
        kind: "send",
        message:
          "We couldn't reach the server. Check your connection and try again.",
        content,
      });
    } finally {
      pendingRef.current = null;
      setPending(null);
    }
  }

  async function retryInterpretation() {
    if (pendingRef.current || status !== "active") {
      return;
    }

    pendingRef.current = "retry";
    setPending("retry");
    setError(null);

    try {
      const result = await retryConversationInterpretation({ conversationId });

      if (result.status === "success") {
        setMessages((current) => [...current, result.message]);
        setDrafts(result.interpretation.drafts);
        return;
      }

      handleInterpretationFailure(result);
    } catch {
      setError({
        kind: "interpretation",
        message:
          "We couldn't reach the server. Check your connection and try again.",
      });
    } finally {
      pendingRef.current = null;
      setPending(null);
    }
  }

  function retrySend() {
    if (error?.kind === "send" && error.content) {
      void sendMessage(error.content);
    }
  }

  async function confirmReadyTransaction() {
    if (pendingRef.current) {
      return;
    }

    if (status !== "active" || !readyDrafts || readyDrafts.length === 0) {
      setError({
        kind: "confirm",
        message: "The transaction details are not ready to save yet.",
      });
      return;
    }

    pendingRef.current = "confirm";
    setPending("confirm");
    setError(null);
    setConfirmingAbandon(false);

    try {
      const result = await confirmConversationTransaction({ conversationId });

      if (result.status === "success") {
        setStatus(result.conversation.status);
        setDrafts(parseDraftBatch(result.conversation.draft));
        setTransactions(result.transactions);
        return;
      }

      if (result.status === "unauthenticated") {
        router.push("/api/auth/logout");
        return;
      }

      if (result.status === "conflict") {
        setError({ kind: "confirm", message: result.message });
        await refreshConversation();
        return;
      }

      if (result.status === "forbidden") {
        setError({
          kind: "confirm",
          message: "You no longer have access to this conversation.",
        });
        return;
      }

      if (result.status === "invalid") {
        const details = formatValidationErrors(result.fieldErrors);

        setError({
          kind: "confirm",
          message:
            details ??
            "These transactions can't be saved because some required details are missing or invalid. Review the drafts and ask the assistant to correct them.",
        });
        return;
      }

      setError({ kind: "confirm", message: result.message });
    } catch {
      setError({
        kind: "confirm",
        message:
          "We couldn't save these transactions. Your details are unchanged. Please try again.",
      });
    } finally {
      pendingRef.current = null;
      setPending(null);
    }
  }

  async function confirmAbandon() {
    if (pendingRef.current || status !== "active") {
      return;
    }

    pendingRef.current = "abandon";
    setPending("abandon");
    setError(null);

    try {
      const result = await abandonConversation({ conversationId });

      if (result.status === "success") {
        setStatus(result.conversation.status);
        setConfirmingAbandon(false);
        return;
      }

      setConfirmingAbandon(false);

      if (result.status === "unauthenticated") {
        router.push("/api/auth/logout");
        return;
      }

      if (result.status === "conflict") {
        setError({ kind: "abandon", message: result.message });
        void refreshConversation();
        return;
      }

      if (result.status === "invalid") {
        setError({
          kind: "abandon",
          message: "We couldn't abandon this conversation. Please try again.",
        });
        return;
      }

      if (result.status === "forbidden") {
        setError({
          kind: "abandon",
          message: "You no longer have access to this conversation.",
        });
        return;
      }

      setError({ kind: "abandon", message: result.message });
    } catch {
      setConfirmingAbandon(false);
      setError({
        kind: "abandon",
        message:
          "We couldn't reach the server. Check your connection and try again.",
      });
    } finally {
      pendingRef.current = null;
      setPending(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) {
      return;
    }

    if (event.nativeEvent.isComposing) {
      return;
    }

    event.preventDefault();

    if (canSend) {
      void sendMessage(input);
    }
  }

  function changeInput(value: string) {
    setInput(value);

    if (error?.kind === "send" || error?.kind === "confirm") {
      setError(null);
    }
  }

  function requestAbandon() {
    setError(null);
    setConfirmingAbandon(true);
  }

  function cancelAbandon() {
    setConfirmingAbandon(false);
  }

  return {
    messages,
    status,
    active,
    drafts,
    readyDrafts,
    transactions,
    input,
    pending,
    error,
    confirmingAbandon,
    unansweredUserMessage,
    canSend,
    canConfirm,
    changeInput,
    handleSubmit,
    handleKeyDown,
    retrySend,
    retryInterpretation,
    confirmReadyTransaction,
    requestAbandon,
    cancelAbandon,
    confirmAbandon,
  };
}
