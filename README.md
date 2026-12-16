# Bookkeeper

Bookkeeper is a full-stack web application for small business bookkeeping. It is designed around Nigerian Naira (₦) records and gives a business owner one place to record transactions, keep double-entry books, and review financial reports.

Small business owners often keep records in notebooks or separate spreadsheets. This makes it easy to lose track of who owes money, what the business owes, or how much cash and bank balance it holds. Bookkeeper helps a business keep organised financial records by turning each recorded transaction into balanced journal entries, keeping its books and reports consistent with those records.

Organised records can support future loan applications and financial assessment. Bookkeeper does not guarantee loan approval, and its reports are not audited financial statements. Lenders set their own requirements and make their own decisions.

## Key Features

| Feature | What it does |
| --- | --- |
| Accounts and access | Users register and sign in with email and password. Passwords are hashed with Argon2id, sessions use an HTTP-only cookie, and each user can access only their own businesses. |
| Business management | One account can manage multiple businesses. Each business has its own chart of accounts, customers, suppliers, transactions, and reports. The dashboard shows cash and bank balances, total sales, total expenses, recent transactions, and links to the books. |
| Opening balance setup | Records what a business already had before its first transaction: an opening date, cash, bank, customer receivables, and supplier payables. Opening balances can be entered during business creation or later from the dashboard, but only while the business has no transactions. Future opening dates are rejected. Each non-zero component creates its own opening balance transaction and journal entry. |
| AI-assisted transaction recording | A chat assistant lets the owner describe one or more transactions in plain language. The assistant asks for missing details and prepares drafts for at most five transactions in a conversation. Drafts are saved only after the user reviews and confirms. All drafted transactions are saved together in one database transaction; if any one fails validation, none are saved. The conversation is then marked completed, and the user starts a new conversation to record more. New customer or supplier names are created when needed, and saved transactions are marked with source `ai`. Requires a Groq API key. |
| Manual transaction recording | A form records one of 11 supported transaction types: cash sale, credit sale, cash purchase, credit purchase, business expense, customer debt repayment, supplier debt payment, owner investment, owner withdrawal, sales return, or purchase return. It accepts Naira amounts, dates, payment methods where required, and customer or supplier details where needed. |
| Double-entry bookkeeping | Every recorded transaction creates a balanced journal entry. A normal transaction has one debit line and one credit line for the same amount. Opening balances create one transaction, journal entry, and debit/credit line pair for each non-zero component. |
| Cash Book | Shows money received, money paid, and running balances for the Cash and Bank accounts. Opening balances are shown separately from movements. Filters cover date range, account (cash or bank), and money direction (received or paid). |
| Sales Book | Lists every sale, split into cash sales and credit sales. Sales returns are excluded. Supports date and sale-type filters with totals. |
| Purchases Book | Lists every purchase, split into cash purchases and credit purchases. Purchase returns are excluded. Supports date and purchase-type filters with totals. |
| Sales Returns Book | Lists sales returns, split into cash refunds, bank refunds, and credit adjustments. Supports date and return-type filters with totals. |
| Purchases Returns Book | Lists purchase returns, split into cash refunds, bank refunds, and supplier credits. Supports date and return-type filters with totals. |
| General Journal | Shows every journal entry as grouped debit and credit lines by transaction, with date and transaction-type filters and debit/credit totals. |
| General Ledger | Shows each account with its entries in date order and a running balance. Filters cover date range, account, and account type. |
| Debtors Book | Shows customer receivables from the Accounts Receivable account, grouped by customer. Includes credit sales, customer repayments, credit sales returns, and opening receivables with running balances. Includes statuses (outstanding, settled, or credit), date/customer/status filters, and reconciliation against the Accounts Receivable control account. |
| Creditors Book | Shows supplier payables from the Accounts Payable account, grouped by supplier. Includes credit purchases, supplier payments, credit purchase returns, and opening payables with running balances. Includes statuses (outstanding, settled, or debit), date/supplier/status filters, and reconciliation against the Accounts Payable control account. |
| Trial Balance | Shows each account's closing balance as of a selected date in debit and credit columns, with total debits, total credits, and a balanced/not balanced status. Zero-balance accounts are hidden by default and can be shown. |
| Income Statement | Shows revenue, business expenses, and a separate purchases section for a selected period. It reports a preliminary financial result and clearly states that inventory and Cost of Goods Sold are not adjusted. It is not a complete or audited Income Statement. |
| PDF financial report exports | Downloads actual PDF files for the Trial Balance, Income Statement, Cash Book, Debtors Summary, and Creditors Summary. Exports preserve the selected period or date and filters. Each PDF includes the business name, report title, period or as-of date, generation date and time, Naira currency label, headings, page numbers, and repeated table headers. Exports are generated on the server and check the signed-in user's ownership of the business. |

