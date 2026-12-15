"use server";

import { and, asc, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag, updateTag } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import {
  businesses,
  conversationMessages,
  conversations,
  type Conversation,
  type ConversationMessage,
} from "@/db/schema";
import { logError } from "@/libs/errors";
import { getSession, readSession } from "@/libs/session";
import {
  interpretConversationMessage,
  type InterpretConversationMessageResult,
} from "@/services/conversation-interpretation";

const businessIdSchema = z
  .string()
  .trim()
  .min(1, { error: "Business ID is required" });
const conversationIdSchema = z
  .string()
  .trim()
  .min(1, { error: "Conversation ID is required" });

const createConversationSchema = z.object({
  businessId: businessIdSchema,
});

const getConversationSchema = z.object({
  conversationId: conversationIdSchema,
});

const addUserMessageSchema = z.object({
  conversationId: conversationIdSchema,
  content: z
    .string()
    .trim()
    .min(1, { error: "Message is required" }),
});

const abandonConversationSchema = z.object({
  conversationId: conversationIdSchema,
});

type ConversationErrorResult =
  | { status: "unauthenticated" }
  | { status: "forbidden" }
  | { status: "invalid"; fieldErrors: Record<string, string[] | undefined> }
  | { status: "error"; message: string };

export type CreateConversationResult =
  | { status: "success"; conversation: Conversation }
  | ConversationErrorResult;

export type GetConversationResult =
  | {
      status: "success";
      conversation: Conversation;
      messages: ConversationMessage[];
    }
  | ConversationErrorResult;

export type AddUserMessageResult =
  | {
      status: "success";
      message: ConversationMessage;
      interpretation: InterpretConversationMessageResult;
    }
  | { status: "conflict"; message: string }
  | ConversationErrorResult;

export type AbandonConversationResult =
  | { status: "success"; conversation: Conversation }
  | { status: "conflict"; message: string }
  | ConversationErrorResult;

export type RetryConversationInterpretationResult =
  InterpretConversationMessageResult;

