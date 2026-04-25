import { NextResponse } from "next/server";
import { z } from "zod";

import {
  ACCESS_COOKIE_NAME,
  ACCESS_COOKIE_OPTIONS,
  ACCESS_COOKIE_VALUE,
  normalizeEmail
} from "@/lib/access";
import { hasPurchaseAccess } from "@/lib/db";

const UnlockSchema = z.object({
  email: z.string().email("Please use the same email from Stripe checkout")
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = UnlockSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: parsed.error.issues[0]?.message ?? "Invalid request"
        },
        { status: 400 }
      );
    }

    const normalizedEmail = normalizeEmail(parsed.data.email);
    const hasAccess = await hasPurchaseAccess(normalizedEmail);

    if (!hasAccess) {
      return NextResponse.json(
        {
          message:
            "No completed purchase was found for that email yet. If you just paid, confirm your Stripe webhook has delivered checkout.session.completed."
        },
        { status: 403 }
      );
    }

    const response = NextResponse.json({
      message: "Purchase verified. Redirecting to your dashboard now."
    });

    response.cookies.set(ACCESS_COOKIE_NAME, ACCESS_COOKIE_VALUE, ACCESS_COOKIE_OPTIONS);

    return response;
  } catch {
    return NextResponse.json(
      {
        message: "Unable to process unlock request"
      },
      { status: 500 }
    );
  }
}