## Accounting Approach

Bookkeeper keeps a transaction record and a double-entry journal for each business. General Ledger balances and entries are derived from journal lines. Subsidiary books such as Debtors and Creditors use transaction records and their customer or supplier relationships to identify individual balances, and they reconcile against their respective control accounts. Financial reports use the relevant accounting records and calculations. Together these stay consistent with the recorded transactions.

### Transactions, journal entries, and lines

A normal transaction saves one row in `transactions`, one row in `journal_entries`, and two rows in `journal_entry_lines`: one debit line and one credit line for the same amount. The service checks that total debits equal total credits, then commits all records in one database transaction.

Opening balances are different. One opening balance form can create several transactions and journal entries. Each non-zero component (cash, bank, each customer receivable, and each supplier payable) gets its own transaction row with type `opening_balance`, its own journal entry, and its own debit and credit lines. Opening balances can only be recorded before any transaction exists.

### Customer and supplier balances

Customer receivables come from credit sales, customer debt repayments, credit sales returns (sales returns with no payment method), and opening customer receivables. These records are linked to a customer.

Supplier payables come from credit purchases, supplier debt payments, credit purchase returns (purchase returns with no payment method), and opening supplier payables. These records are linked to a supplier.

Cash and bank sales refunds do not require a customer. Cash and bank purchase refunds do not require a supplier. Customer repayments and supplier payments are rejected if they exceed the outstanding balance. The Debtors Book and Creditors Book group these records by customer or supplier and reconcile them against the Accounts Receivable and Accounts Payable control accounts.

### Income Statement

The Income Statement uses the General Ledger account views for the selected period. With the fixed chart of accounts, its calculation is:

```text
Total Revenue = Sales Revenue - Sales Returns
Total Expenses = Business Expenses
Net Purchases = Purchases - Purchase Returns
Preliminary Result = Total Revenue - Total Expenses - Net Purchases
```

The implementation also aggregates any other income or expense accounts if they are present, but the fixed chart of accounts contains none, so those lines are normally empty. Purchases are deducted in the preliminary result, but they are not included in `Total Expenses`. They are shown separately under **Purchases (inventory cost not adjusted)**. Bookkeeper does not track inventory quantities, closing stock, or Cost of Goods Sold, so inventory and Cost of Goods Sold adjustments are not included.

The report is therefore not a complete Income Statement. It is unaudited and reports a **Preliminary financial result**, not final net profit or loss.

For the default chart of accounts, posting rules for each transaction type, opening balance entries, book derivation rules, and date handling, see [docs/accounting.md](docs/accounting.md).

