import { NextResponse } from "next/server";
import { isSmtpConfigured, sendMail } from "@/lib/server/mailer";

export async function POST(req: Request) {
  try {
    if (!isSmtpConfigured()) {
      return NextResponse.json(
        { success: false, error: "Inbuilt SMTP email service is unconfigured." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const { to, subject, html } = body;

    const response = await sendMail({
      to,
      subject,
      html,
    });

    return NextResponse.json({ success: true, data: response });
  } catch (error) {
    console.error("[EMAIL_SEND_ERROR]", error);
    return NextResponse.json(
      { success: false, error: "Failed to send email." },
      { status: 500 }
    );
  }
}
