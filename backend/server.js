import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { runCrawlerAgent } from './agents/crawlerAgent.js';

const app = express();
app.use(cors());
app.use(express.json());

function normalizeUrl(value) {
  if (typeof value !== 'string') return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

app.post('/api/audit', async (req, res) => {
  const { url, scanDepth } = req.body;
  const normalizedUrl = normalizeUrl(url);

  if (!normalizedUrl) {
    return res.status(400).json({
      success: false,
      error: 'A valid http or https URL is required',
    });
  }

  try {
    const audit = await runCrawlerAgent(normalizedUrl);
    return res.json({
      success: true,
      audit,
      url: normalizedUrl,
      scanDepth: scanDepth || 'Fast',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    const isQuotaIssue = /(quota|rate limit|429|billing|api key)/i.test(message);

    return res.status(500).json({
      success: false,
      error: isQuotaIssue
        ? 'The AI provider is currently rate-limited or unavailable. Please try again in a few minutes.'
        : 'Website audit failed',
      details: message,
    });
  }
});

app.listen(5000, () => console.log('Agent server handling requests on port 5000'));
