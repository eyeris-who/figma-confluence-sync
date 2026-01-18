import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";
import crypto from "crypto";

dotenv.config();
const app = express();
app.use(express.json());

// CORS 
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

// Confluence auth
const authHeader =
  "Basic " +
  Buffer.from(
    `${process.env.CONFLUENCE_EMAIL}:${process.env.CONFLUENCE_API_TOKEN}`
  ).toString("base64");

// helpers
function normalize(text) {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function hashContent(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

// endpoint
app.post("/page/:pageId", async (req, res) => {
  const { pageId } = req.params;
  const { anchor } = req.body;

  if (!pageId || !anchor) {
    return res.status(400).json({
      error: "pageId and anchor are required"
    });
  }

  try {
    const url = `${process.env.CONFLUENCE_BASE_URL}/rest/api/content/${pageId}?expand=body.storage`;
    const response = await fetch(url, {
      headers: {
        Authorization: authHeader,
        Accept: "application/json"
      }
    });

    if (!response.ok) {
      return res.status(500).json({
        error: "Failed to fetch Confluence page"
      });
    }

    const data = await response.json();
    const html = data.body.storage.value;

    // Extract <p>...</p>
    const paragraphs = (html.match(/<p[^>]*>(.*?)<\/p>/g) || []).map(p =>
      p.replace(/<[^>]+>/g, "").trim()
    );

    const normalizedAnchor = normalize(anchor);

    // Find paragraph containing the anchor
    const match = paragraphs.find(p =>
      normalize(p).includes(normalizedAnchor)
    );

    if (!match) {
      return res.status(404).json({
        status: "not_found"
      });
    }

    res.json({
      text: match,
      contentHash: hashContent(match)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "Internal server error"
    });
  }
});

// start server
app.listen(process.env.PORT || 3001, () => {
  console.log(`Backend running on port ${process.env.PORT || 3001}`);
});
