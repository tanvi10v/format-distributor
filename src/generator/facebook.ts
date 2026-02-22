import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config/index.js";
import { logger } from "../logger.js";
import type { PublishedStory, FacebookVariant } from "./types.js";

const client = new Anthropic({ apiKey: config.anthropic.apiKey });

export async function generateFacebookVariant(story: PublishedStory): Promise<FacebookVariant> {
  logger.info(`[Facebook] Generating post for: "${story.headline}"`);

  const prompt = `You are a Facebook page manager for a trusted Indian news outlet.
Your audience is broad — families, professionals, and older readers across India who share content they find informative or surprising.

Story:
Headline: ${story.headline}
Category: ${story.category}
By: ${story.byline}
${story.storyUrl ? `Link: ${story.storyUrl}` : ""}
Tags: ${story.tags.join(", ")}

Body:
${story.body}

Write a Facebook post that is optimised for shares:
- Open with a compelling question OR a surprising fact to hook the reader
- Summarise the key development in 2–3 sentences
- Add 1 line of context or "why this matters" for the average reader
- End with a clear call to action: "Read the full story →" + URL if available, or "Read more on our page."
- Tone: informative and trustworthy, but conversational — not press-release stiff
- Length: 150–250 words
- 1–2 relevant hashtags at the end (optional)

Return ONLY the Facebook post text, nothing else.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 500,
    messages: [{ role: "user", content: prompt }],
  });

  const post = (response.content[0] as { type: string; text: string }).text.trim();
  logger.info(`[Facebook] Generated (${post.length} chars)`);

  return { channel: "facebook", post };
}
