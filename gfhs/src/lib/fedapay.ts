import "server-only";
import { FedaPay, Transaction, Payout, Webhook } from "fedapay";
import type { PayoutMethod } from "./constants";

/**
 * FedaPay : agrégateur béninois agréé, qui encaisse MTN MoMo, Moov Money, Celtiis Cash et
 * les cartes bancaires, et sait reverser de l'argent sur un compte Mobile Money (payouts).
 */
function init() {
  FedaPay.setApiKey(process.env.FEDAPAY_SECRET_KEY!);
  FedaPay.setEnvironment(process.env.FEDAPAY_ENVIRONMENT === "live" ? "live" : "sandbox");
}

/** Modes de versement FedaPay pour le Bénin. À confirmer dans le tableau de bord FedaPay. */
const PAYOUT_MODE: Record<PayoutMethod, string> = {
  mtn: "mtn_open",
  moov: "moov",
  celtiis: "sbin",
};

function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  const firstname = parts.shift() || "Client";
  return { firstname, lastname: parts.join(" ") || firstname };
}

/** "+2290197000000" -> { number: "0197000000", country: "bj" } */
function bjPhone(e164: string) {
  return { number: e164.replace(/^\+229/, ""), country: "bj" };
}

export async function createCheckout(opts: {
  paymentId: string;
  amount: number;
  description: string;
  customer: { name: string; email: string; phone: string };
}) {
  init();
  const site = process.env.NEXT_PUBLIC_SITE_URL!;
  const transaction = await Transaction.create({
    description: opts.description.slice(0, 250),
    amount: opts.amount,
    currency: { iso: "XOF" },
    callback_url: `${site}/paiement/retour?p=${opts.paymentId}`,
    merchant_reference: opts.paymentId,
    custom_metadata: { payment_id: opts.paymentId },
    customer: {
      ...splitName(opts.customer.name),
      email: opts.customer.email,
      ...(opts.customer.phone ? { phone_number: bjPhone(opts.customer.phone) } : {}),
    },
  });
  const token = await transaction.generateToken();
  return { transactionId: Number(transaction.id), url: String(token.url) };
}

export async function getTransaction(id: number) {
  init();
  const t = await Transaction.retrieve(id);
  return { id: Number(t.id), status: String(t.status), paid: t.wasPaid() };
}

export async function sendPayout(opts: {
  amount: number;
  method: PayoutMethod;
  phone: string;
  name: string;
  email: string;
}) {
  init();
  const payout = await Payout.create({
    amount: opts.amount,
    currency: { iso: "XOF" },
    mode: PAYOUT_MODE[opts.method],
    customer: {
      ...splitName(opts.name),
      email: opts.email,
      phone_number: bjPhone(opts.phone),
    },
  });
  await payout.sendNow();
  return { payoutId: Number(payout.id) };
}

export function verifyWebhook(rawBody: string, signature: string) {
  return Webhook.constructEvent(rawBody, signature, process.env.FEDAPAY_WEBHOOK_SECRET!) as {
    name: string;
    entity: { id: number; status?: string; custom_metadata?: { payment_id?: string } };
  };
}
