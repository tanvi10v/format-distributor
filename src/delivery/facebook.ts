import { config } from "../config/index.js";
import { logger } from "../logger.js";
import type { FacebookVariant } from "../generator/types.js";

/**
 * Posts to Facebook Page via the Meta Graph API.
 * Docs: https://developers.facebook.com/docs/pages-api/posts
 */
export async function deliverFacebook(variant: FacebookVariant): Promise<"posted" | "skipped" | "failed"> {
  const { accessToken, facebookPageId, graphApiVersion } = config.meta;

  if (!accessToken || !facebookPageId) {
    logger.info("[Facebook] Not configured — skipping delivery");
    return "skipped";
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/${graphApiVersion}/${facebookPageId}/feed`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: variant.post,
          access_token: accessToken,
        }),
      }
    );

    if (!response.ok) {
      const err = await response.text();
      logger.error(`[Facebook] Post failed: ${response.status} ${err}`);
      return "failed";
    }

    const data = (await response.json()) as { id?: string };
    logger.info(`[Facebook] Posted — post ID: ${data.id ?? "unknown"}`);
    return "posted";
  } catch (error) {
    logger.error(`[Facebook] Error: ${error}`);
    return "failed";
  }
}
