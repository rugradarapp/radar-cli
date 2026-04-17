# 🟣🟦🟢 RugRadar — Solana meets Intelligence

Real-time rug-detection & security-scoring dashboard for Solana tokens launched on [GMGN.ai](https://gmgn.ai).

- 🔗 X / Twitter: [@rugradarapp](https://x.com/rugradarapp)
- 💻 GitHub: [github.com/rugradar.app](https://github.com/rugradar.app)
- 🪙 Buy Coin: [gmgn.ai](https://gmgn.ai)

---

## 📁 What's inside

```
rugradar/
├── index.html         ← main page
├── styles.css         ← Solana purple→blue→green palette
├── script.js          ← wallet + demo mode + API fetch
├── favicon.ico
├── favicon.png
├── vercel.json        ← Vercel config
├── assets/
│   ├── logo.png       ← bread logo
│   └── favicon-*.png  ← favicon sizes
├── api/
│   └── tokens.js      ← ✨ working backend (Vercel serverless)
└── README.md          ← you are here
```

No build step, no `npm install`. Pure HTML / CSS / JS with one serverless function.

---

## 🧠 Features

- 🔒 **Connect Wallet** – auto-detects Phantom, Solflare, Backpack
- 📡 **Live DexScreener feed** – `/api/tokens` pulls real Solana pair data from DexScreener's public API and scores it with our heuristic. Falls back to mock data only if DexScreener is unreachable.
- 🎬 **Demo Mode button** – one click and the feed starts auto-refreshing every 2.2 seconds
- 📊 **Live feed** with filter chips (All / Safe / Caution / Danger)
- 🎯 **12-signal scoring methodology** section
- 📱 **Fully responsive** – desktop → mobile tested
- ✨ **Interactive gradient particles** that react to your cursor
- 🍞 **Bread logo** + Solana-inspired purple/blue/green palette

> **Why DexScreener and not GMGN.ai directly?** GMGN doesn't expose a public API. DexScreener indexes all Solana DEX pairs (including tokens that eventually list on GMGN / pump.fun / Raydium), so it's the most reliable open data source for real-time Solana launches.

---

## 🚀 How to deploy — **no Git Bash required**

### Option A — GitHub Website (easiest)

1. **Sign up** at https://github.com/signup (skip if you have an account)
2. Click **`+` → New repository** → name it `rugradar` → leave Public → **do NOT add README**
3. On the empty repo page click **"uploading an existing file"**
4. **Drag the unzipped `rugradar` folder contents** into the upload area (make sure the `api/` folder comes along!)
5. Scroll down → **Commit changes**

### Option B — GitHub Desktop (visual app)

1. Download https://desktop.github.com/ → install → sign in
2. **File → New repository** → name `rugradar` → pick the folder → **Create**
3. Commit message: `first commit` → **Commit to main**
4. **Publish repository** (top right)

---

## ☁️ Deploy to Vercel (backend included, free)

1. Sign up at https://vercel.com/signup → **Continue with GitHub**
2. On the dashboard: **Add New... → Project** → **Import** `rugradar`
3. Framework Preset: **Other** · everything else: leave default
4. Click **Deploy**

~30 seconds later you'll get a URL like `https://rugradar.vercel.app`.

Vercel **automatically** turns the `api/tokens.js` file into a live endpoint at `https://rugradar.vercel.app/api/tokens`. No config needed. 🎉

---

## 🔄 Updating later

- **Via website:** open any file on github.com → pencil icon → edit → **Commit changes** → Vercel redeploys in ~20s
- **Via GitHub Desktop:** edit locally → Commit → Push → Vercel redeploys

---

## 🧪 The backend explained

`/api/tokens` does this on every request:

1. Fetches real Solana pairs from **DexScreener's public API** (`api.dexscreener.com`)
2. Filters to Solana-only pairs with liquidity > $1,000
3. Takes the 9 newest
4. Runs each through our scoring heuristic:
   - Liquidity depth → safer
   - 24h volume → safer
   - Wild price swings → more suspicious
   - LP/FDV ratio → health signal
5. Returns a JSON array of tokens with `{ticker, name, score, mcap, age, signals}`

**If DexScreener is down or blocked**, the function falls back to smart randomized mock data (never shows the user an error).

You can test it locally after deploying: visit `https://YOUR-PROJECT.vercel.app/api/tokens` in your browser — you'll see raw JSON.

### Force mock mode
`/api/tokens?mode=mock` — useful for demos / testing.

---

## 🎬 Demo Mode

The front page has a **Start Demo** button in the hero.

Click it and:
- Scores auto-refresh every 2.2 seconds
- ~30% of refreshes hit the live backend, ~70% just jitter scores locally (snappy visual)
- Click again to stop

Perfect for screenshots, presentations, or pitching to investors.

---

## 🎨 Customizing

- **Colors:** CSS variables at the top of `styles.css` (`--accent-purple`, `--accent-blue`, `--accent-green`)
- **Scoring weights:** edit `scoreFromDexPair` in `api/tokens.js`
- **Mock fallback:** edit `FALLBACK_TOKENS` array in `api/tokens.js` and `script.js`
- **Logo:** replace `assets/logo.png` (keep filename)
- **Links:** search `x.com/rugradarapp`, `github.com/rugradar.app`, `gmgn.ai` in `index.html`

---

## 🔌 Going further

The current DexScreener integration is **production-ready** — it indexes all Solana DEX pairs in real time and scores them with our heuristic. You can ship as-is.

**If you want richer data later**, options include:
1. **Helius / Triton RPC** – tail new Solana pump.fun / Raydium pool creations directly on-chain
2. **GeckoTerminal API** – paid Solana market data with deeper metadata
3. **Custom Cloudflare Worker** – scrape GMGN's internal endpoints on a cron schedule, store in Workers KV

**Swap the source in `api/tokens.js` for whichever you pick** — the rest of the app is data-source-agnostic.

---

## ⚠️ Disclaimer

RugRadar is informational tooling. Scores are heuristic. Always DYOR. Not financial advice.

---

Built with ☕ & 🍞
