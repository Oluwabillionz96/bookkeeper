"use client";

import { useRouter } from "next/navigation";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { createCustomer } from "@/app/customers/actions";
import { recordTransaction } from "@/app/transactions/actions";
import type { CustomerOption } from "@/libs/customers";
import { formatNaira } from "@/libs/format";
import {
  getTransactionScenarioConfig,
  requiresCustomerAttribution,
} from "@/libs/transaction-scenarios";
import { formatValidationErrors } from "@/libs/validation-errors";
import type { TransactionScenario } from "@/services/transaction";

type PaymentMethod = "cash" | "bank";

export type TransactionFieldErrors = {
  scenario?: string[];
  description?: string[];
  amount?: string[];
  transactionDate?: string[];
  paymentMethod?: string[];
  customerId?: string[];
  customerName?: string[];
};

const nairaInputFormatter = new Intl.NumberFormat("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const REDIRECT_DELAY_MS = 900;

function getTodayInputValue() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${today.getFullYear()}-${month}-${day}`;
}

function parseAmountToKobo(value: string): number | null {
  const normalized = value.replace(/,/g, "").trim();

  if (!normalized) {
    return null;
  }

  const amount = Number(normalized);

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  const kobo = Math.round(amount * 100);

  if (!Number.isSafeInteger(kobo) || kobo <= 0) {
    return null;
  }

  return kobo;
}

function formatAmountForInput(kobo: number) {
  return nairaInputFormatter.format(kobo / 100);
}

function parseTransactionDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export function useTransactionForm(
  businessId: string,
  initialCustomers: CustomerOption[],
) {
  const router = useRouter();
  const submittingRef = useRef(false);
  const redirectOnSuccessRef = useRef(false);
  const [scenario, setScenario] = useState<TransactionScenario | "">("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [transactionDate, setTransactionDate] = useState(getTodayInputValue);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [customers, setCustomers] =
    useState<CustomerOption[]>(initialCustomers);
  const [customerId, setCustomerId] = useState("");
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [creatingCustomer, setCreatingCustomer] = useState(false);
  const [customerActionError, setCustomerActionError] = useState<string | null>(
    null,
  );
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<TransactionFieldErrors>({});

  const selectedScenarioConfig = scenario
    ? getTransactionScenarioConfig(scenario)
    : null;
  const paymentMethodRule = selectedScenarioConfig?.paymentMethodRule ?? "forbidden";
  const showPaymentMethod = paymentMethodRule !== "forbidden";
  const requiresPaymentMethod = paymentMethodRule === "required";
  const showCustomer =
    scenario !== "" && requiresCustomerAttribution(scenario, paymentMethod);
  const amountKobo = parseAmountToKobo(amount);

  const resetForm = useCallback(() => {
    submittingRef.current = false;
    redirectOnSuccessRef.current = false;
    setScenario("");
    setDescription("");
    setAmount("");
    setTransactionDate(getTodayInputValue());
    setPaymentMethod(null);
    setCustomerId("");
    setShowNewCustomer(false);
    setNewCustomerName("");
    setCustomerActionError(null);
    setPending(false);
    setSuccess(false);
    setError(null);
    setFieldErrors({});
  }, []);

  useEffect(() => {
    if (!success || !redirectOnSuccessRef.current) {
      return;
    }

    const timeout = setTimeout(() => {
      resetForm();
      router.replace(`/businesses/${businessId}`);
    }, REDIRECT_DELAY_MS);

    return () => {
      clearTimeout(timeout);
      redirectOnSuccessRef.current = false;
    };
  }, [businessId, resetForm, router, success]);

  function clearFieldError(field: keyof TransactionFieldErrors) {
    setFieldErrors((previous) =>
      previous[field] ? { ...previous, [field]: undefined } : previous,
    );
  }

  function changeScenario(value: string) {
    setScenario(value as TransactionScenario | "");
    setPaymentMethod(null);
    setCustomerId("");
    setShowNewCustomer(false);
    setNewCustomerName("");
    setCustomerActionError(null);
    setError(null);
    setFieldErrors((previous) => ({
      ...previous,
      scenario: undefined,
      paymentMethod: undefined,
      customerId: undefined,
      customerName: undefined,
    }));
  }

  function changeDescription(value: string) {
    setDescription(value);
    setError(null);
    clearFieldError("description");
  }

  function changeAmount(value: string) {
    const normalized = value.replace(/[₦,\s]/g, "");

    if (!/^\d*(\.\d{0,2})?$/.test(normalized)) {
      return;
    }

    setAmount(normalized);
    setError(null);
    clearFieldError("amount");
  }

  function formatAmount() {
    if (amountKobo === null) {
      return;
    }

    setAmount(formatAmountForInput(amountKobo));
  }

  function changeTransactionDate(value: string) {
    setTransactionDate(value);
    setError(null);
    clearFieldError("transactionDate");
  }

  function changePaymentMethod(value: PaymentMethod | null) {
    setPaymentMethod(value);
    setError(null);
    clearFieldError("paymentMethod");

    if (scenario === "sales_return" && value !== null) {
      setCustomerId("");
      clearFieldError("customerId");
    }
  }

  function changeCustomerId(value: string) {
    setCustomerId(value);
    setCustomerActionError(null);
    setError(null);
    clearFieldError("customerId");
  }

  function toggleNewCustomer() {
    setShowNewCustomer((current) => !current);
    setNewCustomerName("");
    setCustomerActionError(null);
    setFieldErrors((previous) => ({
      ...previous,
      customerName: undefined,
    }));
  }

  function changeNewCustomerName(value: string) {
    setNewCustomerName(value);
    setCustomerActionError(null);
    clearFieldError("customerName");
  }

  async function handleCreateCustomer() {
    const trimmedName = newCustomerName.trim();

    if (!trimmedName) {
      setFieldErrors((previous) => ({
        ...previous,
        customerName: ["Customer name is required"],
      }));
      return;
    }

    if (creatingCustomer) {
      return;
    }

    setCreatingCustomer(true);
    setCustomerActionError(null);

    try {
      const result = await createCustomer({
        businessId,
        name: trimmedName,
      });

      if (result.status === "success") {
        const customer = result.customer;
        setCustomers((current) =>
          [...current, { id: customer.id, name: customer.name }].sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
        );
        setCustomerId(customer.id);
        setNewCustomerName("");
        setShowNewCustomer(false);
        setFieldErrors((previous) => ({
          ...previous,
          customerId: undefined,
          customerName: undefined,
        }));
        return;
      }

      if (result.status === "unauthenticated") {
        router.push("/api/auth/logout");
        return;
      }

      if (result.status === "invalid") {
        setFieldErrors((previous) => ({
          ...previous,
          customerName: result.fieldErrors.name,
        }));
        return;
      }

      if (result.status === "conflict" || result.status === "forbidden") {
        setCustomerActionError(result.message);
        return;
      }

      setCustomerActionError(result.message);
    } catch {
      setCustomerActionError(
        "We couldn't create this customer. Check your connection and try again.",
      );
    } finally {
      setCreatingCustomer(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    setError(null);
    setSuccess(false);
    redirectOnSuccessRef.current = false;

    const errors: TransactionFieldErrors = {};
    const trimmedDescription = description.trim();
    const amountKoboValue = parseAmountToKobo(amount);
    const transactionDateValue = parseTransactionDate(transactionDate);
    const scenarioConfig = scenario
      ? getTransactionScenarioConfig(scenario)
      : null;
    let paymentMethodValue: PaymentMethod | undefined;
    let customerIdValue: string | undefined;

    if (!scenario) {
      errors.scenario = ["Choose a transaction type"];
    }

    if (!trimmedDescription) {
      errors.description = ["Description is required"];
    }

    if (amountKoboValue === null) {
      errors.amount = ["Enter an amount greater than ₦0.00"];
    }

    if (!transactionDateValue) {
      errors.transactionDate = ["Choose a valid transaction date"];
    }

    if (scenarioConfig?.paymentMethodRule === "required") {
      if (paymentMethod) {
        paymentMethodValue = paymentMethod;
      } else {
        errors.paymentMethod = ["Choose cash or bank"];
      }
    } else if (
      scenarioConfig?.paymentMethodRule === "optional" &&
      paymentMethod
    ) {
      paymentMethodValue = paymentMethod;
    }

    if (
      scenario &&
      requiresCustomerAttribution(scenario, paymentMethodValue ?? null)
    ) {
      if (customerId) {
        customerIdValue = customerId;
      } else {
        errors.customerId = ["Choose or add a customer"];
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    if (
      !scenario ||
      !scenarioConfig ||
      amountKoboValue === null ||
      !transactionDateValue
    ) {
      return;
    }

    submittingRef.current = true;
    setPending(true);
    setFieldErrors({});

    let didSucceed = false;

    try {
      const result = await recordTransaction({
        businessId,
        description: trimmedDescription,
        amount: amountKoboValue,
        scenario,
        transactionDate: transactionDateValue,
        ...(paymentMethodValue ? { paymentMethod: paymentMethodValue } : {}),
        ...(customerIdValue ? { customerId: customerIdValue } : {}),
      });

      if (result.status === "success") {
        didSucceed = true;
        redirectOnSuccessRef.current = true;
        setSuccess(true);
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
        const hasVisibleFieldError = [
          "scenario",
          "description",
          "amount",
          "transactionDate",
          "paymentMethod",
          "customerId",
          "customerName",
        ].some((field) => result.fieldErrors[field]?.length);

        setFieldErrors(result.fieldErrors);

        if (!hasVisibleFieldError) {
          setError(
            formatValidationErrors(result.fieldErrors) ??
              "The transaction couldn't be saved because some details are invalid. Review the form and try again.",
          );
        }

        return;
      }

      setError("We couldn't save this transaction. Please try again.");
    } catch {
      setError(
        "We couldn't reach the server. Check your connection and try again.",
      );
    } finally {
      if (!didSucceed) {
        submittingRef.current = false;
        setPending(false);
      }
    }
  }

  return {
    scenario,
    description,
    amount,
    transactionDate,
    paymentMethod,
    customers,
    customerId,
    showCustomer,
    showNewCustomer,
    newCustomerName,
    creatingCustomer,
    customerActionError,
    pending,
    success,
    error,
    fieldErrors,
    scenarioHint: selectedScenarioConfig?.hint ?? null,
    paymentMethodRule,
    showPaymentMethod,
    requiresPaymentMethod,
    amountPreview: amountKobo === null ? null : formatNaira(amountKobo),
    changeScenario,
    changeDescription,
    changeAmount,
    formatAmount,
    changeTransactionDate,
    changePaymentMethod,
    changeCustomerId,
    toggleNewCustomer,
    changeNewCustomerName,
    createNewCustomer: handleCreateCustomer,
    handleSubmit,
  };
}
