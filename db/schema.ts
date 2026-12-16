import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
});

export const businesses = sqliteTable("businesses", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const accounts = sqliteTable(
  "accounts",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    type: text("type", {
      enum: ["asset", "liability", "equity", "income", "expense"],
    }).notNull(),
    normalBalance: text("normal_balance", {
      enum: ["debit", "credit"],
    }).notNull(),
    description: text("description"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("accounts_business_id_code_unique").on(
      table.businessId,
      table.code,
    ),
  ],
);

export const customers = sqliteTable(
  "customers",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    index("customers_business_id_idx").on(table.businessId),
    uniqueIndex("customers_business_id_name_unique").on(
      table.businessId,
      table.name,
    ),
  ],
);

export const suppliers = sqliteTable(
  "suppliers",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    index("suppliers_business_id_idx").on(table.businessId),
    uniqueIndex("suppliers_business_id_name_unique").on(
      table.businessId,
      table.name,
    ),
  ],
);

export const transactions = sqliteTable(
  "transactions",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    customerId: text("customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    supplierId: text("supplier_id").references(() => suppliers.id, {
      onDelete: "set null",
    }),
    description: text("description").notNull(),
    amount: integer("amount").notNull(),
    type: text("type", {
      enum: [
        "sale",
        "purchase",
        "expense",
        "customer_debt_repayment",
        "supplier_debt_payment",
        "owner_investment",
        "owner_withdrawal",
        "sales_return",
        "purchase_return",
        "opening_balance",
      ],
    }).notNull(),
    // Date-only value: Unix seconds at 00:00 UTC for a business calendar date.
    transactionDate: integer("transaction_date", {
      mode: "timestamp",
    }).notNull(),
    source: text("source", { enum: ["manual", "ai"] })
      .notNull()
      .default("manual"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    index("transactions_business_id_idx").on(table.businessId),
    index("transactions_business_id_customer_id_idx").on(
      table.businessId,
      table.customerId,
    ),
    index("transactions_business_id_supplier_id_idx").on(
      table.businessId,
      table.supplierId,
    ),
    check(
      "transactions_type_valid",
      sql`${table.type} IN ('sale', 'purchase', 'expense', 'customer_debt_repayment', 'supplier_debt_payment', 'owner_investment', 'owner_withdrawal', 'sales_return', 'purchase_return', 'opening_balance')`,
    ),
  ],
);

export const journalEntries = sqliteTable(
  "journal_entries",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    transactionId: text("transaction_id")
      .notNull()
      .unique()
      .references(() => transactions.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [index("journal_entries_business_id_idx").on(table.businessId)],
);

export const journalEntryLines = sqliteTable(
  "journal_entry_lines",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    journalEntryId: text("journal_entry_id")
      .notNull()
      .references(() => journalEntries.id, { onDelete: "cascade" }),
    accountId: text("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "restrict" }),
    debit: integer("debit").notNull().default(0),
    credit: integer("credit").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("journal_entry_lines_journal_entry_id_idx").on(table.journalEntryId),
    index("journal_entry_lines_account_id_idx").on(table.accountId),
    check("journal_entry_lines_debit_non_negative", sql`${table.debit} >= 0`),
    check("journal_entry_lines_credit_non_negative", sql`${table.credit} >= 0`),
    check(
      "journal_entry_lines_not_both_positive",
      sql`NOT (${table.debit} > 0 AND ${table.credit} > 0)`,
    ),
    check(
      "journal_entry_lines_one_positive",
      sql`${table.debit} > 0 OR ${table.credit} > 0`,
    ),
  ],
);

export const sessions = sqliteTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

export const conversations = sqliteTable(
  "conversations",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    transactionId: text("transaction_id").references(() => transactions.id, {
      onDelete: "set null",
    }),
    status: text("status", {
      enum: ["active", "completed", "abandoned"],
    })
      .notNull()
      .default("active"),
    draft: text("draft", { mode: "json" }).$type<Record<string, unknown>>(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    index("conversations_business_id_idx").on(table.businessId),
    index("conversations_user_id_idx").on(table.userId),
    index("conversations_transaction_id_idx").on(table.transactionId),
    check(
      "conversations_status_valid",
      sql`${table.status} IN ('active', 'completed', 'abandoned')`,
    ),
  ],
);

export const conversationTransactions = sqliteTable(
  "conversation_transactions",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    transactionId: text("transaction_id")
      .notNull()
      .references(() => transactions.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("conversation_transactions_conversation_id_idx").on(
      table.conversationId,
    ),
    index("conversation_transactions_transaction_id_idx").on(
      table.transactionId,
    ),
    uniqueIndex("conversation_transactions_conversation_position_unique").on(
      table.conversationId,
      table.position,
    ),
    uniqueIndex(
      "conversation_transactions_conversation_transaction_unique",
    ).on(table.conversationId, table.transactionId),
    check(
      "conversation_transactions_position_non_negative",
      sql`${table.position} >= 0`,
    ),
  ],
);

export const conversationMessages = sqliteTable(
  "conversation_messages",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("conversation_messages_conversation_id_idx").on(table.conversationId),
    check(
      "conversation_messages_role_valid",
      sql`${table.role} IN ('user', 'assistant')`,
    ),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Business = typeof businesses.$inferSelect;
export type NewBusiness = typeof businesses.$inferInsert;
export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;
export type Supplier = typeof suppliers.$inferSelect;
export type NewSupplier = typeof suppliers.$inferInsert;
export type JournalEntry = typeof journalEntries.$inferSelect;
export type NewJournalEntry = typeof journalEntries.$inferInsert;
export type JournalEntryLine = typeof journalEntryLines.$inferSelect;
export type NewJournalEntryLine = typeof journalEntryLines.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type Conversation = typeof conversations.$inferSelect;
export type NewConversation = typeof conversations.$inferInsert;
export type ConversationTransaction = typeof conversationTransactions.$inferSelect;
export type NewConversationTransaction =
  typeof conversationTransactions.$inferInsert;
export type ConversationMessage = typeof conversationMessages.$inferSelect;
export type NewConversationMessage = typeof conversationMessages.$inferInsert;
