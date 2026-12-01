const express = require("express");
const crypto = require("crypto");
require("dotenv").config();

const app = express();
app.use(express.json({ limit: "20mb" }));

const sessions = new Map();

const BASE = (process.env.OPENCODE_BASE_URL || "").replace(/\/+$/, "");
const OPENCODE_API_KEY = (process.env.OPENCODE_API_KEY || "").trim();
const PROXY_API_KEY = (process.env.PROXY_API_KEY || "").trim();
const DEFAULT_MODEL = process.env.DEFAULT_MODEL || "deepseek-v4.1-flash";
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "127.0.0.1";

function extractClientToken(req) {
  const auth = req.headers.authorization || "";
  const bearer = auth.replace(/^Bearer\s+/i, "").trim();
  if (bearer) return bearer;

  const apiKey = req.headers["x-api-key"];
  if (typeof apiKey === "string" && apiKey.trim()) return apiKey.trim();

  const queryKey = req.query?.api_key || req.query?.key;
  if (typeof queryKey === "string" && queryKey.trim()) return queryKey.trim();

  return "";
}

function isAuthorized(token) {
  if (!token) return false;

  const accepted = new Set([PROXY_API_KEY, OPENCODE_API_KEY].filter(Boolean));

  if (accepted.size === 0) return true;
  return accepted.has(token);
}

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "OpenCode Agent Bridge" });
});

app.use("/v1", async (req, res) => {
  const token = extractClientToken(req);

  if (!isAuthorized(token)) {
    return res.status(401).json({
      error: "Invalid API key",
      hint: "Set your client API key to PROXY_API_KEY or OPENCODE_API_KEY from .env"
    });
  }

  if (!BASE || !OPENCODE_API_KEY) {
    return res.status(500).json({
      error: "Proxy misconfigured",
      hint: "OPENCODE_BASE_URL and OPENCODE_API_KEY are required in .env"
    });
  }

  try {
    const body = req.body || {};

    const externalId =
      req.headers["x-session-id"] ||
      body.session_id ||
      body.conversation_id ||
      body.metadata?.session_id ||
      body.metadata?.conversation_id ||
      "default-session";

    if (!sessions.has(externalId)) {
      sessions.set(externalId, "ses_" + crypto.randomUUID().replace(/-/g, ""));
    }

    const upstreamPath = req.originalUrl.replace(/^\/v1/, "/openai/v1");

    const response = await fetch(BASE + upstreamPath, {
      method: req.method,
      headers: {
        Authorization: `Bearer ${OPENCODE_API_KEY}`,
        "Content-Type": "application/json",
        Accept: req.headers.accept || "application/json",
        "x-opencode-session": sessions.get(externalId)
      },
      ...(req.method !== "GET" && req.method !== "HEAD"
        ? {
            body: JSON.stringify({
              ...body,
              model: body.model || DEFAULT_MODEL
            })
          }
        : {})
    });

    res.status(response.status);

    const contentType = response.headers.get("content-type");
    if (contentType) res.setHeader("Content-Type", contentType);

    if (response.body) {
      for await (const chunk of response.body) {
        res.write(chunk);
      }
    }

    res.end();
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: error.message });
  }
});

app.listen(PORT, HOST, () => {
  console.log(`OpenCode Agent Bridge running on http://${HOST}:${PORT}`);
});
