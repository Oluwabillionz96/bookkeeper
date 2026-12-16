# Accounting Reference

This document explains how Bookkeeper turns recorded transactions into double-entry journal records and derived books and reports. For a project overview, setup steps, and the main features, see [README.md](../README.md).

## Transactions, journal entries, and journal-entry lines

Each recorded transaction is stored with one journal entry and its journal-entry lines. In a normal transaction:

1. A row is inserted in `transactions`.
2. A matching row is inserted in `journal_entries`.
3. Two rows are inserted in `journal_entry_lines`: one debit line and one credit line for the same amount.
4. The service checks that total debits equal total credits.
5. All writes run in one database transaction, so the transaction and its journal entry are saved together or not saved at all.

A normal transaction therefore has exactly one journal entry with two lines: one debit and one credit.

### Opening balances are different

Opening balances use the same tables, but one opening balance form can create several transactions and journal entries. Each non-zero opening component gets its own transaction row with type `opening_balance`, its own journal entry, and its own two journal-entry lines (one debit and one credit).

- Opening cash: one transaction, journal entry, and two lines.
- Opening bank: one transaction, journal entry, and two lines.
- Each customer receivable: one transaction, journal entry, and two lines, linked to that customer.
- Each supplier payable: one transaction, journal entry, and two lines, linked to that supplier.

Opening balances can only be recorded while the business has no transactions. The opening balance form is available during business creation or later from the dashboard, but only before the first transaction exists. Future opening dates are rejected. Opening balance transactions are marked with source `manual`.

## Default chart of accounts

Each business gets the same 11 default accounts when it is created. The chart of accounts is fixed. There is no user interface for adding or changing accounts.

| Code | Account | Type | Normal balance |
| --- | --- | --- | --- |
| 1001 | Cash | Asset | Debit |
| 1002 | Bank | Asset | Debit |
| 1101 | Accounts Receivable | Asset | Debit |
| 2001 | Accounts Payable | Liability | Credit |
| 3001 | Owner's Capital | Equity | Credit |
| 3002 | Owner's Drawings | Equity | Debit |
| 4001 | Sales Revenue | Income | Credit |
| 4002 | Sales Returns | Income | Debit |
| 5001 | Purchases | Expense | Debit |
| 5002 | Purchase Returns | Expense | Credit |
| 5101 | Business Expenses | Expense | Debit |

## Transaction scenarios and posting rules

Bookkeeper supports 11 transaction scenarios. Each scenario maps to a transaction type and a posting template.

### Payment method rules

- **Required:** cash sale, cash purchase, business expense, customer debt repayment, supplier debt payment, owner investment, and owner withdrawal. The payment method must be `cash` or `bank`.
- **Forbidden:** credit sale and credit purchase. These transactions must not have a payment method.
- **Optional:** sales return and purchase return. If the payment method is `cash` or `bank`, the return is settled through Cash or Bank. If the payment method is omitted or `null`, the return is a credit adjustment against Accounts Receivable or Accounts Payable.

### Customer and supplier attribution

Customer attribution is required for:

- Credit sales.
- Customer debt repayments.
- Sales returns with no payment method. These are credit sales returns that reduce Accounts Receivable.

Cash and bank sales refunds do not require a customer.

Supplier attribution is required for:

- Credit purchases.
- Supplier debt payments.
- Purchase returns with no payment method. These are supplier credits that reduce Accounts Payable.

Cash and bank purchase refunds do not require a supplier.

Customer and supplier names are matched to records in the same business. A new customer or supplier is created when a needed name does not exist yet.

### Posting table

| Transaction scenario | Debit | Credit | Customer or supplier link |
| --- | --- | --- | --- |
| Cash sale | Cash or Bank | Sales Revenue | None |
| Credit sale | Accounts Receivable | Sales Revenue | Customer required |
| Cash purchase | Purchases | Cash or Bank | None |
| Credit purchase | Purchases | Accounts Payable | Supplier required |
| Business expense | Business Expenses | Cash or Bank | None |
| Customer debt repayment | Cash or Bank | Accounts Receivable | Customer required |
| Supplier debt payment | Accounts Payable | Cash or Bank | Supplier required |
| Owner investment | Cash or Bank | Owner's Capital | None |
| Owner withdrawal | Owner's Drawings | Cash or Bank | None |
| Sales return | Sales Returns | Cash or Bank for a cash or bank refund, or Accounts Receivable for a credit return | Customer required for a credit return only |
| Purchase return | Cash or Bank for a cash or bank refund, or Accounts Payable for a supplier credit | Purchase Returns | Supplier required for a supplier credit only |

