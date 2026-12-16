import { Download } from "lucide-react";

type PdfDownloadLinkProps = {
  href: string;
};

export function PdfDownloadLink({ href }: PdfDownloadLinkProps) {
  return (
    <a
      href={href}
      download
      className="inline-flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
    >
      <Download aria-hidden="true" className="h-4 w-4" />
      Download PDF
    </a>
  );
}
