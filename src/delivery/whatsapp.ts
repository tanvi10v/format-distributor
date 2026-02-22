import { config } from "../config/index.js";
import { logger } from "../logger.js";
import type { WhatsAppVariant } from "../generator/types.js";

/**
 * Sends the WhatsApp bulletin via the WhatsApp Business API (Meta Cloud API).
 * Docs: https://developers.facebook.com/docs/whatsapp/cloud-api/messages/text-messages
 */
export async function deliverWhatsApp(variant: WhatsAppVariant): Promise<"sent" | "skipped" | "failed"> {
  const { accessToken, phoneNumberId, recipientNumbers } = config.whatsapp;

  if (!accessToken || !phoneNumberId || recipientNumbers.length === 0) {
    logger.info("[WhatsApp] Not configured — skipping delivery");
    return "skipped";
  }

  const apiUrl = `https://graph.facebook.com/v19.0/${phoneNumberId}/messages`;
  let allSent = true;

  for (const recipient of recipientNumbers) {
    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: recipient,
          type: "text",
          text: { body: variant.message },
        }),
      });

      if (!response.ok) {
        const err = await response.text();
        logger.error(`[WhatsApp] Failed to send to ${recipient}: ${response.status} ${err}`);
        allSent = false;
      } else {
        logger.info(`[WhatsApp] Sent to ${recipient}`);
      }
    } catch (error) {
      logger.error(`[WhatsApp] Error sending to ${recipient}: ${error}`);
      allSent = false;
    }
  }

  return allSent ? "sent" : "failed";
}