## Technology Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16.5.0 (App Router, Server Components, Server Actions, Route Handlers) |
| UI | React 19.3.1 and React DOM 19.3.1 |
| Language | TypeScript 5 (strict mode enabled) |
| Styling | Tailwind CSS 4.3.5 through `@tailwindcss/turbopack`, with CSS variables for light and dark themes |
| Fonts and icons | `next/font/google` (Geist, Geist Mono, Newsreader) and `lucide-react` |
| Database | libSQL / SQLite-compatible database through `@libsql/client` 0.18.0, configured for Turso (`dialect: "turso"` in `drizzle.config.ts`) |
| ORM and migrations | Drizzle ORM 0.45.4 and Drizzle Kit 0.31.11 |
| Authentication | Custom email/password authentication with `argon2` 0.45.2 (Argon2id), database-backed sessions, and an HTTP-only session cookie; `proxy.ts` guards protected pages |
| Validation | Zod 4.6.7 |
| AI integration | Groq OpenAI-compatible chat completions API through `fetch`, with structured JSON schema responses; defaults to the `openai/gpt-oss-20b` model |
| AI coding assistants | Opencode and Freebuff, used as coding assistants during development |
| PDF generation | `pdf-lib` 1.17.1 and `@pdf-lib/fontkit` 1.1.1, using bundled Noto Sans Regular and Bold fonts so the ₦ symbol renders correctly |
| UI utilities | `@tanstack/react-virtual` for virtualised conversation messages |
| Testing | Node.js built-in test runner (`node:test` and `node:assert/strict`) executed with `tsx` 4.23.16 |
| Linting | ESLint 10 with `eslint-config-next` 16.5.0 |

## Getting Started

### Prerequisites

| Tool | Version used or declared | Notes |
| --- | --- | --- |
| Node.js | Verified with v24.15.0 | The root `package.json` has no `engines` field. Next.js 16.5.0 requires Node.js 20.9.0 or later. ESLint 10 requires Node.js 20.19 or later on the 20.x line, 22.13 or later on the 22.x line, or 24 or later. Use Node.js 24.x or another version that satisfies both. |
| pnpm | 12.25.1 | Pinned in `package.json` with `"packageManager": "pnpm@12.25.1"`. Verified with 12.25.1. |
| Git | Verified with 2.56.0 | No minimum version is declared in the repository. |

### Local setup

1. Clone the repository and enter the project directory:

   ```bash
   git clone https://github.com/Oluwabillionz96/bookkeeper.git
   cd bookkeeper
   ```

2. Install dependencies:

   ```bash
   pnpm install
   ```

