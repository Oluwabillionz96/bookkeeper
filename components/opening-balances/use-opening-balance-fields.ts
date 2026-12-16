"use client";

import { startTransition, useEffect, useRef, useState } from "react";

import { getTodayBusinessDateInput } from "@/libs/business-date";
import {
  getOpeningBalanceSummary,
  hasOpeningBalanceInput,
  type OpeningBalanceDraft,
  type OpeningBalanceFieldErrors,
  type OpeningBalanceRowDraft,
} from "@/libs/opening-balance-form";

type ClearFieldError = (field: keyof OpeningBalanceFieldErrors) => void;

export type OpeningBalanceFieldsController = ReturnType<
  typeof useOpeningBalanceFields
>;

function normalizeAmountInput(value: string) {
  return value.replace(/[₦\s]/g, "");
}

export function useOpeningBalanceFields(
  initialOpeningDate: string | undefined,
  clearFieldError: ClearFieldError,
) {
  const nextRowId = useRef(0);
  const [openingDate, setOpeningDate] = useState(initialOpeningDate ?? "");
  const [cash, setCash] = useState("");
  const [bank, setBank] = useState("");
  const [customers, setCustomers] = useState<OpeningBalanceRowDraft[]>([]);
  const [suppliers, setSuppliers] = useState<OpeningBalanceRowDraft[]>([]);

  useEffect(() => {
    if (initialOpeningDate !== undefined) {
      return;
    }

    startTransition(() => {
      setOpeningDate((current) =>
        current === "" ? getTodayBusinessDateInput() : current,
      );
    });
  }, [initialOpeningDate]);

  function createRowId(prefix: "customer" | "supplier") {
    nextRowId.current += 1;
    return `${prefix}-${nextRowId.current}`;
  }

  function reset() {
    nextRowId.current = 0;
    setOpeningDate(initialOpeningDate ?? getTodayBusinessDateInput());
    setCash("");
    setBank("");
    setCustomers([]);
    setSuppliers([]);
  }

  function changeOpeningDate(value: string) {
    setOpeningDate(value);
    clearFieldError("openingDate");
  }

  function changeMoneyField(field: "cash" | "bank", value: string) {
    const normalized = normalizeAmountInput(value);

    if (field === "cash") {
      setCash(normalized);
    } else {
      setBank(normalized);
    }

    clearFieldError(field);
  }

  function addCustomer() {
    setCustomers((previous) => [
      ...previous,
      { id: createRowId("customer"), name: "", amount: "" },
    ]);
    clearFieldError("customers");
  }

  function updateCustomer(
    id: string,
    field: "name" | "amount",
    value: string,
  ) {
    if (field === "amount") {
      value = normalizeAmountInput(value);
    }

    setCustomers((previous) =>
      previous.map((row) =>
        row.id === id ? { ...row, [field]: value } : row,
      ),
    );
    clearFieldError("customers");
  }

  function removeCustomer(id: string) {
    setCustomers((previous) => previous.filter((row) => row.id !== id));
    clearFieldError("customers");
  }

  function addSupplier() {
    setSuppliers((previous) => [
      ...previous,
      { id: createRowId("supplier"), name: "", amount: "" },
    ]);
    clearFieldError("suppliers");
  }

  function updateSupplier(
    id: string,
    field: "name" | "amount",
    value: string,
  ) {
    if (field === "amount") {
      value = normalizeAmountInput(value);
    }

    setSuppliers((previous) =>
      previous.map((row) =>
        row.id === id ? { ...row, [field]: value } : row,
      ),
    );
    clearFieldError("suppliers");
  }

  function removeSupplier(id: string) {
    setSuppliers((previous) => previous.filter((row) => row.id !== id));
    clearFieldError("suppliers");
  }

  const draft: OpeningBalanceDraft = {
    openingDate,
    cash,
    bank,
    customers,
    suppliers,
  };

  return {
    openingDate,
    cash,
    bank,
    customers,
    suppliers,
    summary: getOpeningBalanceSummary(draft),
    hasAnyInput: hasOpeningBalanceInput(draft),
    draft,
    reset,
    changeOpeningDate,
    changeCash: (value: string) => changeMoneyField("cash", value),
    changeBank: (value: string) => changeMoneyField("bank", value),
    addCustomer,
    updateCustomer,
    removeCustomer,
    addSupplier,
    updateSupplier,
    removeSupplier,
  };
}
