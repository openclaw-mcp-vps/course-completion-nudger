import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

import { grantPurchaseAccess } from "@/lib/db";

export const runtime = "nodejs";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "sk_test_placeholder");

function getEventEmail(event: Stripe.Event) {
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    return session.customer_details?.email ?? session.customer_email ?? null;
  }

  if (event.type === "invoice.paid") {
    const invoice = event.data.object as Stripe.Invoice;
    return invoice.customer_email ?? null;
  }

  return null;
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event: Stripe.Event;

  if (webhookSecret && signature) {
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (error) {
      return NextResponse.json(
        {
          message: error instanceof Error ? error.message : "Invalid Stripe webhook signature"
        },
        { status: 400 }
      );
    }
  } else {
    try {
      event = JSON.parse(rawBody) as Stripe.Event;
    } catch {
      return NextResponse.json({ message: "Invalid webhook payload" }, { status: 400 });
    }
  }

  if (event.type === "checkout.session.completed" || event.type === "invoice.paid") {
    const email = getEventEmail(event);

    if (email) {
      await grantPurchaseAccess(email, "stripe");
    }
  }

  return NextResponse.json({ received: true, eventType: event.type });
}
