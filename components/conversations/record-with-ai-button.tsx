"use client";

import { LoaderCircle, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { createConversation } from "@/app/conversations/actions";

type RecordWithAiButtonProps = {
  businessId: string;
  label?: string;
  pendingLabel?: string;
  className?: string;
};

export function RecordWithAiButton({
  businessId,
  label = "Record with AI",
  pendingLabel = "Starting...",
  className = "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent min-h-11 px-4 py-3 text-sm font-medium text-accent-foreground transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/35 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto",
}: RecordWithAiButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startConversation() {
    if (pending) {
      return;
    }

    setPending(true);
    setError(null);

    try {
      const result = await createConversation({ businessId });

      if (result.status === "success") {
        router.push(
          `/businesses/${businessId}/conversations/${result.conversation.id}`,
        );
        return;
      }

      if (result.status === "unauthenticated") {
        router.push("/api/auth/logout");
        return;
      }

      if (result.status === "forbidden") {
        setError("You don't have access to this business.");
        return;
      }

      if (result.status === "invalid") {
        setError("We couldn't start the conversation. Please try again.");
        return;
      }

      setError(result.message);
    } catch {
      setError("We couldn't reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:items-end">
      <button
        type="button"
        onClick={() => void startConversation()}
        disabled={pending}
        className={className}
      >
        {pending ? (
          <LoaderCircle
            aria-hidden="true"
            className="h-4 w-4 animate-spin motion-reduce:animate-none"
          />
        ) : (
          <Sparkles aria-hidden="true" className="h-4 w-4" />
        )}
        {pending ? pendingLabel : label}
      </button>
      {error ? (
        <p
          role="alert"
          className="max-w-xs text-[13px] leading-5 text-error sm:text-right"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
