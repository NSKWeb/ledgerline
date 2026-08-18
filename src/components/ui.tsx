"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useState } from "react";

export function Button({
  variant = "ink",
  size = "md",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "ink" | "paper" | "signal";
  size?: "sm" | "md" | "lg";
}) {
  const base =
    "inline-flex items-center justify-center gap-2 border-2 border-ink font-mono font-bold uppercase tracking-wider transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-signal disabled:cursor-not-allowed disabled:opacity-40 active:translate-x-0 active:translate-y-0 active:shadow-none";
  const variants: Record<string, string> = {
    ink: "bg-ink text-paper shadow-brut-sm hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brut",
    paper: "bg-paper-wash text-ink shadow-brut-sm hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brut",
    signal: "bg-signal text-paper-wash shadow-brut-sm hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brut",
  };
  const sizes: Record<string, string> = {
    sm: "px-3 py-1.5 text-[11px]",
    md: "px-4 py-2 text-xs",
    lg: "px-6 py-3 text-sm",
  };
  return <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props} />;
}

export function Card({
  children,
  className = "",
  hover = false,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return <div className={`${hover ? "brut-card-hover" : "brut-card"} p-5 ${className}`}>{children}</div>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="eyebrow">{label}</span>
        {hint ? <span className="text-xs text-ink-faint">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

export function Tag({ children, tone = "paper" }: { children: ReactNode; tone?: "paper" | "signal" | "olive" | "navy" }) {
  const tones: Record<string, string> = {
    paper: "border-ink bg-paper-wash text-ink",
    signal: "border-signal bg-signal text-paper-wash",
    olive: "border-olive bg-olive text-paper-wash",
    navy: "border-navy bg-navy text-paper-wash",
  };
  return (
    <span
      className={`inline-flex items-center border-2 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`eyebrow ${className}`}>{children}</p>;
}

export function Rule({ className = "" }: { className?: string }) {
  return <div className={`rule ${className}`} />;
}

export function CopyButton({ text, label = "Copy", className = "" }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Button type="button" size="sm" variant={copied ? "signal" : "paper"} onClick={copy} className={className}>
      {copied ? "Copied" : label}
    </Button>
  );
}

export function Steps({
  steps,
  current,
  onNavigate,
}: {
  steps: string[];
  current: number;
  onNavigate?: (idx: number) => void;
}) {
  return (
    <ol className="flex flex-wrap items-center gap-2">
      {steps.map((label, i) => {
        const active = i === current;
        const done = i < current;
        const num = i + 1;
        return (
          <li key={label} className="flex items-center gap-2">
            {i > 0 ? <span className="font-mono text-ink-faint">→</span> : null}
            <button
              type="button"
              onClick={() => onNavigate?.(i)}
              className={`flex items-center gap-2 border-2 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                active
                  ? "border-ink bg-ink text-paper"
                  : done
                    ? "border-ink bg-paper-deep text-ink hover:bg-paper"
                    : "border-ink bg-paper text-ink-faint"
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center border-2 text-[10px] ${
                  active ? "border-paper bg-signal text-paper" : done ? "border-ink bg-signal text-paper" : "border-ink"
                }`}
              >
                {done ? "✓" : num}
              </span>
              {label}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-ink">
      <span className="relative flex h-4 w-4">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal opacity-60" />
        <span className="relative inline-flex h-4 w-4 rounded-full bg-signal" />
      </span>
      {label ?? "Working…"}
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <Card className="border-dashed text-center">
      <p className="font-display text-2xl font-bold text-ink">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </Card>
  );
}
