import { config } from "../config/index.js";
import { logger } from "../logger.js";

/**
 * Canva API integration — creates a pre-filled design from a template.
 * Requires a Canva Connect API key and a configured brand template.
 * If not configured, returns undefined and the Instagram variant will
 * include the visual brief text only.
 */
export async function generateCanvaDesign(
  headline: string,
  visualBrief: string
): Promise<string | undefined> {
  if (!config.canva.apiKey) {
    logger.info("[Canva] API key not set — skipping design generation");
    return undefined;
  }

  // Canva Connect API: create a design from a brand template
  // Docs: https://www.canva.com/developers/docs/connect/
  try {
    const response = await fetch("https://api.canva.com/rest/v1/designs", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.canva.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        asset_type: "presentation",
        title: `Social graphic: ${headline.slice(0, 80)}`,
        // In production, reference your brand template ID here and pass data fields
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      logger.warn(`[Canva] Design creation failed: ${response.status} ${err}`);
      return undefined;
    }

    const data = (await response.json()) as { design?: { urls?: { edit_url?: string } } };
    const editUrl = data?.design?.urls?.edit_url;
    if (editUrl) {
      logger.info(`[Canva] Design created: ${editUrl}`);
    }
    return editUrl;
  } catch (error) {
    logger.warn(`[Canva] Error: ${error}`);
    return undefined;
  }
}
