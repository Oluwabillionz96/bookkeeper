import type { Metadata } from "next";

import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = {
  title: "Create your account | Bookkeeper",
  description:
    "Set up your Bookkeeper workspace and keep income, expenses, and the numbers that matter in one place.",
};

export default function RegistrationPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative flex min-h-[52vh] flex-col overflow-hidden bg-[#0E2B22] px-6 py-9 sm:px-10 lg:min-h-screen lg:px-14 lg:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 [background-image:repeating-linear-gradient(to_bottom,transparent_0,transparent_43px,rgba(198,161,91,0.10)_43px,rgba(198,161,91,0.10)_44px)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-8 w-px bg-[#C6A15B]/25 sm:left-12 lg:left-16"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/3 h-72 w-72 rounded-full bg-[#2C6B51] opacity-30 blur-[100px]"
        />

        <header className="relative flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-[7px] bg-[#C6A15B] font-display text-[17px] font-semibold leading-none text-[#0E2B22]">
            B
          </span>
          <span className="font-display text-[19px] tracking-[-0.01em] text-[#E8F1E9]">
            Bookkeeper
          </span>
        </header>

        <div className="relative flex flex-1 flex-col justify-center py-14 lg:py-20">
          <h1 className="font-display text-[clamp(2.7rem,5vw,4.6rem)] leading-[1.02] tracking-[-0.022em] text-[#F2F7F1]">
            Your books, finally in order.
          </h1>
          <p className="mt-6 max-w-md text-[15px] leading-7 text-[#A7C1B2]">
            Income, expenses, and the numbers that matter, kept current without
            the spreadsheet gymnastics.
          </p>
        </div>

        <footer className="relative text-[13px] leading-6 text-[#8FAC9C]">
          For sole traders, studios, and small shops.
        </footer>
      </section>

      <section className="flex items-center justify-center bg-[#F2F4ED] px-5 py-14 sm:px-8 lg:px-14">
        <RegisterForm />
      </section>
    </main>
  );
}
