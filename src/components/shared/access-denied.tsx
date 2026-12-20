import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AccessDenied({
  title = "Access denied",
  message = "You don't have permission to view this page.",
  backHref = "/projects",
  backLabel = "Back to projects",
}: {
  title?: string;
  message?: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-destructive/20 bg-destructive/10 text-destructive">
        <ShieldAlert className="size-7" />
      </div>
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{message}</p>
      <Link
        href={backHref}
        className={cn(buttonVariants({ variant: "outline" }), "mt-6")}
      >
        <ArrowLeft className="size-4" />
        {backLabel}
      </Link>
    </div>
  );
}
