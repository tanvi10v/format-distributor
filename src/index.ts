/**
 * Agent 3 | The Format Distributor
 *
 * Takes a published story and auto-generates three channel-native variants:
 *   - WhatsApp bulletin (short, punchy, conversational)
 *   - Instagram caption + visual brief for the designer
 *   - Facebook post optimised for shares
 *
 * HTTP API:
 *   POST /distribute          → Run a distribution job for a story
 *   GET  /jobs/:jobId         → Get results for a job
 *   GET  /jobs                → List recent jobs
 *   GET  /health              → Health check
 *
 * CLI mode:
 *   npm run distribute        → Run with a sample story
 */

import express from "express";
import { config, validateConfig } from "./config/index.js";
import { generateWhatsAppVariant } from "./generator/whatsapp.js";
import { generateInstagramVariant } from "./generator/instagram.js";
import { generateFacebookVariant } from "./generator/facebook.js";
import { generateCanvaDesign } from "./generator/canva.js";
import { deliverWhatsApp } from "./delivery/whatsapp.js";
import { deliverInstagram } from "./delivery/instagram.js";
import { deliverFacebook } from "./delivery/facebook.js";
import { saveJob, getJob, listJobs, cleanupOldJobs } from "./storage/tracker.js";
import { logger } from "./logger.js";
import type { PublishedStory, DistributionResult } from "./generator/types.js";

// ─── Core Workflow ─────────────────────────────────────────────────────────────

