# AGENTS.md: Instructions for AI Coding Agents

This file tells AI coding agents (and the humans supervising them) how to work on the **OpenCode Agent Bridge** repository: an OpenAI-compatible local proxy that forwards `/v1/*` requests to an OpenCode server at `/openai/v1`, injecting `Authorization: Bearer <OPENCODE_API_KEY>` and `x-opencode-session` headers.

## Project summary

| Field | Value |
| --- | --- |
| Runtime | Node.js 18+, Express 5 |
| Install | `npm install` |
| Run | `npm start` |
| Default address | `http://127.0.0.1:8787` |
| Health check | `GET /health` → `{"status":"ok","service":"OpenCode Agent Bridge"}` |
| Proxy rule | `/v1/*` → OpenCode `/openai/v1/*` |
| Client auth | `Authorization: Bearer <PROXY_API_KEY>` |
| Upstream auth | `Authorization: Bearer <OPENCODE_API_KEY>` (injected by the bridge) |
| Session mapping | Client session/conversation ID → `x-opencode-session` |
| Default model (code) | `deepseek-v4.1-flash` |

## Setup (for agents helping a user run this project)

1. Confirm Node.js 18+: `node --version`
2. Install dependencies: `npm install`
3. Copy the example config: `cp .env.example .env`
4. Ask the user to fill in the secret values in `.env` themselves. **Never ask the user to paste real API keys into chat, and never print real secret values back.**
5. Start the bridge: `npm start`
6. Verify:
   - `curl -sS http://127.0.0.1:8787/health`
   - `curl -sS -H "Authorization: Bearer YOUR_PROXY_API_KEY" http://127.0.0.1:8787/v1/models`
7. If the client needs HTTPS (for example Cursor Agent), follow the Cloudflare Tunnel section in `README.md`.
8. For AnythingLLM, use Settings, then AI Providers, then LLM, select Generic OpenAI, set Base URL to the bridge `/v1` URL and API Key to `PROXY_API_KEY`. If AnythingLLM runs in Docker, do not use `127.0.0.1` for the bridge, because that address points to the AnythingLLM container.

## Configuration reference

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Listen port (default `8787`) |
| `HOST` | No | Bind address (default `127.0.0.1`) |
| `OPENCODE_API_KEY` | Yes | Upstream OpenCode API key |
| `OPENCODE_BASE_URL` | Yes | OpenCode server base URL |
| `PROXY_API_KEY` | Recommended | Key clients must send to the bridge |
| `DEFAULT_MODEL` | No | Fallback model when the client omits `model` |

## Hard rules: do not break these

- **Never commit `.env`.** It contains real secrets. The same applies to the internal `.superpowers/` directory.
- **Never hardcode API keys** in source code, tests, docs, or examples. Use `REPLACE_ME_*` placeholders in examples.
- **Keep `HOST=127.0.0.1` as the default.** Public exposure must go through Cloudflare Tunnel with a strong `PROXY_API_KEY`, not by binding to a public interface.
- **Clients must never receive `OPENCODE_API_KEY`.** Client-facing auth is `PROXY_API_KEY` only.
- **Preserve the proxy contract:** `/v1/*` forwards to `/openai/v1/*`, `Authorization` and `x-opencode-session` are injected upstream, and `GET /health` stays a simple liveness check.
- **Keep Node.js 18+ / Express 5 compatibility.** Do not add dependencies that require a newer runtime without updating `README.md`.

## When you change behavior, also update

- `README.md`: Quick Start, Configuration table, API Reference, and FAQ must stay accurate.
- `llms.txt`: the machine-readable summary for LLM crawlers.
- This file (`AGENTS.md`): update it if setup steps, commands, or rules change.

## Verification checklist before finishing a change

- [ ] `npm install` succeeds on Node.js 18+
- [ ] `npm start` boots with a valid `.env`
- [ ] `GET /health` returns `{"status":"ok","service":"OpenCode Agent Bridge"}`
- [ ] `GET /v1/models` works with `PROXY_API_KEY` and fails without valid auth
- [ ] No real secrets appear in code, docs, or git history
- [ ] `README.md` and `llms.txt` still match the actual behavior
