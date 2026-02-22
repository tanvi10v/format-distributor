# Agent 3 | The Format Distributor

Takes a published story and automatically generates channel-native social variants — then delivers them. One journalist writes one story. Three channels get tailored content. No extra effort.

| Channel | Format | API |
|---------|--------|-----|
| WhatsApp | Short bulletin (≤500 chars), punchy, conversational | WhatsApp Business API |
| Instagram | Caption + hashtags + visual brief for designer | Meta Graph API |
| Facebook | Long-form post optimised for shares | Meta Graph API |

## Setup

```bash
cd format-distributor
npm install
cp .env.example .env
# Fill in your API keys in .env
```

### Required env var
- `ANTHROPIC_API_KEY` — for Claude content generation

### Optional env vars (enable delivery)
- `WHATSAPP_ACCESS_TOKEN` + `WHATSAPP_PHONE_NUMBER_ID` + `WHATSAPP_RECIPIENT_NUMBERS` — send bulletins via WhatsApp Business API
- `META_ACCESS_TOKEN` + `FACEBOOK_PAGE_ID` — post to Facebook Page
- `META_ACCESS_TOKEN` + `INSTAGRAM_ACCOUNT_ID` — post to Instagram (requires image URL in the request)
- `CANVA_API_KEY` — auto-generate a Canva design link for the Instagram visual brief

Without delivery credentials, the agent generates all variants and logs/returns them but skips actual posting.

## Usage

### CLI demo (generates + prints all 3 variants using a sample story)
```bash
npm run distribute
```

### Dev server
```bash
npm run dev
# Server on http://localhost:3002
```

### HTTP API

**Distribute a story:**
```bash
curl -X POST http://localhost:3002/distribute \
  -H "Content-Type: application/json" \
  -d '{
    "headline": "RBI Cuts Repo Rate by 25 bps to 6.25%",
    "body": "Full story body here...",
    "byline": "Ravi Menon",
    "category": "Business",
    "tags": ["rbi", "economy"],
    "storyUrl": "https://yoursite.com/story/123",
    "imageUrl": "https://yoursite.com/images/rbi-building.jpg"
  }'
```

**Check a job:**
```bash
curl http://localhost:3002/jobs/<jobId>
```

**List recent jobs:**
```bash
curl http://localhost:3002/jobs
```

## Response shape

```json
{
  "jobId": "dist_1234567890_abc12",
  "storyId": "story_001",
  "headline": "...",
  "variants": {
    "whatsapp": { "channel": "whatsapp", "message": "..." },
    "instagram": {
      "channel": "instagram",
      "caption": "...",
      "visualBrief": "...",
      "canvaLink": "https://canva.com/..."
    },
    "facebook": { "channel": "facebook", "post": "..." }
  },
  "delivery": {
    "whatsapp": "sent | skipped | failed",
    "instagram": "posted | skipped | failed",
    "facebook": "posted | skipped | failed"
  },
  "generatedAt": "2025-01-01T10:00:00.000Z",
  "durationMs": 3200
}
```

## Architecture

```
src/
├── index.ts              # Entry point — HTTP server + CLI mode + orchestration
├── logger.ts             # Winston logger
├── config/
│   └── index.ts          # Env-based config
├── generator/
│   ├── types.ts          # PublishedStory, variant types, DistributionResult
│   ├── whatsapp.ts       # Claude → WhatsApp bulletin
│   ├── instagram.ts      # Claude → Instagram caption + visual brief
│   ├── facebook.ts       # Claude → Facebook post
│   └── canva.ts          # Canva API → design link for Instagram graphic
├── delivery/
│   ├── whatsapp.ts       # WhatsApp Business API delivery
│   ├── instagram.ts      # Meta Graph API → Instagram publish
│   └── facebook.ts       # Meta Graph API → Facebook page post
└── storage/
    └── tracker.ts        # In-memory job store
```
