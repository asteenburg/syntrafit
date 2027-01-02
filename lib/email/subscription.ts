import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/admin";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const FROM_EMAIL = "Rep Almanac <no-reply@auth.syntrafit.app>";

type SubscriptionEmailParams = {
  userId: string;
  notificationType: string;
  dedupeKey: string;
  subject: string;
  heading: string;
  message: string;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function sendSubscriptionEmail({
  userId,
  notificationType,
  dedupeKey,
  subject,
  heading,
  message,
}: SubscriptionEmailParams) {
  if (!resend) {
    throw new Error("RESEND_API_KEY is not configured.");
  }

  const supabase = createAdminClient();

  const { data: authData, error: authError } =
    await supabase.auth.admin.getUserById(userId);

  if (authError) throw authError;

  const email = authData.user?.email;

  if (!email) {
    throw new Error(`No email address found for user ${userId}.`);
  }

  // Claim the email before sending to prevent duplicate delivery.
  const { error: claimError } = await supabase
    .from("subscription_email_log")
    .insert({
      user_id: userId,
      notification_type: notificationType,
      dedupe_key: `${userId}:${dedupeKey}`,
    });

  if (claimError) {
    if (claimError.code === "23505") {
      return { sent: false, reason: "already_sent" as const };
    }

    throw claimError;
  }

  const safeHeading = escapeHtml(heading);
  const safeMessage = escapeHtml(message);

  try {
    const { error: sendError } = await resend.emails.send({
      from: FROM_EMAIL,
      to: email,
      subject,
      html: `
        <!DOCTYPE html>
        <html>
          <body style="margin:0;padding:40px 16px;background:#080808;font-family:Arial,sans-serif;color:#ffffff;">
            <div style="max-width:560px;margin:0 auto;background:#141416;border:1px solid #292929;border-radius:16px;padding:32px;">
              <h1 style="font-size:24px;margin:0 0 24px;color:#ffffff;">
                Rep Almanac
              </h1>
              <h2 style="font-size:20px;color:#ffffff;margin:0 0 16px;">
                ${safeHeading}
              </h2>
              <p style="font-size:15px;line-height:1.7;color:#b4b4b8;margin:0 0 28px;">
                ${safeMessage}
              </p>
              <a href="https://syntrafit.app/profile"
                 style="display:inline-block;padding:13px 22px;background:linear-gradient(90deg,#B8FF2C,#8B5CF6,#8CE800);border-radius:8px;color:#080808;text-decoration:none;font-weight:bold;font-size:14px;">
                Manage Account
              </a>
              <p style="font-size:12px;color:#777;margin:32px 0 0;">
                SyntraFit · Train smarter. Become stronger.
              </p>
            </div>
          </body>
        </html>
      `,
      text: `${heading}\n\n${message}\n\nManage your account: https://syntrafit.app/profile`,
    });

    if (sendError) throw sendError;

    return { sent: true, reason: "delivered" as const };
  } catch (error) {
    // Release the claim so a later attempt can retry.
    await supabase
      .from("subscription_email_log")
      .delete()
      .eq("user_id", userId)
      .eq("dedupe_key", `${userId}:${dedupeKey}`);

    throw error;
  }
}
