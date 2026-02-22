export interface PublishedStory {
  id: string;
  headline: string;
  body: string;
  byline: string;
  category: string;
  tags: string[];
  publishedAt: Date;
  storyUrl?: string;
}

export interface WhatsAppVariant {
  channel: "whatsapp";
  message: string;          // Short, punchy bulletin (max 500 chars)
}

export interface InstagramVariant {
  channel: "instagram";
  caption: string;          // Caption with hashtags (max 2200 chars)
  visualBrief: string;      // Instructions for the designer
  canvaLink?: string;       // Canva design link (if generated)
}

export interface FacebookVariant {
  channel: "facebook";
  post: string;             // Full post optimised for shares
}

export type ChannelVariant = WhatsAppVariant | InstagramVariant | FacebookVariant;

export interface DistributionResult {
  jobId: string;
  storyId: string;
  headline: string;
  variants: {
    whatsapp?: WhatsAppVariant;
    instagram?: InstagramVariant;
    facebook?: FacebookVariant;
  };
  delivery: {
    whatsapp: "sent" | "skipped" | "failed";
    instagram: "posted" | "skipped" | "failed";
    facebook: "posted" | "skipped" | "failed";
  };
  generatedAt: Date;
  durationMs: number;
}
