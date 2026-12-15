import { ArrowLeft } from "lucide-react";
import Link from "next/link";

type BookBackLinkProps = {
  businessId: string;
};

export function BookBackLink({ businessId }: BookBackLinkProps) {
  return (
    <Link
      href={`/businesses/${businessId}`}
      className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-muted transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Back to dashboard
    </Link>
  );
}
