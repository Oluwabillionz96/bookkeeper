export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-4xl font-bold tracking-tight">Bookkeeper</h1>
      <p className="text-neutral-500 dark:text-neutral-400">
        Tailwind CSS is set up. Edit{" "}
        <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-sm dark:bg-neutral-800">
          app/page.tsx
        </code>{" "}
        to get started.
      </p>
    </main>
  );
}
