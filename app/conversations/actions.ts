"use server";

import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import {
  businesses,
  conversationMessages,
  conversations,
  transactions,
  type Conversation,
  type ConversationMessage,
  type Transaction,
} from "@/db/schema";
import {
  AuthError,
  ConflictError,
  ForbiddenError,
  logError,
  NotFoundError,
  ValidationError,
} from "@/libs/errors";
import { getSession, readSession } from "@/libs/session";
import {
  nairaToKobo,
  normalizeTransactionDraft,
  parseTransactionDateInput,
  transactionInterpretationSchema,
} from "@/libs/transaction-interpretation";
import {
  requiresCustomerAttribution,
  requiresSupplierAttribution,
} from "@/libs/transaction-scenarios";
import {
  interpretConversationMessage,
  type InterpretConversationMessageResult,
} from "@/services/conversation-interpretation";
import { resolveOrCreateCustomerByNameWithinTransaction } from "@/services/customers";
import { resolveOrCreateSupplierByNameWithinTransaction } from "@/services/suppliers";
import {
  recordTransactionWithinTransaction,
  type RecordTransactionInput,
} from "@/services/transaction";

function updateTag(tag: string) {
  revalidateTag(tag, { expire: 0 });
}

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

const confirmConversationTransactionSchema = z.object({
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
      transaction: Transaction | null;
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

export type ConfirmConversationTransactionResult =
  | {
      status: "success";
      conversation: Conversation;
      transaction: Transaction;
    }
  | { status: "conflict"; message: string }
  | ConversationErrorResult;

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

export async function confirmConversationTransaction(
  input: unknown,
): Promise<ConfirmConversationTransactionResult> {
  const session = await getSession();

  if (!session) {
    return { status: "unauthenticated" };
  }

  const parsed = confirmConversationTransactionSchema.safeParse(input);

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
          businessId: conversations.businessId,
          status: conversations.status,
          draft: conversations.draft,
          transactionId: conversations.transactionId,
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

      if (conversation.status !== "active" || conversation.transactionId) {
        return {
          status: "conflict",
          message: "This conversation has already been completed",
        } as const;
      }

      const interpretation = transactionInterpretationSchema.safeParse({
        status: "ready",
        draft: normalizeTransactionDraft(conversation.draft),
        question: null,
        explanation: null,
      });

      if (!interpretation.success) {
        const fieldErrors = z.flattenError(interpretation.error).fieldErrors;

        console.error(
          "Conversation draft validation failed during confirmation",
          {
            conversationId: parsed.data.conversationId,
            fieldErrors,
          },
        );

        return {
          status: "invalid",
          fieldErrors,
        } as const;
      }

      const draft = interpretation.data.draft;
      let customerId: string | undefined;
      let supplierId: string | undefined;

      if (
        requiresCustomerAttribution(draft.scenario!, draft.paymentMethod)
      ) {
        const customer = await resolveOrCreateCustomerByNameWithinTransaction(
          {
            businessId: conversation.businessId,
            name: draft.customerName!,
          },
          tx,
        );
        customerId = customer.id;
      }

      if (
        requiresSupplierAttribution(draft.scenario!, draft.paymentMethod)
      ) {
        const supplier = await resolveOrCreateSupplierByNameWithinTransaction(
          {
            businessId: conversation.businessId,
            name: draft.supplierName!,
          },
          tx,
        );
        supplierId = supplier.id;
      }

      const transactionInput: RecordTransactionInput = {
        businessId: conversation.businessId,
        description: draft.description!,
        amount: nairaToKobo(draft.amount!),
        scenario: draft.scenario!,
        transactionDate: parseTransactionDateInput(draft.transactionDate!),
        ...(draft.paymentMethod
          ? { paymentMethod: draft.paymentMethod }
          : {}),
        ...(customerId ? { customerId } : {}),
        ...(supplierId ? { supplierId } : {}),
      };

      const { transaction } = await recordTransactionWithinTransaction(
        transactionInput,
        tx,
        session.userId,
      );

      const [updatedConversation] = await tx
        .update(conversations)
        .set({
          status: "completed",
          transactionId: transaction.id,
          draft: interpretation.data.draft,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(conversations.id, conversation.id),
            eq(conversations.status, "active"),
            isNull(conversations.transactionId),
          ),
        )
        .returning();

      if (!updatedConversation) {
        throw new ConflictError(
          "This conversation has already been completed",
        );
      }

      return {
        status: "success",
        conversation: updatedConversation,
        transaction,
      } as const;
    });

    if (result.status === "success") {
      revalidateTag(`conversation:${parsed.data.conversationId}`, {
        expire: 0,
      });
      revalidateTag(`business-dashboard:${result.conversation.businessId}`, {
        expire: 0,
      });
      revalidateTag(`business-transactions:${result.conversation.businessId}`, {
        expire: 0,
      });
      revalidateTag(`cash-book:${result.conversation.businessId}`, {
        expire: 0,
      });
      revalidateTag(`sales-book:${result.conversation.businessId}`, {
        expire: 0,
      });
      revalidateTag(`purchases-book:${result.conversation.businessId}`, {
        expire: 0,
      });
      revalidateTag(`sales-returns-book:${result.conversation.businessId}`, {
        expire: 0,
      });
      revalidateTag(
        `purchases-returns-book:${result.conversation.businessId}`,
        {
          expire: 0,
        },
      );
      revalidateTag(`general-journal:${result.conversation.businessId}`, {
        expire: 0,
      });
      revalidateTag(`general-ledger:${result.conversation.businessId}`, {
        expire: 0,
      });
      revalidateTag(`debtors:${result.conversation.businessId}`, {
        expire: 0,
      });
      revalidateTag(`creditors:${result.conversation.businessId}`, {
        expire: 0,
      });
      revalidateTag(`customers:${result.conversation.businessId}`, {
        expire: 0,
      });
      revalidateTag(`suppliers:${result.conversation.businessId}`, {
        expire: 0,
      });
    }

    return result;
  } catch (error) {
    if (error instanceof ValidationError) {
      console.error("Conversation transaction confirmation validation failed", {
        conversationId: parsed.data.conversationId,
        fieldErrors: error.fieldErrors,
      });
      return { status: "invalid", fieldErrors: error.fieldErrors };
    }

    if (error instanceof AuthError) {
      return { status: "unauthenticated" };
    }

    if (error instanceof ForbiddenError) {
      return { status: "forbidden" };
    }

    if (error instanceof ConflictError) {
      return { status: "conflict", message: error.message };
    }

    if (error instanceof NotFoundError) {
      return { status: "error", message: error.message };
    }

    logError("Conversation transaction confirmation failed", error);
    return {
      status: "error",
      message:
        "We couldn't save this transaction because of a server error. Your details are unchanged; please try again.",
    };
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
  transaction: Transaction | null;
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

  const [messages, transactionRows] = await Promise.all([
    db
      .select()
      .from(conversationMessages)
      .where(eq(conversationMessages.conversationId, conversationId))
      .orderBy(asc(conversationMessages.createdAt)),
    row.conversation.transactionId
      ? db
          .select()
          .from(transactions)
          .where(
            and(
              eq(transactions.id, row.conversation.transactionId),
              eq(transactions.businessId, row.conversation.businessId),
            ),
          )
          .limit(1)
      : Promise.resolve([]),
  ]);

  return {
    conversation: row.conversation,
    messages,
    transaction: transactionRows[0] ?? null,
  };
}
