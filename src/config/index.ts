import "dotenv/config";

export const config = {
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY || "",
  },

  whatsapp: {
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || "",
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || "",
    recipientNumbers: (process.env.WHATSAPP_RECIPIENT_NUMBERS || "")
      .split(",")
      .map((n) => n.trim())
      .filter(Boolean),
  },

  meta: {
    accessToken: process.env.META_ACCESS_TOKEN || "",
    facebookPageId: process.env.FACEBOOK_PAGE_ID || "",
    instagramAccountId: process.env.INSTAGRAM_ACCOUNT_ID || "",
    graphApiVersion: "v19.0",
  },

  canva: {
    apiKey: process.env.CANVA_API_KEY || "",
  },

  server: {
    port: parseInt(process.env.PORT || "3002", 10),
    host: process.env.HOST || "localhost",
  },
} as const;

export function validateConfig(): void {
  if (!config.anthropic.apiKey) {
    throw new Error("ANTHROPIC_API_KEY is required");
  }
}
