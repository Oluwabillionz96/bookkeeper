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
import { createSupplier } from "@/app/suppliers/actions";
import { recordTransaction } from "@/app/transactions/actions";
import type { CustomerOption } from "@/libs/customers";
import { formatNaira } from "@/libs/format";
import type { SupplierOption } from "@/libs/suppliers";
import {
  getTransactionScenarioConfig,
  requiresCustomerAttribution,
  requiresSupplierAttribution,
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
  supplierId?: string[];
  supplierName?: string[];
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
  initialSuppliers: SupplierOption[],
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
  const [suppliers, setSuppliers] =
    useState<SupplierOption[]>(initialSuppliers);
  const [supplierId, setSupplierId] = useState("");
  const [showNewSupplier, setShowNewSupplier] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState("");
  const [creatingSupplier, setCreatingSupplier] = useState(false);
  const [supplierActionError, setSupplierActionError] = useState<string | null>(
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
  const showSupplier =
    scenario !== "" && requiresSupplierAttribution(scenario, paymentMethod);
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
    setSupplierId("");
    setShowNewSupplier(false);
    setNewSupplierName("");
    setSupplierActionError(null);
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
    setSupplierId("");
    setShowNewSupplier(false);
    setNewSupplierName("");
    setSupplierActionError(null);
    setError(null);
    setFieldErrors((previous) => ({
      ...previous,
      scenario: undefined,
      paymentMethod: undefined,
      customerId: undefined,
      customerName: undefined,
      supplierId: undefined,
      supplierName: undefined,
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

    if (scenario === "purchase_return" && value !== null) {
      setSupplierId("");
      clearFieldError("supplierId");
    }
  }

  function changeCustomerId(value: string) {
    setCustomerId(value);
    setCustomerActionError(null);
    setError(null);
    clearFieldError("customerId");
  }

  function changeSupplierId(value: string) {
    setSupplierId(value);
    setSupplierActionError(null);
    setError(null);
    clearFieldError("supplierId");
  }

  function toggleNewSupplier() {
    setShowNewSupplier((current) => !current);
    setNewSupplierName("");
    setSupplierActionError(null);
    setFieldErrors((previous) => ({
      ...previous,
      supplierName: undefined,
    }));
  }

  function changeNewSupplierName(value: string) {
    setNewSupplierName(value);
    setSupplierActionError(null);
    clearFieldError("supplierName");
  }

  async function handleCreateSupplier() {
    const trimmedName = newSupplierName.trim();

    if (!trimmedName) {
      setFieldErrors((previous) => ({
        ...previous,
        supplierName: ["Supplier name is required"],
      }));
      return;
    }

    if (creatingSupplier) {
      return;
    }

    setCreatingSupplier(true);
    setSupplierActionError(null);

    try {
      const result = await createSupplier({
        businessId,
        name: trimmedName,
      });

      if (result.status === "success") {
        const supplier = result.supplier;
        setSuppliers((current) =>
          [...current, { id: supplier.id, name: supplier.name }].sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
        );
        setSupplierId(supplier.id);
        setNewSupplierName("");
        setShowNewSupplier(false);
        setFieldErrors((previous) => ({
          ...previous,
          supplierId: undefined,
          supplierName: undefined,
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
          supplierName: result.fieldErrors.name,
        }));
        return;
      }

      if (result.status === "conflict" || result.status === "forbidden") {
        setSupplierActionError(result.message);
        return;
      }

      setSupplierActionError(result.message);
    } catch {
      setSupplierActionError(
        "We couldn't create this supplier. Check your connection and try again.",
      );
    } finally {
      setCreatingSupplier(false);
    }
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
    let supplierIdValue: string | undefined;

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

    if (
      scenario &&
      requiresSupplierAttribution(scenario, paymentMethodValue ?? null)
    ) {
      if (supplierId) {
        supplierIdValue = supplierId;
      } else {
        errors.supplierId = ["Choose or add a supplier"];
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
        ...(supplierIdValue ? { supplierId: supplierIdValue } : {}),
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
          "supplierId",
          "supplierName",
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
    suppliers,
    supplierId,
    showSupplier,
    showNewSupplier,
    newSupplierName,
    creatingSupplier,
    supplierActionError,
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
    changeSupplierId,
    toggleNewSupplier,
    changeNewSupplierName,
    createNewSupplier: handleCreateSupplier,
    handleSubmit,
  };
}
