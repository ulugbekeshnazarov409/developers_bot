import { db } from "@/lib/db";
import { translate } from "@/i18n/translate";
import { tgCall } from "./bot-api";
import { notify } from "./notify";

/** Stars a member can send in one go (Telegram allows 1…10000 XTR per invoice). */
export const TIP_AMOUNTS = [5, 25, 50, 100, 250, 500] as const;
const MAX_TIP = 2500;

// payload: tip:<fromId>:<toId>:<postId?>  — ≤ 128 bytes for cuid ids
const encode = (fromId: string, toId: string, postId?: string | null) => `tip:${fromId}:${toId}:${postId ?? ""}`;
function decode(payload: string) {
  const [tag, fromId, toId, postId] = payload.split(":");
  if (tag !== "tip" || !fromId || !toId) return null;
  return { fromId, toId, postId: postId || null };
}

/** Creates a Telegram Stars invoice link (currency XTR) the Mini App opens with `openInvoice`. */
export async function createTipInvoice(args: { fromId: string; toId: string; postId?: string | null; stars: number; toName: string; lang: string }) {
  const stars = Math.round(args.stars);
  if (stars < 1 || stars > MAX_TIP) return null;
  return tgCall<string>("createInvoiceLink", {
    title: translate(args.lang, "tip.invoiceTitle").slice(0, 32),
    description: translate(args.lang, "tip.invoiceDesc", { name: args.toName }).slice(0, 255),
    payload: encode(args.fromId, args.toId, args.postId),
    currency: "XTR",
    prices: [{ label: translate(args.lang, "tip.invoiceLabel"), amount: stars }],
  });
}

export type PreCheckoutQuery = { id: string; from: { id: number }; currency: string; total_amount: number; invoice_payload: string };
export type SuccessfulPayment = { currency: string; total_amount: number; invoice_payload: string; telegram_payment_charge_id: string };

/** Telegram asks right before charging; we must answer within 10 s. Reject stale / forged payloads. */
export async function answerPreCheckout(q: PreCheckoutQuery) {
  const p = decode(q.invoice_payload);
  let ok = !!p && q.currency === "XTR" && q.total_amount >= 1 && q.total_amount <= MAX_TIP;
  if (ok && p) {
    const [from, to] = await Promise.all([
      db.user.findUnique({ where: { id: p.fromId }, select: { telegramId: true } }),
      db.user.findUnique({ where: { id: p.toId }, select: { id: true } }),
    ]);
    ok = !!from && !!to && from.telegramId === BigInt(q.from.id) && p.fromId !== p.toId;
  }
  await tgCall("answerPreCheckoutQuery", ok ? { pre_checkout_query_id: q.id, ok: true } : { pre_checkout_query_id: q.id, ok: false, error_message: "This tip can't be completed. Please try again from the app." });
}

/** Payment confirmed by Telegram → record it once (charge id is unique), credit reputation, notify the recipient. */
export async function recordTip(pay: SuccessfulPayment) {
  const p = decode(pay.invoice_payload);
  if (!p || pay.currency !== "XTR") return;
  const post = p.postId ? await db.post.findUnique({ where: { id: p.postId }, select: { id: true } }) : null;
  const created = await db.tip.createMany({
    data: [{ fromId: p.fromId, toId: p.toId, postId: post?.id ?? null, stars: pay.total_amount, chargeId: pay.telegram_payment_charge_id }],
    skipDuplicates: true,
  });
  if (!created.count) return; // Telegram re-delivered the update
  await db.user.update({ where: { id: p.toId }, data: { reputation: { increment: pay.total_amount } } });
  await notify({ userId: p.toId, actorId: p.fromId, type: "tip", postId: post?.id });
}
