import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  Clock,
  FolderKanban,
  KeyRound,
  ListFilter,
  MessageSquareText,
  Minus,
  ShieldCheck,
} from "lucide-react";
import { getOptionalSession } from "@/lib/permissions";
import { BrandLogo } from "@/components/shared/issue-badges";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { InteractivePreview } from "@/components/landing/InteractivePreview";
import {
  AmbientHeroBackdrop,
  HeroMetricsStrip,
  HeroStagger,
  LiveActivityTicker,
  MouseGlowCard,
  ScrollReveal,
} from "@/components/landing/LandingEffects";
import { HoverBorderGradient } from "@/components/ui/hover-border-gradient";
import { buttonVariants } from "@/components/ui/button";

async function NavCta() {
  const session = await getOptionalSession();
  if (session) {
    return (
      <Link href="/projects" className={buttonVariants({ size: "sm" })}>
        Open Workspace
        <ArrowRight className="size-3.5" />
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <Link
        href="/login"
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        Sign in
      </Link>
      <Link href="/signup" className={buttonVariants({ size: "sm" })}>
        Get started
      </Link>
    </div>
  );
}

async function HeroCta() {
  const session = await getOptionalSession();
  if (session) {
    return (
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <Link href="/projects">
          <HoverBorderGradient
            as="div"
            containerClassName="rounded-lg"
            className="flex items-center gap-2 rounded-[inherit] bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground"
          >
            <span>Go to Dashboard</span>
            <ArrowRight className="size-4" />
          </HoverBorderGradient>
        </Link>
        <Link
          href="/profile"
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          Account Profile
        </Link>
      </div>
    );
  }
  return (
    <div className="mt-7 flex flex-wrap items-center gap-3">
      <Link href="/signup">
        <HoverBorderGradient
          as="div"
          containerClassName="rounded-lg"
          className="flex items-center gap-2 rounded-[inherit] bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground"
        >
          <span>Create free workspace</span>
          <ArrowRight className="size-4" />
        </HoverBorderGradient>
      </Link>
      <Link
        href="/login"
        className={buttonVariants({ variant: "outline", size: "lg" })}
      >
        Sign in
      </Link>
    </div>
  );
}

const CAPABILITIES = [
  {
    icon: FolderKanban,
    title: "Transactional Kanban Reordering",
    body: "Drag tickets within or across To Do, In Progress, In Review, and Done. Column positions re-index atomically and roll back cleanly on failures.",
  },
  {
    icon: BarChart3,
    title: "Working-Jobs Graphs & Allotment",
    body: "Admins and Project Managers inspect live user workload charts, see available bandwidth, and allot tickets to any registered user in one click.",
  },
  {
    icon: Clock,
    title: "Privacy-First Presence & Hours",
    body: "Tracks online/offline status, last-seen timestamps, and daily active working hours for Admins & PMs—strictly concealed from normal users.",
  },
  {
    icon: ListFilter,
    title: "Fast Tabular Triage",
    body: "Switch between Board and List views on any project. Sort by ticket key, priority, assignee, or due date, and filter across multiple criteria.",
  },
  {
    icon: ShieldCheck,
    title: "Server-Enforced Project Roles",
    body: "Every mutation verifies membership and role (Admin, Project Manager, Developer, Viewer) on the server before touching project or task data.",
  },
  {
    icon: KeyRound,
    title: "Free 6-Digit Email Key & OAuth",
    body: "Verify credential accounts with a 6-digit key via Mailtrap SMTP, recover passwords seamlessly, or authenticate via GitHub and Google OAuth.",
  },
];

const PERMISSION_MATRIX = [
  {
    capability: "View Kanban board, list, and task details",
    admin: true,
    pm: true,
    dev: true,
    viewer: true,
  },
  {
    capability: "Post & delete own comments",
    admin: true,
    pm: true,
    dev: true,
    viewer: true,
  },
  {
    capability: "Create issues & drag across columns",
    admin: true,
    pm: true,
    dev: true,
    viewer: false,
  },
  {
    capability: "Edit any issue metadata",
    admin: true,
    pm: true,
    dev: "Assigned",
    viewer: false,
  },
  {
    capability: "Allot tickets to any workspace user",
    admin: true,
    pm: true,
    dev: false,
    viewer: false,
  },
  {
    capability: "See users' online, last-seen & working hours",
    admin: true,
    pm: true,
    dev: false,
    viewer: false,
  },
  {
    capability: "Delete issues & remove members",
    admin: true,
    pm: true,
    dev: false,
    viewer: false,
  },
  {
    capability: "Change roles & delete project",
    admin: true,
    pm: false,
    dev: false,
    viewer: false,
  },
];

function CellMark({ value }: { value: boolean | string }) {
  if (value === true) {
    return (
      <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
        <Check className="size-3.5" />
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex size-5 items-center justify-center text-muted-foreground/50">
        <Minus className="size-3.5" />
      </span>
    );
  }
  return (
    <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
      {value}
    </span>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-semibold tracking-tight"
            >
              <BrandLogo className="size-7" />
              <span>JiraFlow</span>
            </Link>

            <nav
              aria-label="Landing navigation"
              className="hidden items-center gap-5 text-sm text-muted-foreground md:flex"
            >
              <a href="#preview" className="transition-colors hover:text-foreground">
                Live Preview
              </a>
              <a href="#workflow" className="transition-colors hover:text-foreground">
                Capabilities
              </a>
              <a href="#permissions" className="transition-colors hover:text-foreground">
                Permissions
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Suspense
              fallback={
                <div className="h-8 w-28 animate-pulse rounded-md bg-muted" />
              }
            >
              <NavCta />
            </Suspense>
          </div>
        </div>
      </header>

      {/* Hero Section with Ambient Spotlight + Live Ticker */}
      <section className="relative overflow-hidden border-b border-border">
        <AmbientHeroBackdrop />

        <div className="relative z-10 mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 md:pt-20">
          <div className="max-w-3xl">
            <HeroStagger delay={0}>
              <LiveActivityTicker />
            </HeroStagger>

            <HeroStagger delay={0.08}>
              <h1 className="mt-5 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Keep engineering work moving, not buried in menus.
              </h1>
            </HeroStagger>

            <HeroStagger delay={0.16}>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Organize projects with auto-numbered ticket keys, track team working hours and live workload graphs as an Admin, and ship issues across transactional Kanban boards.
              </p>
            </HeroStagger>

            <HeroStagger delay={0.22}>
              <Suspense
                fallback={
                  <div className="mt-7 h-10 w-56 animate-pulse rounded-md bg-muted" />
                }
              >
                <HeroCta />
              </Suspense>
              <HeroMetricsStrip />
            </HeroStagger>
          </div>

          <HeroStagger delay={0.28} className="mt-12">
            <div id="preview" className="scroll-mt-20">
              <InteractivePreview />
            </div>
          </HeroStagger>
        </div>
      </section>

      {/* Workflow Architecture with Interactive Cursor Glow Cards */}
      <section id="workflow" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ScrollReveal>
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Engineered for real team velocity
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Every route, action, and database constraint is built around predictable Agile collaboration.
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap, idx) => {
              const Icon = cap.icon;
              return (
                <ScrollReveal key={cap.title} delay={idx * 0.05}>
                  <MouseGlowCard className="h-full">
                    <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-muted/60 text-primary transition-colors group-hover:border-primary/40 group-hover:bg-primary/10">
                      <Icon className="size-4.5" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-foreground">
                      {cap.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {cap.body}
                    </p>
                  </MouseGlowCard>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Permission Matrix */}
      <section
        id="permissions"
        className="scroll-mt-20 border-t border-border bg-muted/25 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ScrollReveal>
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Clear boundaries for every teammate
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Admins and Project Managers see full workload, presence, and working hours; normal contributors see only their own work and never admin telemetry.
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1}>
            <div className="mt-8 overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Capability</th>
                    <th className="px-4 py-3 text-center font-medium">Admin</th>
                    <th className="px-4 py-3 text-center font-medium">
                      Project Manager
                    </th>
                    <th className="px-4 py-3 text-center font-medium">
                      Developer
                    </th>
                    <th className="px-4 py-3 text-center font-medium">
                      Viewer
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {PERMISSION_MATRIX.map((row) => (
                    <tr key={row.capability} className="hover:bg-muted/25">
                      <td className="px-4 py-3 font-medium text-foreground">
                        {row.capability}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <CellMark value={row.admin} />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <CellMark value={row.pm} />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <CellMark value={row.dev} />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <CellMark value={row.viewer} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="border-t border-border py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ScrollReveal>
            <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-card p-8 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <MessageSquareText className="size-3.5" />
                  Ready in under a minute
                </div>
                <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                  Launch your team&apos;s Kanban workspace today
                </h2>
                <p className="text-sm text-muted-foreground">
                  Sign up with email verification key or connect GitHub / Google OAuth at zero cost.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Link href="/signup" className={buttonVariants({ size: "lg" })}>
                  Start free
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/login"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  Sign in
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-muted-foreground sm:px-6">
          <div className="flex items-center gap-2">
            <BrandLogo className="size-5 rounded" />
            <span className="font-medium text-foreground">JiraFlow</span>
            <span>· Agile Project Management</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-foreground">
              Create account
            </Link>
            <Link href="/verify-email" className="hover:text-foreground">
              Verify key
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
