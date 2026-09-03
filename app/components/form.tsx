"use client";

import { useState } from "react";
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";
import { CONTROL_CLASS } from "./control-styles";

/** Label + control wrapper used by every form field. */
export function Field({
  label,
  htmlFor,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-700">
        {label}
        {required ? <span className="ml-0.5 text-rose-600">*</span> : null}
      </label>
      {children}
      {hint ? <p className="text-xs text-gray-500">{hint}</p> : null}
    </div>
  );
}

const controlClasses = CONTROL_CLASS;

export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(controlClasses, className)} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(controlClasses, className)} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(controlClasses, "min-h-20", className)} />;
}

export function Checkbox({
  id,
  label,
  checked,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium text-gray-700">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 rounded border-gray-300 text-primary-600 focus:ring-primary-100"
      />
      {label}
    </label>
  );
}

/** Primary submit button with pending state. */
export function SubmitButton({
  pending,
  children,
  pendingLabel = "กำลังบันทึก…",
}: {
  pending: boolean;
  children: ReactNode;
  pendingLabel?: string;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors",
        pending
          ? "cursor-not-allowed bg-primary-300"
          : "bg-primary-600 hover:bg-primary-700",
      )}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Secondary (cancel/close) button. */
export function SecondaryButton({
  children,
  onClick,
  type = "button",
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-xs hover:bg-gray-50 disabled:opacity-50"
    >
      {children}
    </button>
  );
}

/** Inline error message rendered from the API envelope. */
export function FormError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
    >
      {message}
    </p>
  );
}

/**
 * Toggle that reveals a form. Children are a render-prop so the form can
 * close the panel itself after a successful submit (before router.refresh()).
 */
export function Disclosure({
  label,
  closeLabel,
  children,
}: {
  label: string;
  closeLabel?: string;
  children: (api: { close: () => void }) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-700"
      >
        {open ? (closeLabel ?? label) : label}
      </button>
      {open ? (
        <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50/60 p-5">
          {children({ close: () => setOpen(false) })}
        </div>
      ) : null}
    </div>
  );
}
