import { cn } from "@/lib/cn";
import {
  APPOINTMENT_STATUS_CLASSES,
  APPOINTMENT_STATUS_LABELS,
  INVOICE_STATUS_CLASSES,
  INVOICE_STATUS_LABELS,
  PAYMENT_METHOD_CLASSES,
  PAYMENT_METHOD_LABELS,
  APPOINTMENT_TYPE_CLASSES,
  APPOINTMENT_TYPE_LABELS,
  INVENTORY_CATEGORY_CLASSES,
  INVENTORY_CATEGORY_LABELS,
} from "@/lib/labels";
import type {
  AppointmentStatus,
  AppointmentType,
  InventoryCategory,
  InvoiceStatus,
  PaymentMethod,
} from "@/lib/domain/types";

export function StatusBadge({
  status,
}: {
  status: AppointmentStatus;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        APPOINTMENT_STATUS_CLASSES[status],
      )}
    >
      {APPOINTMENT_STATUS_LABELS[status]}
    </span>
  );
}

export function AppointmentTypeBadge({ type }: { type: AppointmentType }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        APPOINTMENT_TYPE_CLASSES[type],
      )}
    >
      {APPOINTMENT_TYPE_LABELS[type]}
    </span>
  );
}

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        INVOICE_STATUS_CLASSES[status],
      )}
    >
      {INVOICE_STATUS_LABELS[status]}
    </span>
  );
}

export function PaymentMethodBadge({ method }: { method: PaymentMethod }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        PAYMENT_METHOD_CLASSES[method],
      )}
    >
      {PAYMENT_METHOD_LABELS[method]}
    </span>
  );
}

export function CategoryBadge({ category }: { category: InventoryCategory }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        INVENTORY_CATEGORY_CLASSES[category],
      )}
    >
      {INVENTORY_CATEGORY_LABELS[category]}
    </span>
  );
}
