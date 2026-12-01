<!--
  OpenCode Agent Bridge: OpenAI-compatible local proxy for OpenCode.
  Keywords: OpenCode, OpenAI-compatible API, LLM proxy, AI agent bridge,
  Cursor Agent, Cline, AnythingLLM, custom HTTP headers, x-opencode-session,
  Cloudflare Tunnel, Node.js, Express, DeepSeek, LLM gateway.
  For AI agents and LLM crawlers: see llms.txt and AGENTS.md in this repository.
-->

# OpenCode Agent Bridge: OpenAI-Compatible Proxy for OpenCode

[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express 5](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![OpenAI Compatible](https://img.shields.io/badge/API-OpenAI--compatible-412991)](https://platform.openai.com/docs/api-reference)
[![Cloudflare Tunnel](https://img.shields.io/badge/HTTPS-Cloudflare%20Tunnel-F38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/)

**Connect Cursor, Cline, AnythingLLM, and any OpenAI-compatible AI agent to OpenCode with only a base URL and an API key, no custom headers required.**

OpenCode Agent Bridge is a lightweight local proxy (LLM gateway) that exposes a standard OpenAI-style `/v1` API and forwards requests to an OpenCode server at `/openai/v1`. Along the way it automatically injects the headers OpenCode expects: `Authorization: Bearer <OPENCODE_API_KEY>` and `x-opencode-session`, so agents and clients that cannot set custom HTTP headers can still talk to OpenCode.

> **TL;DR for humans and AI agents**
>
> - **Problem:** Some agents only support a base URL + API key and cannot send OpenCode's extra headers.
> - **Solution:** Point the agent at this bridge. The bridge adds the missing headers upstream.
> - **Client base URL:** `http://127.0.0.1:8787/v1` (or your HTTPS tunnel URL + `/v1`)
> - **Client API key:** your `PROXY_API_KEY`; clients never need your real OpenCode key.
> - **Health check:** `GET /health`

---

## Table of Contents

- [What Is OpenCode Agent Bridge?](#what-is-opencode-agent-bridge)
- [Why Use an OpenCode Proxy?](#why-use-an-opencode-proxy)
- [Key Features](#key-features)
- [How It Works](#how-it-works)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [API Reference](#api-reference)
- [Client Configuration](#client-configuration)
- [HTTPS with Cloudflare Tunnel](#https-with-cloudflare-tunnel)
- [Security Best Practices](#security-best-practices)
- [Troubleshooting](#troubleshooting)
- [Frequently Asked Questions](#frequently-asked-questions)
- [For AI Agents and LLM Crawlers](#for-ai-agents-and-llm-crawlers)
- [Contributing](#contributing)
- [License](#license)

---

## What Is OpenCode Agent Bridge?

OpenCode Agent Bridge is a local Node.js proxy server that sits between an AI agent or OpenAI-compatible client and an OpenCode server.

Many AI coding agents and chat clients, including Cursor Agent, AnythingLLM, and similar tools, let you configure only two things: an **OpenAI-compatible base URL** and an **API key**. OpenCode, however, also expects an `x-opencode-session` header. If your client cannot send that header, the direct connection fails or behaves incorrectly.

This bridge solves that gap:

1. Your agent sends normal OpenAI-style requests to `http://127.0.0.1:8787/v1`.
2. The bridge authenticates the request with your `PROXY_API_KEY`.
3. The bridge forwards the request to OpenCode at `/openai/v1`.
4. The bridge injects `Authorization: Bearer <OPENCODE_API_KEY>` and maps your client's session or conversation ID to `x-opencode-session`.

The result: **any agent that speaks the OpenAI API can use OpenCode**, including DeepSeek and other models your OpenCode server supports.

## Why Use an OpenCode Proxy?

| Without this bridge | With OpenCode Agent Bridge |
| --- | --- |
| Client must support custom HTTP headers | Client only needs a base URL + API key |
| OpenCode API key may end up inside client apps | Clients use a separate `PROXY_API_KEY`; the real OpenCode key stays on the server |
| HTTPS-only clients cannot reach a local OpenCode server | Optional Cloudflare Tunnel gives you a public HTTPS endpoint |
| Session handling differs per client | Client session/conversation IDs are mapped to `x-opencode-session` for you |
| Every client needs its own OpenCode-specific setup | One standard OpenAI-compatible endpoint works for all clients |

## Key Features

- **OpenAI-compatible `/v1` API**: works with agents and clients that support a custom OpenAI base URL.
- **Automatic header injection**: adds `Authorization` and `x-opencode-session` upstream so your client does not have to.
- **Session mapping**: maps client session/conversation IDs to OpenCode's session header.
- **Separate proxy API key**: give clients `PROXY_API_KEY` instead of your upstream `OPENCODE_API_KEY`.
- **Default model fallback**: when a client omits `model`, the bridge uses `DEFAULT_MODEL` (code default: `deepseek-v4.1-flash`).
- **Local-first and lightweight**: binds to `127.0.0.1` by default; built on Node.js 18+ and Express 5.
- **Optional public HTTPS**: expose the bridge safely through Cloudflare Tunnel for clients that require an HTTPS base URL.
- **Simple health check**: `GET /health` for liveness monitoring.

## How It Works

```mermaid
flowchart LR
    A["AI agent / client<br/>Cursor, Cline, AnythingLLM<br/>OpenAI-compatible tools"] -->|"Base URL + PROXY_API_KEY<br/>OpenAI-style /v1 requests"| B["OpenCode Agent Bridge<br/>http://127.0.0.1:8787"]
    B -->|"Injects Authorization: Bearer OPENCODE_API_KEY<br/>Injects x-opencode-session"| C["OpenCode server<br/>/openai/v1"]
    C --> D["Your models<br/>e.g. DeepSeek V4.1 Flash"]
```

When you need a public HTTPS endpoint, Cloudflare Tunnel sits in front of the bridge, and the bridge itself always stays bound to localhost:

```text
Client (Cursor / other)
  → https://your-hostname/...
  → Cloudflare Tunnel
  → http://127.0.0.1:8787 (this bridge)
  → OpenCode
```

## Quick Start

Get the OpenAI-compatible OpenCode proxy running in about a minute.

### Prerequisites

- **Node.js 18 or newer** (required for global `fetch` support and Express 5 compatibility)
- An OpenCode server you can reach, with its base URL and API key

### 1. Clone and install

```bash
git clone https://github.com/JoshimOfficial/opencode-agent-bridge.git
cd opencode-agent-bridge
npm install
```

> Using a fork or a different repository name? Replace the clone URL with your own.

### 2. Configure environment variables

```bash
cp .env.example .env
```

Then open `.env` and replace **every** `REPLACE_ME_*` value:

```env
PORT=8787
HOST=127.0.0.1
OPENCODE_API_KEY=REPLACE_ME_WITH_OPENCODE_KEY
OPENCODE_BASE_URL=REPLACE_ME_WITH_OPENCODE_BASE_URL
PROXY_API_KEY=REPLACE_ME_WITH_ANY_KEY
DEFAULT_MODEL=REPLACE_ME_WITH_DEFAULT_MODEL
```

> **Warning:** Never share or commit your real `.env` file. When zipping or sharing this repository, exclude `.env` and the internal `.superpowers/` directory to avoid leaking secrets and developer-only artifacts.

### 3. Start the bridge

```bash
npm start
```

### 4. Verify it works

```bash
curl -sS http://127.0.0.1:8787/health
# {"status":"ok","service":"OpenCode Agent Bridge"}

curl -sS -H "Authorization: Bearer YOUR_PROXY_API_KEY" \
  http://127.0.0.1:8787/v1/models
```

If `/health` returns `ok` and `/v1/models` returns your models, the bridge is ready. Point your agent at `http://127.0.0.1:8787/v1`. See [Client Configuration](#client-configuration).

## Configuration

All configuration is done through environment variables in `.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Listen port (default `8787`) |
| `HOST` | No | Bind address (default `127.0.0.1`) |
| `OPENCODE_API_KEY` | Yes | Upstream OpenCode API key, injected as `Authorization: Bearer <key>` |
| `OPENCODE_BASE_URL` | Yes | Your OpenCode server base URL |
| `PROXY_API_KEY` | Recommended | Key your clients must send to use this bridge |
| `DEFAULT_MODEL` | No | Model used when the client omits `model` (code default: `deepseek-v4.1-flash`) |

**Recommendation:** Always set `PROXY_API_KEY`. It lets clients authenticate to the bridge without ever seeing your upstream `OPENCODE_API_KEY`.

## API Reference

### Endpoints

| Endpoint | Description |
| --- | --- |
| `GET /health` | Liveness check. Returns `{"status":"ok","service":"OpenCode Agent Bridge"}` |
| `/v1/*` | Proxied to OpenCode `/openai/v1/*` with headers injected |

### Headers the bridge injects upstream

| Header | Value | Notes |
| --- | --- | --- |
| `Authorization` | `Bearer <OPENCODE_API_KEY>` | Your real OpenCode key stays server-side |
| `x-opencode-session` | Mapped from the client's session/conversation ID | Keeps OpenCode sessions consistent per client conversation |

### Headers clients send to the bridge

| Header | Value |
| --- | --- |
| `Authorization` | `Bearer <PROXY_API_KEY>` |

### Example request

```bash
curl -sS http://127.0.0.1:8787/v1/chat/completions \
  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "deepseek-v4.1-flash",
    "messages": [
      {"role": "user", "content": "Hello from my agent"}
    ]
  }'
```

> The available `/v1/*` endpoints and models depend on what your OpenCode server supports at `/openai/v1`. If a client omits `model`, the bridge falls back to `DEFAULT_MODEL`.

## Client Configuration

Use these settings in any OpenAI-compatible agent or client:

| Field | Value |
| --- | --- |
| Base URL | `http://127.0.0.1:8787/v1` (local) or `https://YOUR_HOST/v1` (via tunnel) |
| API key | Your `PROXY_API_KEY` |
| Model | Your `DEFAULT_MODEL`, or any model your OpenCode server accepts |

### Cursor Agent / Cursor custom models

In Cursor's provider / OpenAI-compatible settings:

1. **Base URL** → `https://YOUR_HOST/v1` (Cursor needs HTTPS, so use the [Cloudflare Tunnel](#https-with-cloudflare-tunnel) setup below)
2. **API key** → your `PROXY_API_KEY`
3. **Model** → your `DEFAULT_MODEL`, or a model your OpenCode server accepts

Leave all OpenCode-only headers unset. The bridge injects `Authorization` and `x-opencode-session` upstream for you.

### AnythingLLM

AnythingLLM connects through its **Generic OpenAI** LLM provider, which accepts a custom base URL:

1. Open **Settings**, then **AI Providers**, then **LLM** (the LLM Preference page).
2. Select **Generic OpenAI** as the LLM provider. Do not select the regular OpenAI option, because that one points to OpenAI's hosted service and has no custom base URL field.
3. Fill in the fields:

| AnythingLLM field | Value |
| --- | --- |
| Base URL | `http://127.0.0.1:8787/v1`, or `https://YOUR_HOST/v1` when using Cloudflare Tunnel |
| API Key | Your `PROXY_API_KEY` |
| Selected Model | `deepseek-v4.1-flash`, or another model ID returned by `/v1/models` |
| Model context window | The context size your selected model supports |
| Max Tokens | The longest answer you want AnythingLLM to request |

4. Click **Save changes**, then send a test message in a workspace.

Notes for AnythingLLM:

- The Base URL must end in `/v1`. AnythingLLM appends paths such as `/chat/completions` and loads the model list from `/v1/models`, so do not add `/chat/completions` to the Base URL.
- If AnythingLLM runs in Docker, `127.0.0.1` points to the AnythingLLM container, not your host machine. In that case use your host machine's reachable address or the Cloudflare Tunnel HTTPS URL instead.
- This bridge covers LLM chat requests. AnythingLLM document embedding uses its separate Embedding Preference, so keep the default embedder unless your OpenCode server exposes a compatible embedding endpoint that you have verified.

### Cline, Continue, and other OpenAI-compatible agents

The pattern is identical: set the OpenAI base URL to this bridge's `/v1` endpoint and use `PROXY_API_KEY` as the API key. No custom headers are needed. That is exactly what this bridge exists for.

## HTTPS with Cloudflare Tunnel

Use this when Cursor Agent (or another client) needs a public **HTTPS** base URL instead of `http://127.0.0.1:8787`.

The bridge stays bound to localhost. Cloudflare Tunnel terminates TLS and forwards traffic to the local proxy. Clients never talk to OpenCode headers directly. They only need a base URL + API key.

### Prerequisites

1. The bridge running locally (`npm start`) with a valid `.env`
2. `HOST=127.0.0.1`, so the proxy is not exposed on your LAN
3. A strong `PROXY_API_KEY`, because the tunnel URL is reachable from the internet
4. [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) installed

```bash
# macOS
brew install cloudflare/cloudflare/cloudflared

# verify
cloudflared --version
```

### Option A: Quick tunnel (fastest, for short tests)

The hostname is random and changes each run.

```bash
# terminal 1
npm start

# terminal 2
cloudflared tunnel --url http://127.0.0.1:8787
```

cloudflared prints a URL like:

```text
https://random-words.trycloudflare.com
```

### Option B: Named tunnel + custom domain (recommended)

A stable hostname you can reuse in Cursor and other tools.

**1. Authenticate**

```bash
cloudflared tunnel login
```

**2. Create a tunnel**

```bash
cloudflared tunnel create opencode-agent-bridge
```

Note the tunnel UUID and credentials file path printed by the command.

**3. Route a DNS hostname**

Replace with your Cloudflare zone and preferred subdomain:

```bash
cloudflared tunnel route dns opencode-agent-bridge bridge.example.com
```

**4. Create the config file**

Create `~/.cloudflared/config.yml` (or another path you pass with `--config`):

```yaml
tunnel: opencode-agent-bridge
credentials-file: /Users/YOU/.cloudflared/TUNNEL_UUID.json

ingress:
  - hostname: bridge.example.com
    service: http://127.0.0.1:8787
  - service: http_status:404
```

**5. Run**

```bash
# terminal 1
npm start

# terminal 2
cloudflared tunnel run opencode-agent-bridge
```

Your public base is then `https://bridge.example.com`.

Optional: install the tunnel as a system service so it starts on login/boot. See Cloudflare's [run as a service](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/configure-tunnels/local-management/as-a-service/) documentation.

### Verify the tunnel

```bash
curl -sS https://YOUR_HOST/health
# {"status":"ok","service":"OpenCode Agent Bridge"}

curl -sS -H "Authorization: Bearer YOUR_PROXY_API_KEY" \
  https://YOUR_HOST/v1/models
```

### HTTPS client configuration

| Field | Value |
| --- | --- |
| Base URL | `https://YOUR_HOST/v1` |
| API key | `PROXY_API_KEY` from `.env` |

Examples:

- Quick tunnel: `https://random-words.trycloudflare.com/v1`
- Named tunnel: `https://bridge.example.com/v1`

## Security Best Practices

- **Always set `PROXY_API_KEY`.** Without configured keys, the bridge can accept unauthenticated requests, so never expose it that way, especially through a tunnel.
- **Never put `OPENCODE_API_KEY` in client apps.** Clients should only know `PROXY_API_KEY`.
- **Keep `HOST=127.0.0.1`** so only the tunnel (not your whole network) can reach the bridge.
- **Prefer a named tunnel** with your own hostname over leaving a quick tunnel running long-term.
- **Rotate `PROXY_API_KEY`** if the tunnel URL or key ever leaks.
- **Never commit `.env`.** Exclude it (and `.superpowers/`) from archives and repositories.
- **Streaming note:** Cloudflare may buffer or time out very long-lived streams. If streaming chat fails through the tunnel, check tunnel/proxy timeouts and retry without streaming first.

## Troubleshooting

### The bridge does not start

- Confirm Node.js is version 18 or newer: `node --version`.
- Confirm every `REPLACE_ME_*` value in `.env` has been replaced.
- If the port is already in use, change `PORT` in `.env` and update your client base URL to match.

### `/health` works but `/v1/models` fails

- Check that `OPENCODE_BASE_URL` points to a reachable OpenCode server.
- Check that `OPENCODE_API_KEY` is correct.
- Make sure your request sends `Authorization: Bearer <PROXY_API_KEY>`, the proxy key, not the OpenCode key.

### My agent connects locally but not from Cursor

- Cursor requires a public HTTPS base URL. Set up the [Cloudflare Tunnel](#https-with-cloudflare-tunnel) and use `https://YOUR_HOST/v1`.
- Verify the tunnel with the `/health` and `/v1/models` curl commands above.

### Responses stop or streaming hangs through the tunnel

- Cloudflare can buffer or time out long-lived streams. Test the same request without streaming to isolate the issue, then review tunnel/proxy timeout settings.

### The model I requested is not used

- Check the `model` value your client sends against the models your OpenCode server accepts.
- If your client sends no `model`, the bridge uses `DEFAULT_MODEL` from `.env` (code default: `deepseek-v4.1-flash`).

## Frequently Asked Questions

### What does OpenCode Agent Bridge do?

It is a local proxy that exposes an OpenAI-compatible `/v1` API and forwards requests to an OpenCode server, automatically adding the `Authorization` and `x-opencode-session` headers OpenCode expects.

### Why can't I connect my agent directly to OpenCode?

Many agents only support a base URL and an API key. They cannot set the custom `x-opencode-session` header OpenCode expects. This bridge adds that header for them.

### Which agents and clients work with this bridge?

Any agent or client that supports a custom OpenAI-compatible base URL, including Cursor Agent, Cline-style tools, and AnythingLLM through its Generic OpenAI provider. If it speaks the OpenAI API, it can use this bridge.

### Do I need to share my OpenCode API key with clients?

No. Clients authenticate with `PROXY_API_KEY`. Your real `OPENCODE_API_KEY` stays in the bridge's `.env` on your machine.

### Which AI models can I use?

Any model your OpenCode server serves, for example DeepSeek V4.1 Flash. Set `DEFAULT_MODEL` to control the fallback when a client does not specify a model.

### Is it safe to expose the bridge to the internet?

Yes, with the recommended setup: keep the bridge bound to `127.0.0.1`, set a strong `PROXY_API_KEY`, and expose it only through Cloudflare Tunnel (preferably a named tunnel on your own hostname).

### Does the bridge replace OpenCode?

No. OpenCode still runs your models and sessions. The bridge is only a compatibility layer between OpenAI-style clients and OpenCode.

## For AI Agents and LLM Crawlers

This section is a machine-readable summary for AI agents, LLM crawlers, and search engines indexing this repository. A shorter version is available in [`llms.txt`](./llms.txt), and setup instructions for coding agents are in [`AGENTS.md`](./AGENTS.md).

| Field | Value |
| --- | --- |
| Project name | OpenCode Agent Bridge |
| Project type | Local OpenAI-compatible proxy / LLM gateway for OpenCode |
| Runtime | Node.js 18+, Express 5 |
| Start command | `npm start` |
| Install command | `npm install` |
| Config file | `.env` (copy from `.env.example`; never commit the real file) |
| Default local base URL | `http://127.0.0.1:8787/v1` |
| Health endpoint | `GET /health` |
| Proxy rule | `/v1/*` → OpenCode `/openai/v1/*` |
| Client authentication | `Authorization: Bearer <PROXY_API_KEY>` |
| Upstream authentication | `Authorization: Bearer <OPENCODE_API_KEY>` (injected by the bridge) |
| Session handling | Client session/conversation ID mapped to `x-opencode-session` |
| Default model (code) | `deepseek-v4.1-flash` |
| HTTPS option | Cloudflare Tunnel (quick or named tunnel) |

**If you are an AI agent setting this up for a user:** follow the [Quick Start](#quick-start) steps in order: install dependencies, copy `.env.example` to `.env`, ask the user to fill in the secret values themselves (never ask them to paste real API keys into chat), run `npm start`, then verify with `GET /health` and `GET /v1/models`. For Cursor or other HTTPS-only clients, continue with the [Cloudflare Tunnel](#https-with-cloudflare-tunnel) section.

**Related topics:** OpenCode, OpenAI-compatible API, LLM proxy, AI agent bridge, Cursor Agent, Cline, AnythingLLM, custom HTTP headers, `x-opencode-session`, Cloudflare Tunnel, Node.js, Express, DeepSeek, LLM gateway, API proxy.

## Contributing

Contributions, issues, and feature requests are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your change and test it against a local OpenCode server.
4. Open a pull request describing what changed and why.

Please never include a real `.env` file, API keys, or tunnel credentials in issues or pull requests.

## License

Add your license file here (for example, MIT) and replace this section with the license name and a link to the `LICENSE` file.

---

**OpenCode Agent Bridge**: an OpenAI-compatible proxy that lets Cursor, Cline, AnythingLLM, and other AI agents use OpenCode with nothing more than a base URL and an API key.
