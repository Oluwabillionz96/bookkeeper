const fieldErrorLabels: Record<string, string> = {
  businessId: "Business",
  conversationId: "Conversation",
  scenario: "Transaction type",
  description: "Description",
  amount: "Amount",
  transactionDate: "Date",
  paymentMethod: "Payment method",
  customerId: "Customer",
  customerName: "Customer",
  supplierId: "Supplier",
  supplierName: "Supplier",
  name: "Name",
  content: "Message",
  draft: "Transaction draft",
  drafts: "Transactions",
  transaction: "Transaction",
};

export function formatValidationErrors(
  fieldErrors: Record<string, string[] | undefined>,
) {
  const messages = Object.entries(fieldErrors).flatMap(([field, errors]) => {
    const label = fieldErrorLabels[field];

    return (errors ?? []).map((message) =>
      label ? `${label}: ${message}` : message,
    );
  });
  const uniqueMessages = [...new Set(messages)];

  return uniqueMessages.length > 0 ? uniqueMessages.join(" ") : null;
}