export async function createConversation(
  input: unknown,
): Promise<CreateConversationResult> {
  const session = await getSession();

  if (!session) {
    return { status: "unauthenticated" };
  }

  const parsed = createConversationSchema.safeParse(input);

  if (!parsed.success) {
    return {
      status: "invalid",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const [business] = await db
      .select({ id: businesses.id })
      .from(businesses)
      .where(
        and(
          eq(businesses.id, parsed.data.businessId),
          eq(businesses.ownerId, session.userId),
        ),
      )
      .limit(1);

    if (!business) {
      return { status: "forbidden" };
    }

    const [conversation] = await db
      .insert(conversations)
      .values({
        businessId: parsed.data.businessId,
        userId: session.userId,
        status: "active",
        draft: null,
      })
      .returning();

    return { status: "success", conversation };
  } catch (error) {
    logError("Conversation creation failed", error);
    return { status: "error", message: "Something went wrong" };
  }
}

export async function getConversation(
  conversationId: string,
): Promise<GetConversationResult> {
  const session = await readSession();

  if (!session) {
    return { status: "unauthenticated" };
  }

  const parsed = getConversationSchema.safeParse({ conversationId });

  if (!parsed.success) {
    return {
      status: "invalid",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const conversation = await getConversationByUserId(
      session.userId,
      parsed.data.conversationId,
    );

    if (!conversation) {
      return { status: "forbidden" };
    }

    return { status: "success", ...conversation };
  } catch (error) {
    logError("Conversation lookup failed", error);
    return { status: "error", message: "Something went wrong" };
  }
}

export async function addUserMessage(
  input: unknown,
): Promise<AddUserMessageResult> {
  const session = await getSession();

  if (!session) {
    return { status: "unauthenticated" };
  }

  const parsed = addUserMessageSchema.safeParse(input);

  if (!parsed.success) {
    return {
      status: "invalid",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [conversation] = await tx
        .select({
          id: conversations.id,
          status: conversations.status,
        })
        .from(conversations)
        .innerJoin(businesses, eq(businesses.id, conversations.businessId))
        .where(
          and(
            eq(conversations.id, parsed.data.conversationId),
            eq(conversations.userId, session.userId),
            eq(businesses.ownerId, session.userId),
          ),
        )
        .limit(1);

      if (!conversation) {
        return { status: "forbidden" } as const;
      }

      if (conversation.status !== "active") {
        return {
          status: "conflict",
          message: "Conversation is no longer active",
        } as const;
      }

      const [message] = await tx
        .insert(conversationMessages)
        .values({
          conversationId: conversation.id,
          role: "user",
          content: parsed.data.content,
        })
        .returning();

      await tx
        .update(conversations)
        .set({ updatedAt: new Date() })
        .where(eq(conversations.id, conversation.id));

      return { status: "success", message } as const;
    });

    if (result.status !== "success") {
      return result;
    }

    updateTag(`conversation:${parsed.data.conversationId}`);

    const interpretation = await interpretConversationMessage({
      conversationId: parsed.data.conversationId,
      content: parsed.data.content,
    });

    if (interpretation.status === "success") {
      updateTag(`conversation:${parsed.data.conversationId}`);
    }

    return {
      status: "success",
      message: result.message,
      interpretation,
    };
  } catch (error) {
    logError("Conversation message creation failed", error);
    return { status: "error", message: "Something went wrong" };
  }
}

export async function retryConversationInterpretation(
  input: unknown,
): Promise<RetryConversationInterpretationResult> {
  const session = await getSession();

  if (!session) {
    return { status: "unauthenticated" };
  }

  const parsed = getConversationSchema.safeParse(input);

  if (!parsed.success) {
    return {
      status: "invalid",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const [latestMessage] = await db
      .select({
        role: conversationMessages.role,
        content: conversationMessages.content,
        conversationStatus: conversations.status,
      })
      .from(conversationMessages)
      .innerJoin(
        conversations,
        eq(conversations.id, conversationMessages.conversationId),
      )
      .innerJoin(businesses, eq(businesses.id, conversations.businessId))
      .where(
        and(
          eq(conversationMessages.conversationId, parsed.data.conversationId),
          eq(conversations.userId, session.userId),
          eq(businesses.ownerId, session.userId),
        ),
      )
      .orderBy(desc(conversationMessages.createdAt))
      .limit(1);

    if (!latestMessage) {
      return { status: "forbidden" };
    }

    if (latestMessage.conversationStatus !== "active") {
      return {
        status: "conflict",
        message: "Conversation is no longer active",
      };
    }

    if (latestMessage.role !== "user") {
      return {
        status: "conflict",
        message: "The assistant has already replied to the latest message",
      };
    }

    const result = await interpretConversationMessage({
      conversationId: parsed.data.conversationId,
      content: latestMessage.content,
    });

    if (result.status === "success") {
      updateTag(`conversation:${parsed.data.conversationId}`);
    }

    return result;
  } catch (error) {
    logError("Conversation interpretation retry failed", error);
    return { status: "error", message: "Something went wrong" };
  }
}

export async function abandonConversation(
  input: unknown,
): Promise<AbandonConversationResult> {
  const session = await getSession();

  if (!session) {
    return { status: "unauthenticated" };
  }

  const parsed = abandonConversationSchema.safeParse(input);

  if (!parsed.success) {
    return {
      status: "invalid",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [conversation] = await tx
        .select({
          id: conversations.id,
          status: conversations.status,
        })
        .from(conversations)
        .innerJoin(businesses, eq(businesses.id, conversations.businessId))
        .where(
          and(
            eq(conversations.id, parsed.data.conversationId),
            eq(conversations.userId, session.userId),
            eq(businesses.ownerId, session.userId),
          ),
        )
        .limit(1);

      if (!conversation) {
        return { status: "forbidden" } as const;
      }

      if (conversation.status !== "active") {
        return {
          status: "conflict",
          message: "Only active conversations can be abandoned",
        } as const;
      }

      const [updatedConversation] = await tx
        .update(conversations)
        .set({ status: "abandoned" })
        .where(
          and(
            eq(conversations.id, conversation.id),
            eq(conversations.status, "active"),
          ),
        )
        .returning();

      if (!updatedConversation) {
        return {
          status: "conflict",
          message: "Only active conversations can be abandoned",
        } as const;
      }

      return {
        status: "success",
        conversation: updatedConversation,
      } as const;
    });

    if (result.status === "success") {
      updateTag(`conversation:${parsed.data.conversationId}`);
    }

    return result;
  } catch (error) {
    logError("Conversation abandonment failed", error);
    return { status: "error", message: "Something went wrong" };
  }
}

async function getConversationByUserId(
  userId: string,
  conversationId: string,
): Promise<{
  conversation: Conversation;
  messages: ConversationMessage[];
} | null> {
  "use cache";
  cacheTag(`conversation:${conversationId}`);
  cacheLife("minutes");

  const [row] = await db
    .select({ conversation: conversations })
    .from(conversations)
    .innerJoin(businesses, eq(businesses.id, conversations.businessId))
    .where(
      and(
        eq(conversations.id, conversationId),
        eq(conversations.userId, userId),
        eq(businesses.ownerId, userId),
      ),
    )
    .limit(1);

  if (!row) {
    return null;
  }

  const messages = await db
    .select()
    .from(conversationMessages)
    .where(eq(conversationMessages.conversationId, conversationId))
    .orderBy(asc(conversationMessages.createdAt));

  return {
    conversation: row.conversation,
    messages,
  };
}