Accepted transaction types include `sale`, `purchase`, `expense`, `customer_debt_repayment`, `supplier_debt_payment`, `owner_investment`, `owner_withdrawal`, `sales_return`, `purchase_return`, and `opening_balance`. Cash and credit sales both use transaction type `sale`. Cash and credit purchases both use transaction type `purchase`. The book and report code distinguishes cash from credit using the accounts used in the posting.

### Opening balance postings

Opening balances are stored as transaction and journal entry records with type `opening_balance`. Each non-zero component is posted separately:

- Opening cash: debit Cash, credit Owner's Capital.
- Opening bank: debit Bank, credit Owner's Capital.
- Opening customer receivable: debit Accounts Receivable, credit Owner's Capital. One entry per customer, linked to that customer.
- Opening supplier payable: debit Owner's Capital, credit Accounts Payable. One entry per supplier, linked to that supplier.

Owner's Capital for the opening setup is the balancing figure:

```text
opening owner's capital = opening cash + opening bank + customer receivables - supplier payables
```

## Customer and supplier balances

Transactions can be linked to a customer or supplier by ID. The Accounts Receivable and Accounts Payable lines for those transactions form the customer and supplier balances.

- Customer receivables come from credit sales, customer debt repayments, credit sales returns (sales returns with no payment method), and opening customer receivables. These records are linked to a customer.
- Supplier payables come from credit purchases, supplier debt payments, credit purchase returns (purchase returns with no payment method), and opening supplier payables. These records are linked to a supplier.

The Debtors Book groups Accounts Receivable lines by customer. The Creditors Book groups Accounts Payable lines by supplier. Both books reconcile their grouped balances against the related control account. Customer repayments and supplier payments are rejected if they exceed the outstanding balance for that customer or supplier.

## How the books are derived

General Ledger balances and entries are derived from journal lines. Subsidiary books such as Debtors and Creditors use transaction records and their customer or supplier relationships to identify individual balances, and they reconcile against their respective control accounts. Financial reports use the relevant accounting records and calculations. The books do not keep separate copies of balances.

- The **General Journal** groups journal entry lines by journal entry and checks that each entry balances.
- The **General Ledger** collects the journal lines for each account in date order and calculates a running balance using the account's normal balance side.
- The **Cash Book** reads lines posted to Cash (1001) and Bank (1002). Opening balance transactions are separated from normal movements, and a running balance is kept for each account.
- The **Sales Book** and **Purchases Book** read sale and purchase transactions and classify each as cash or credit based on whether Cash or Bank or Accounts Receivable or Accounts Payable was used. Returns are excluded.
- The **Sales Returns Book** and **Purchases Returns Book** read return transactions and classify each by whether the return was settled through Cash, Bank, or the customer or supplier account.
- The **Debtors Book** and **Creditors Book** read Accounts Receivable and Accounts Payable lines, group them by customer or supplier, and compare the subledger balances with the control account balance.
- The **Trial Balance** and **Income Statement** use the General Ledger account views. The Trial Balance applies an as-of date. The Income Statement applies a selected period.

## Income Statement calculation

The Income Statement uses the General Ledger account views for the selected period and reads the income and expense account codes 4001, 4002, 5001, 5002, and 5101.

```text
salesRevenue = credits - debits on Sales Revenue (4001)
salesReturns = debits - credits on Sales Returns (4002)
netRevenue = salesRevenue - salesReturns
totalRevenue = netRevenue + otherRevenueTotal

businessExpenses = debits - credits on Business Expenses (5101)
totalExpenses = businessExpenses + otherExpensesTotal

purchases = debits - credits on Purchases (5001)
purchaseReturns = credits - debits on Purchase Returns (5002)
netPurchases = purchases - purchaseReturns

preliminaryResult = totalRevenue - totalExpenses - netPurchases
```

Other revenue lines are income accounts other than 4001 and 4002 that have entries in the period. Other expense lines are expense accounts other than 5001, 5002, and 5101 that have entries in the period. With the fixed chart of accounts, those lines are normally empty.

Purchases are deducted in the preliminary result, but they are not included in `totalExpenses`. The report shows purchases and purchase returns separately under **Purchases (inventory cost not adjusted)** because Bookkeeper does not track inventory quantities, closing stock, or Cost of Goods Sold. The report therefore does not include inventory or Cost of Goods Sold adjustments. It is not a complete Income Statement, and the **Preliminary financial result** is not final net profit or loss. The report is unaudited.

## Transaction dates

Transaction dates are calendar dates for the `Africa/Lagos` business timezone. They are stored in `transactions.transaction_date` as Unix seconds at `00:00 UTC` for that calendar date. Application code parses, validates, filters, and formats them in UTC so runtime server or browser timezones cannot shift a date or change period balances.

Migration `0015_normalize_transaction_dates` converts legacy timestamps using their `Africa/Lagos` calendar date. It skips rows that are already stored at UTC midnight, so it is safe to run more than once.
