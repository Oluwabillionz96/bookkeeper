const inputClass =
  "mt-2 w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-[#10231D] outline-none transition placeholder:text-[#6F7D74] focus:ring-4";

export function fieldClass(hasError: boolean) {
  return `${inputClass} ${
    hasError
      ? "border-[#C25B4B] focus:border-[#B23A2E] focus:ring-[#B23A2E]/12"
      : "border-[#D5DCD1] focus:border-[#0E2B22] focus:ring-[#0E2B22]/10"
  }`;
}