3. Create `.env.local` from the tracked `.env.example` and replace the placeholders with your own values:

   ```bash
   cp .env.example .env.local
   ```

   See [Environment Variables](#environment-variables) for each variable and how to get development credentials.

4. Apply the database migrations:

   ```bash
   pnpm db:migrate
   ```

   For a local file database, this command creates the database file and applies all migrations. For a remote Turso development database, create that database first and then run the command.

5. Start the development server:

   ```bash
   pnpm dev
   ```

6. Open [http://localhost:3000](http://localhost:3000), register an account, and create a business. Opening balances are optional. The default chart of accounts is created automatically for each new business.

There is no seed script in the project. New businesses start with no transactions and with the 11 default accounts listed in [docs/accounting.md](docs/accounting.md#default-chart-of-accounts).

## Environment Variables

The repository includes a tracked `.env.example` template with placeholders. Create `.env.local` in the project root for your own values. `.env.local` and other `.env*` files are ignored by Git. Do not commit them or share their values.

| Variable | Required | Purpose |
| --- | --- | --- |
| `BOOKKEEPER_DB_URL` | Yes | Connection URL for the libSQL database. Use a local file URL such as `file:./local-dev.db`, or a Turso development database URL such as `libsql://<your-development-database>.turso.io`. |
| `BOOKKEEPER_DB_AUTHTOKEN` | Yes | Auth token for a remote Turso database. Drizzle Kit's `turso` dialect requires a non-empty token even for a local file URL, so use a non-secret placeholder such as `local-dev-placeholder` for a local file. |
| `BOOKKEEPER_GROQ_API_KEY` | Yes for AI-assisted recording | Bearer token sent to Groq to interpret chat messages and prepare transaction drafts. Manual recording, books, reports, and PDF exports work without it. |
| `GROQ_BASE_URL` | Yes for AI-assisted recording | Groq API base URL, without `/chat/completions`. On Netlify, make it available to the Functions scope. |
| `BOOKKEEPER_GROQ_MODEL` | No | Overrides the Groq model name. Defaults to `openai/gpt-oss-20b`. |

### Development credentials

- **Local file database:** No external account is needed. Use `file:./local-dev.db` with a placeholder token. `pnpm db:migrate` creates the file in the project root. The file and its WAL, SHM, and journal files are ignored by Git.
- **Turso development database:** Create a database that belongs only to your development work in the Turso dashboard, copy its `libsql://` URL, and create an auth token for it. Use those values in `.env.local`. Contributors must use their own development database and must never point local development at production data.
- **Groq configuration:** Create an API key in the Groq console and set `BOOKKEEPER_GROQ_API_KEY`. Set `GROQ_BASE_URL` to the base URL from Groq's API documentation. Set `BOOKKEEPER_GROQ_MODEL` only if you need a different model.

## Project Structure

```text
app/                 Next.js App Router pages, layouts, API routes, and server actions
  api/auth/          Register, login, and logout route handlers
  businesses/        Business onboarding, dashboard, opening balances, and report pages
                     Report PDF route handlers live under each report's pdf/route.ts
  conversations/     Server actions for AI recording conversations
  customers/         Customer creation server action
  suppliers/         Supplier creation server action
  transactions/      Manual transaction recording server action
components/          Client and server UI components grouped by feature
  auth/              Auth form controls
  books/             Shared book navigation, filters, tables, empty states, PDF link
  cash-book/         Cash Book views and tables
  conversations/     AI chat, draft review, and confirmation UI
  creditors/         Creditors Book views and tables
  debtors/           Debtors Book views and tables
  general-journal/   General Journal views and tables
  general-ledger/    General Ledger views and tables
  income-statement/  Income Statement views and tables
  onboarding/        Business creation form
  opening-balances/  Opening balance form controls
  purchases-book/    Purchases Book views and tables
  purchases-returns-book/ Purchases Returns Book views and tables
  sales-book/        Sales Book views and tables
  sales-returns-book/ Sales Returns Book views and tables
  trial-balance/     Trial Balance views and tables
  transactions/      Transaction forms, history, and detail drawer
db/                  Drizzle schema (schema.ts) and libSQL client setup (index.ts)
docs/                Detailed accounting reference (docs/accounting.md)
drizzle/             SQL migration files and Drizzle metadata
libs/                Domain logic, validation, and report calculations
  pdf/               PDF document model, renderer, and HTTP response helpers
services/            Server-side data access, ownership checks, transactions, reports, PDF exports
tests/               Node test files and PDF text-extraction helper
assets/fonts/        Noto Sans Regular and Bold fonts embedded in PDFs
proxy.ts             Next.js request proxy for protected page routes
public/              Static assets
.env.example         Tracked example environment file with placeholders
```

## Testing and Quality Checks

| Command | What it does |
| --- | --- |
| `pnpm test` | Runs all test files listed in the `test` script in `package.json` using `tsx --test`. The tests cover date handling, date migration, opening balances (logic, form parsing, and derived books), transaction source tracking, Trial Balance, Income Statement, and PDF exports. Database-backed tests use an in-memory libSQL database (`file::memory:`) and apply the project migrations. |
| `pnpm exec tsc --noEmit` | Runs the TypeScript compiler in check-only mode with strict settings. |
| `pnpm lint` | Runs ESLint with the Next.js core-web-vitals and TypeScript configurations. |
| `pnpm build` | Creates a production Next.js build, including the dynamic PDF report routes. |

The `test` script explicitly lists its test files. If you add a new test file, add it to the script in `package.json`.

Other available scripts:

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Start the Next.js development server. |
| `pnpm start` | Start a production server after `pnpm build`. |
| `pnpm db:generate` | Generate a new SQL migration from changes in `db/schema.ts`. |
| `pnpm db:migrate` | Apply pending SQL migrations to the configured database. |

## Financial Reporting Limitations

- AI-assisted recording is optional. Manual transaction recording is always available.
- The application uses a fixed chart of accounts. Users cannot create custom accounts.
- A Balance Sheet is not currently available.
- A Cash Flow Statement is not currently available.
- The Income Statement reports a **Preliminary financial result**, calculated as total revenue minus total expenses and net purchases. It is not labelled as net profit or net loss.
- Purchases and purchase returns are shown separately under **Purchases (inventory cost not adjusted)** and are not counted as ordinary operating expenses.
- Bookkeeper does not track inventory quantities, closing stock, or Cost of Goods Sold. Inventory and Cost of Goods Sold adjustments are not included in the Income Statement, so the preliminary result is not a final profit or loss figure. The report is not a complete or audited Income Statement.
- Reports and PDF exports are not audited financial statements. The PDF exports include a statement that the report is not audited.
- The generated records may help a business prepare for a loan application or financial assessment, but Bookkeeper does not promise loan approval. Actual lender requirements and acceptance vary.
- PDF export is implemented for the Trial Balance, Income Statement, Cash Book, Debtors Summary, and Creditors Summary only. The other books are available in the web interface but do not have PDF download links.
- The Cash Book PDF reports opening and closing balances from the full cash book, while its rows and money received/paid totals follow the selected filters.
- Opening balances can only be recorded before a business has any transactions.
- The chart of accounts is fixed to the 11 default accounts. There is no account management interface.
- Recorded transactions cannot be edited, deleted, or reversed in the application.

## Future Improvements (Planned)

The following items are planned only; none of them are implemented yet.

- Inventory tracking, closing stock valuation, and Cost of Goods Sold adjustments to produce a final Income Statement result.
- Editing, reversing, or deleting recorded transactions with a clear audit trail.
- PDF exports for the Sales Book, Purchases Book, Sales Returns Book, Purchases Returns Book, General Journal, and General Ledger.
- A configurable chart of accounts with account management screens.
- A workflow for correcting opening balances after transactions exist.
- Password reset and account recovery.
- Expanded automated test coverage for UI routes and end-to-end flows.

## Contributing

### Contribution workflow

1. Fork the repository on GitHub.
2. Create a feature branch from `main`, for example `git checkout -b feature/short-description`.
3. Follow [Getting Started](#getting-started) to set up the project and configure your own `.env.local`.
4. Make focused changes that relate to one feature or fix.
5. Run the checks that apply to your change: `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm lint`, and `pnpm build`.
6. Commit your changes with a descriptive message that explains what changed and why.
7. Open a pull request describing the changes and the checks you ran. Mention any setup or database migration needed.

### Database changes

To create a new migration after changing `db/schema.ts`, run:

```bash
pnpm db:generate
```

Review the generated SQL in `drizzle/` before committing it with the schema change. Apply migrations locally with `pnpm db:migrate`. There is no seed script. When you create a business in the running application, the app automatically inserts the 11 default accounts for that business.

### Security guidelines

- Never commit `.env.local`, API keys, database URLs with credentials, tokens, or private keys. `.env.local` and other `.env*` files are ignored, but check your staged files before committing.
- Never use production database credentials or production data for local development, testing, or pull requests. Use a local file database or your own Turso development database.
- Do not commit generated files such as `.next/`, `node_modules/`, `coverage/`, `*.tsbuildinfo`, or local database files. The `.gitignore` rules cover `*.db`, `*.db-wal`, `*.db-shm`, and `*.db-journal`.
- Report security vulnerabilities privately to the project maintainers rather than publishing exploit details in a public issue. The repository does not currently include a `SECURITY.md` file or a listed security contact.

## Team Members
This project was built solo by [Goodluck Reuben](https://github.com/oluwabillionz96)
