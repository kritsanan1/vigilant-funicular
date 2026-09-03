import { store } from "@/lib/domain/store";
import type { CreateInvoiceInput } from "@/lib/domain/store";
import type { InvoiceItem, InvoiceStatus } from "@/lib/domain/types";
import { BadRequestError } from "@/lib/domain/errors";
import { expectObject, jsonOk, readJson, withApi } from "@/lib/api";
import { getSession } from "@/lib/session";
import { optionalNumber, optionalString, requiredNumber, requiredString } from "@/lib/validate";
import { INVOICE_STATUSES } from "@/lib/labels";

/** GET /api/invoices?status=&patientId= — newest issued first. */
export async function GET(request: Request) {
  const session = await getSession();
  return withApi("read", async () => {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const patientId = url.searchParams.get("patientId");
    const invoices = store.listInvoices(session.clinic.id, {
      status:
        status && (INVOICE_STATUSES as readonly string[]).includes(status)
          ? (status as InvoiceStatus)
          : undefined,
      patientId: patientId || undefined,
    });
    return jsonOk(invoices);
  }, session);
}

/**
 * POST /api/invoices — issue an invoice. Line-item totals, VAT 7% and the
 * INV-YYYYMM-### number are computed server-side (never trusted from client).
 */
export async function POST(request: Request) {
  const session = await getSession();
  return withApi("write", async () => {
    const body = expectObject(await readJson(request));
    const input: CreateInvoiceInput = {
      patientId: requiredString(body, "patientId"),
      encounterId: optionalString(body, "encounterId"),
      items: parseItems(body.items),
      discount: optionalNumber(body, "discount"),
      dueInDays: optionalNumber(body, "dueInDays"),
    };
    const invoice = store.createInvoice(session.clinic.id, input, session.actor);
    return jsonOk(invoice, { status: 201 });
  }, session);
}

/** Each line item needs a description + positive quantity + non-negative price. */
function parseItems(value: unknown): InvoiceItem[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new BadRequestError("\"items\" must be a non-empty array");
  }
  return value.map((row) => {
    if (typeof row !== "object" || row === null || Array.isArray(row)) {
      throw new BadRequestError("each invoice item must be an object");
    }
    const raw = row as Record<string, unknown>;
    return {
      description: requiredString(raw, "description"),
      quantity: requiredNumber(raw, "quantity"),
      unitPrice: requiredNumber(raw, "unitPrice"),
    };
  });
}
