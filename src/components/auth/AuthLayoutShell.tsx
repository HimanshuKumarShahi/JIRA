import Link from "next/link";
import { Check } from "lucide-react";
import { BrandLogo } from "@/components/shared/issue-badges";
import { ThemeToggle } from "@/components/shared/theme-toggle";

const HIGHLIGHTS = [
  "Project-scoped roles: Admin, Project Manager, Developer, Viewer",
  "Atomic drag-and-drop Kanban columns and fast tabular issue list",
  "Free email verification keys via Mailtrap SMTP plus GitHub & Google OAuth",
];

export function AuthLayoutShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen w-full bg-background lg:grid-cols-2">
      {/* Left Context Panel */}
      <div className="bg-grid-pattern relative hidden flex-col justify-between border-r border-border bg-muted/30 p-10 lg:flex">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <BrandLogo />
          <span className="text-lg">JiraFlow</span>
        </Link>

        <div className="max-w-md space-y-6">
          <div className="space-y-3">
            <h2 className="text-3xl font-semibold tracking-tight text-foreground">
              Structured issue tracking without workspace clutter.
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Organize engineering sprints, enforce role-based access on every action, and keep discussions tied directly to tickets.
            </p>
          </div>

          <ul className="space-y-3 border-t border-border pt-6">
            {HIGHLIGHTS.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-muted-foreground"
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Check className="size-3" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-muted-foreground">
          JiraFlow Workspace · Open &amp; self-hostable stack
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="relative flex flex-col justify-between p-4 sm:p-8">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold tracking-tight lg:invisible"
          >
            <BrandLogo className="size-7" />
            <span>JiraFlow</span>
          </Link>
          <ThemeToggle />
        </div>

        <div className="mx-auto my-auto w-full max-w-[420px] py-8">
          <div className="mb-6 space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
            {children}
          </div>
        </div>

        <div className="text-center text-xs text-muted-foreground">
          Need help? Verify your email key via Mailtrap or sign in with GitHub.
        </div>
      </div>
    </div>
  );
}
