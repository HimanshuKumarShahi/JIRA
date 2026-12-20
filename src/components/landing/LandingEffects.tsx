"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Activity, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { Spotlight } from "@/components/ui/spotlight";
import { cn } from "@/lib/utils";

const TICKER_EVENTS = [
  { key: "CORE-14", text: "moved to In Review", dot: "bg-amber-500" },
  { key: "API-09", text: "allotted to QA Engineer", dot: "bg-blue-500" },
  { key: "WEB-22", text: "verified & shipped to Done", dot: "bg-emerald-500" },
  { key: "AUTH-04", text: "6-digit OTP key verified", dot: "bg-primary" },
];

export function AmbientHeroBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="bg-grid-pattern absolute inset-0 opacity-90 [mask-image:radial-gradient(ellipse_at_top,black_50%,transparent_88%)]" />
      <Spotlight
        className="-top-40 left-0 opacity-60 dark:opacity-100 md:-top-24 md:left-48"
        fill="#3b82f6"
      />
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0.25, scale: 0.92 }}
        animate={{
          opacity: [0.22, 0.42, 0.22],
          scale: [0.95, 1.05, 0.95],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-32 right-[-10%] h-[420px] w-[420px] rounded-full bg-primary/15 blur-3xl dark:bg-primary/20"
      />
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0.15, x: -30 }}
        animate={{
          opacity: [0.15, 0.3, 0.15],
          x: [-20, 20, -20],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-32 left-[-8%] h-[320px] w-[320px] rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-500/15"
      />
    </div>
  );
}

export function LiveActivityTicker() {
  const [index, setIndex] = React.useState(0);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % TICKER_EVENTS.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, []);

  const current = TICKER_EVENTS[index];

  return (
    <div className="inline-flex h-8 items-center gap-2 overflow-hidden rounded-full border border-border bg-card/90 px-3 text-xs shadow-xs backdrop-blur-sm">
      <span className="relative flex size-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
      </span>
      <AnimatePresence mode="wait">
        <motion.div
          key={current.key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="flex items-center gap-1.5 whitespace-nowrap"
        >
          <span className="font-mono font-semibold text-primary">
            {current.key}
          </span>
          <span className="text-muted-foreground">{current.text}</span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function HeroStagger({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ScrollReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MouseGlowCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [coords, setCoords] = React.useState<{ x: number; y: number } | null>(
    null
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setCoords(null)}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className={cn(
        "group relative overflow-hidden rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/45",
        className
      )}
    >
      {coords && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px opacity-100 transition-opacity duration-300"
          style={{
            background: `radial-gradient(280px circle at ${coords.x}px ${coords.y}px, rgba(59, 130, 246, 0.12), transparent 70%)`,
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}

export function HeroMetricsStrip() {
  const items = [
    { icon: Activity, label: "Atomic DnD Re-Indexing" },
    { icon: Clock, label: "Admin Presence & Working Hours" },
    { icon: CheckCircle2, label: "Mailtrap 6-Digit Key Verification" },
    { icon: Sparkles, label: "Role-Scoped Access Control" },
  ];

  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="flex items-center gap-1.5">
            <Icon className="size-3.5 text-primary" />
            <span>{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}
