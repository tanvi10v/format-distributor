import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config/index.js";
import { logger } from "../logger.js";
import type { PublishedStory, InstagramVariant } from "./types.js";

const client = new Anthropic({ apiKey: config.anthropic.apiKey });

export async function generateInstagramVariant(story: PublishedStory): Promise<InstagramVariant> {
  logger.info(`[Instagram] Generating caption + visual brief for: "${story.headline}"`);

  const prompt = `You are a social media editor for an Indian news outlet's Instagram account.
Your audience is urban Indians aged 18–35 who consume news visually.

Story:
Headline: ${story.headline}
Category: ${story.category}
By: ${story.byline}
Tags: ${story.tags.join(", ")}

Body:
${story.body}

Generate two things:

1. CAPTION (for the Instagram post):
- Hook in first line (no fluff, make them stop scrolling)
- 2–3 punchy sentences explaining the story
- 3–5 relevant hashtags at the end
- Include "🔗 Link in bio" at the end
- Max 300 characters before hashtags
- Emojis are fine but don't overdo it

2. VISUAL_BRIEF (for the designer):
- Describe what the graphic/card should look like
- Include: background style, key stat or quote to highlight, suggested colour palette, icon or photo suggestion
- Keep it to 3–5 bullet points
- Be specific — the designer should not need to read the story

Return your response in this exact format:
CAPTION:
<caption text here>

VISUAL_BRIEF:
<visual brief here>`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 600,
    messages: [{ role: "user", content: prompt }],
  });

  const raw = (response.content[0] as { type: string; text: string }).text.trim();

  const captionMatch = raw.match(/CAPTION:\s*([\s\S]*?)(?=VISUAL_BRIEF:|$)/i);
  const visualMatch = raw.match(/VISUAL_BRIEF:\s*([\s\S]*)/i);

  const caption = captionMatch?.[1]?.trim() ?? raw;
  const visualBrief = visualMatch?.[1]?.trim() ?? "Visual brief not generated.";

  logger.info(`[Instagram] Generated caption (${caption.length} chars) + visual brief`);

  return { channel: "instagram", caption, visualBrief };
}