export async function distribute(
  story: PublishedStory,
  options: { imageUrl?: string } = {}
): Promise<DistributionResult> {
  const start = Date.now();
  const jobId = `dist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  logger.info(`=== Format Distributor started: "${story.headline}" ===`);
  logger.info(`Job ID: ${jobId}`);

  // Step 1: Generate all three channel variants in parallel
  const [whatsappVariant, instagramVariant, facebookVariant] = await Promise.all([
    generateWhatsAppVariant(story),
    generateInstagramVariant(story),
    generateFacebookVariant(story),
  ]);

  // Step 2: Optionally generate a Canva visual brief link for Instagram
  if (config.canva.apiKey) {
    const canvaLink = await generateCanvaDesign(story.headline, instagramVariant.visualBrief);
    if (canvaLink) {
      instagramVariant.canvaLink = canvaLink;
    }
  }

  logger.info("All variants generated — delivering to channels");

  // Step 3: Deliver to all channels in parallel
  const [whatsappStatus, instagramStatus, facebookStatus] = await Promise.all([
    deliverWhatsApp(whatsappVariant),
    deliverInstagram(instagramVariant, options.imageUrl),
    deliverFacebook(facebookVariant),
  ]);

  const result: DistributionResult = {
    jobId,
    storyId: story.id,
    headline: story.headline,
    variants: {
      whatsapp: whatsappVariant,
      instagram: instagramVariant,
      facebook: facebookVariant,
    },
    delivery: {
      whatsapp: whatsappStatus,
      instagram: instagramStatus,
      facebook: facebookStatus,
    },
    generatedAt: new Date(),
    durationMs: Date.now() - start,
  };

  saveJob(result);

  logger.info(
    `=== Distribution complete in ${(result.durationMs / 1000).toFixed(1)}s ` +
    `| WhatsApp: ${whatsappStatus} | Instagram: ${instagramStatus} | Facebook: ${facebookStatus} ===`
  );

  return result;
}

// ─── HTTP Server ───────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", agent: "format-distributor", timestamp: new Date().toISOString() });
});

app.post("/distribute", async (req, res) => {
  const { id, headline, body, byline, category, tags, storyUrl, imageUrl } =
    req.body as Partial<PublishedStory & { imageUrl: string }>;

  if (!headline || !body) {
    res.status(400).json({ error: "headline and body are required" });
    return;
  }

  const story: PublishedStory = {
    id: id ?? `story_${Date.now()}`,
    headline: headline!,
    body: body!,
    byline: byline ?? "Staff Reporter",
    category: category ?? "General",
    tags: tags ?? [],
    publishedAt: new Date(),
    storyUrl,
  };

  try {
    const result = await distribute(story, { imageUrl });
    res.json(result);
  } catch (error) {
    logger.error(`/distribute error: ${error}`);
    res.status(500).json({ error: String(error) });
  }
});

app.get("/jobs", (_req, res) => {
  const jobs = listJobs().map((j) => ({
    jobId: j.jobId,
    headline: j.headline,
    delivery: j.delivery,
    generatedAt: j.generatedAt,
    durationMs: j.durationMs,
  }));
  res.json({ jobs });
});

app.get("/jobs/:jobId", (req, res) => {
  const job = getJob(req.params.jobId);
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }
  res.json(job);
});

// ─── CLI Mode ──────────────────────────────────────────────────────────────────

const SAMPLE_STORY: PublishedStory = {
  id: "demo_001",
  headline: "RBI Cuts Repo Rate by 25 bps to 6.25% in First Reduction Since 2020",
  body: `The Reserve Bank of India's Monetary Policy Committee voted 4-2 on Friday to cut the benchmark repo rate by 25 basis points to 6.25 per cent, the first reduction since May 2020, signalling a shift toward supporting growth as inflation eases.

Governor Sanjay Malhotra, addressing a press conference after the three-day MPC meeting, said consumer price inflation declining to 4.8 per cent in January — within the RBI's 2–6 per cent tolerance band — gave the committee room to ease.

"The balance of risks has shifted. Growth needs support and inflation is on a declining trajectory," Malhotra said.

The Sensex rallied 1.2 per cent on the announcement and the rupee strengthened marginally to 86.40 against the dollar. The 10-year government bond yield fell 11 basis points to 6.68 per cent.

Economists widely expect one or two more 25-basis-point cuts by year-end, taking the repo rate to 5.75–6.00 per cent. The decision opens room for banks to reduce lending rates, easing pressure on home loan and auto loan borrowers.

"This is a growth-oriented pivot. We expect banks to begin passing on rate cuts within the next quarter," said Indranil Sen Gupta, Chief Economist at Bank of Baroda.`,
  byline: "Ravi Menon",
  category: "Business",
  tags: ["rbi", "repo rate", "interest rates", "economy", "monetary policy"],
  publishedAt: new Date(),
  storyUrl: "https://example-news.com/rbi-rate-cut-2025",
};

async function runCLI(): Promise<void> {
  logger.info("=== CLI Mode: Running with sample story ===");
  validateConfig();
  const result = await distribute(SAMPLE_STORY);

  console.log("\n" + "=".repeat(60));
  console.log("WHATSAPP BULLETIN");
  console.log("=".repeat(60));
  console.log(result.variants.whatsapp?.message);

  console.log("\n" + "=".repeat(60));
  console.log("INSTAGRAM CAPTION");
  console.log("=".repeat(60));
  console.log(result.variants.instagram?.caption);
  console.log("\n— Visual Brief —");
  console.log(result.variants.instagram?.visualBrief);
  if (result.variants.instagram?.canvaLink) {
    console.log(`\nCanva link: ${result.variants.instagram.canvaLink}`);
  }

  console.log("\n" + "=".repeat(60));
  console.log("FACEBOOK POST");
  console.log("=".repeat(60));
  console.log(result.variants.facebook?.post);

  console.log("\n" + "=".repeat(60));
  console.log("DELIVERY STATUS");
  console.log("=".repeat(60));
  console.log(`WhatsApp:  ${result.delivery.whatsapp}`);
  console.log(`Instagram: ${result.delivery.instagram}`);
  console.log(`Facebook:  ${result.delivery.facebook}`);
  console.log(`Duration:  ${(result.durationMs / 1000).toFixed(1)}s`);
}

// ─── Bootstrap ─────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  validateConfig();
  setInterval(cleanupOldJobs, 60 * 60 * 1000); // cleanup every hour

  const isStoryMode = process.argv.includes("--story");

  if (isStoryMode) {
    app.listen(config.server.port, config.server.host, () => {
      logger.info(`Server on http://${config.server.host}:${config.server.port}`);
    });
    await runCLI();
  } else {
    app.listen(config.server.port, config.server.host, () => {
      logger.info(`Format Distributor Agent running`);
      logger.info(`POST http://${config.server.host}:${config.server.port}/distribute — distribute a story`);
      logger.info(`GET  http://${config.server.host}:${config.server.port}/jobs — list recent jobs`);
      logger.info(`GET  http://${config.server.host}:${config.server.port}/jobs/:id — get job result`);
    });
  }
}

main().catch((error) => {
  logger.error(`Fatal: ${error}`);
  process.exit(1);
});
