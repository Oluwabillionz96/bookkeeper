import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { getBusinessDashboard } from "@/app/businesses/actions";
import { getConversation } from "@/app/conversations/actions";
import { ConversationChat } from "@/components/conversations/conversation-chat";

export const metadata: Metadata = {
  title: "Record with AI | Bookkeeper",
  description:
    "Describe a transaction in plain language and review the details as they fill in.",
};

export const instant = false;

type ConversationPageProps = {
  params: Promise<{ businessId: string; conversationId: string }>;
};

export default async function ConversationPage({
  params,
}: ConversationPageProps) {
  const { businessId, conversationId } = await params;
  const [conversationResult, dashboard] = await Promise.all([
    getConversation(conversationId),
    getBusinessDashboard(businessId),
  ]);

  if (conversationResult.status === "unauthenticated") {
    redirect("/api/auth/logout");
  }

  if (
    conversationResult.status !== "success" ||
    conversationResult.conversation.businessId !== businessId
  ) {
    notFound();
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-6 sm:py-8">
      <Link
        href={`/businesses/${businessId}`}
        className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-muted transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to dashboard
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            New transaction
          </p>
          <h1 className="mt-2 font-display text-[clamp(2rem,4vw,2.75rem)] leading-[1.05] tracking-[-0.02em]">
            Record with AI
          </h1>
        </div>
        <p className="max-w-sm text-sm leading-6 text-muted sm:pb-1 sm:text-right">
          Describe what happened for {dashboard.business.name}. The details fill
          in as you chat.
        </p>
      </div>

      <div className="mt-5">
        <ConversationChat
          businessName={dashboard.business.name}
          initialConversation={conversationResult.conversation}
          initialMessages={conversationResult.messages}
          initialTransactions={conversationResult.transactions}
        />
      </div>
    </div>
  );
}
