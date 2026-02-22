import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config/index.js";
import { logger } from "../logger.js";
import type { PublishedStory, WhatsAppVariant } from "./types.js";

const client = new Anthropic({ apiKey: config.anthropic.apiKey });

export async function generateWhatsAppVariant(story: PublishedStory): Promise<WhatsAppVariant> {
  logger.info(`[WhatsApp] Generating bulletin for: "${story.headline}"`);

  const prompt = `You are a WhatsApp news bulletin writer for an Indian news outlet.
Your bulletins are read by busy professionals on mobile.

Story:
Headline: ${story.headline}
Category: ${story.category}
By: ${story.byline}
${story.storyUrl ? `Link: ${story.storyUrl}` : ""}

Body:
${story.body}

Write a WhatsApp bulletin that is:
- SHORT: max 3 sentences + 1 call-to-action line (under 500 characters total)
- PUNCHY: lead with the most surprising or important fact
- CONVERSATIONAL: feel like a message from a knowledgeable friend, not a broadcast
- End with the story URL if provided, otherwise end with "Full story on our website."
- Use plain text only — no markdown, no asterisks for bold

Return ONLY the bulletin text, nothing else.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 300,
    messages: [{ role: "user", content: prompt }],
  });

  const message = (response.content[0] as { type: string; text: string }).text.trim();
  logger.info(`[WhatsApp] Generated (${message.length} chars)`);

  return { channel: "whatsapp", message };
}
