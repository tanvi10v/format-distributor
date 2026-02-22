import { config } from "../config/index.js";
import { logger } from "../logger.js";
import type { InstagramVariant } from "../generator/types.js";

/**
 * Posts to Instagram Business Account via the Meta Graph API.
 * Instagram requires a two-step flow:
 *   1. Create a media container with the caption
 *   2. Publish the container
 *
 * Note: A publicly accessible image URL is required for image posts.
 * If no image URL is provided, the caption is logged for manual posting.
 *
 * Docs: https://developers.facebook.com/docs/instagram-api/guides/content-publishing
 */
export async function deliverInstagram(
  variant: InstagramVariant,
  imageUrl?: string
): Promise<"posted" | "skipped" | "failed"> {
  const { accessToken, instagramAccountId, graphApiVersion } = config.meta;

  if (!accessToken || !instagramAccountId) {
    logger.info("[Instagram] Not configured — skipping delivery");
    return "skipped";
  }

  if (!imageUrl) {
    // Instagram requires an image to post. Log the caption for manual use.
    logger.info("[Instagram] No image URL — caption ready for manual post:");
    logger.info(`[Instagram] Caption: ${variant.caption}`);
    logger.info(`[Instagram] Visual brief: ${variant.visualBrief}`);
    return "skipped";
  }

  try {
    // Step 1: Create media container
    const containerResponse = await fetch(
      `https://graph.facebook.com/${graphApiVersion}/${instagramAccountId}/media`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: imageUrl,
          caption: variant.caption,
          access_token: accessToken,
        }),
      }
    );

    if (!containerResponse.ok) {
      const err = await containerResponse.text();
      logger.error(`[Instagram] Media container failed: ${containerResponse.status} ${err}`);
      return "failed";
    }

    const { id: containerId } = (await containerResponse.json()) as { id: string };

    // Step 2: Publish the container
    const publishResponse = await fetch(
      `https://graph.facebook.com/${graphApiVersion}/${instagramAccountId}/media_publish`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creation_id: containerId,
          access_token: accessToken,
        }),
      }
    );

    if (!publishResponse.ok) {
      const err = await publishResponse.text();
      logger.error(`[Instagram] Publish failed: ${publishResponse.status} ${err}`);
      return "failed";
    }

    const { id: postId } = (await publishResponse.json()) as { id: string };
    logger.info(`[Instagram] Posted — media ID: ${postId}`);
    return "posted";
  } catch (error) {
    logger.error(`[Instagram] Error: ${error}`);
    return "failed";
  }
}
