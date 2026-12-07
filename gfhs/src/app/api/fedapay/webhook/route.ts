import { NextResponse } from "next/server";
import { verifyWebhook } from "@/lib/fedapay";
import { confirmPaid } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/server";

/** Notifications FedaPay. La signature est vérifiée avant toute action. */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-fedapay-signature") ?? "";
  let event: ReturnType<typeof verifyWebhook>;
  try {
    event = verifyWebhook(raw, signature);
  } catch {
    return NextResponse.json({ error: "signature invalide" }, { status: 400 });
  }

  const db = createAdminClient();
  if (event.name.startsWith("transaction.")) {
    const { data: pay } = await db.from("payments").select("id").eq("fedapay_transaction_id", event.entity.id).maybeSingle();
    if (pay) await confirmPaid(pay.id); // revérifie le statut auprès de FedaPay
  } else if (event.name === "payout.failed") {
    const { data: pay } = await db
      .from("payments")
      .update({ status: "held", released_at: null, payout_error: "Versement refusé par l'opérateur" })
      .eq("fedapay_payout_id", event.entity.id)
      .select("request_id")
      .maybeSingle();
    if (pay?.request_id) await db.from("requests").update({ status: "assigned" }).eq("id", pay.request_id);
  }
  return NextResponse.json({ received: true });
}
