import twilio from "twilio";
import { Resend } from "resend";

type DeliveryResult = {
  status: "sent" | "failed" | "simulated";
  providerMessageId?: string;
  error?: string;
};

export async function sendEmailNudge(input: {
  to: string;
  subject: string;
  message: string;
}): Promise<DeliveryResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.NUDGE_FROM_EMAIL;

  if (!apiKey || !from) {
    return {
      status: "simulated",
      error: "RESEND_API_KEY or NUDGE_FROM_EMAIL is not configured"
    };
  }

  try {
    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from,
      to: input.to,
      subject: input.subject,
      text: input.message
    });

    return {
      status: "sent",
      providerMessageId: result.data?.id
    };
  } catch (error) {
    return {
      status: "failed",
      error: error instanceof Error ? error.message : "Unknown Resend error"
    };
  }
}

export async function sendSmsNudge(input: {
  to: string;
  message: string;
}): Promise<DeliveryResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  if (!accountSid || !authToken || !from) {
    return {
      status: "simulated",
      error: "Twilio credentials are not configured"
    };
  }

  try {
    const client = twilio(accountSid, authToken);
    const result = await client.messages.create({
      from,
      to: input.to,
      body: input.message
    });

    return {
      status: "sent",
      providerMessageId: result.sid
    };
  } catch (error) {
    return {
      status: "failed",
      error: error instanceof Error ? error.message : "Unknown Twilio error"
    };
  }
}
