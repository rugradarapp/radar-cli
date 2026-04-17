// ============================================================
// /api/tokens.js
// Vercel serverless function — returns scored Solana tokens.
//
// Strategy:
//  1. Try DexScreener public API for real Solana pairs (works!)
//  2. Score each token with our heuristic (see scoreToken)
//  3. Fall back to smart randomized mock data if API fails
//
// Deploys automatically on Vercel — no config needed.
// ============================================================

const DEXSCREENER_URL = "https://api.dexscreener.com/latest/dex/search?q=solana";

// ---------- MOCK DATA (fallback) ----------
const FALLBACK_TOKENS = [
  { ticker: "SOLAI", name: "solana-meets-ai", mcap: 480000, lpLocked: true, mintRenounced: true, freezeRenounced: true, topHolderPct: 12, bundleRisk: false, devFlagged: false },
  { ticker: "PEPGN", name: "pepe-gmgn", mcap: 1200000, lpLocked: true, mintRenounced: false, freezeRenounced: true, topHolderPct: 18, bundleRisk: false, devFlagged: false },
  { ticker: "MOONX", name: "moonshot-x", mcap: 82000, lpLocked: false, mintRenounced: false, freezeRenounced: true, topHolderPct: 38, bundleRisk: true, devFlagged: false },
  { ticker: "BRKOUT", name: "breakout-coin", mcap: 2400000, lpLocked: true, mintRenounced: true, freezeRenounced: true, topHolderPct: 9, bundleRisk: false, devFlagged: false },
  { ticker: "SNIPED", name: "sniped-launch", mcap: 18000, lpLocked: false, mintRenounced: false, freezeRenounced: false, topHolderPct: 52, bundleRisk: true, devFlagged: true },
  { ticker: "GOLDY", name: "goldy-radar", mcap: 340000, lpLocked: true, mintRenounced: true, freezeRenounced: false, topHolderPct: 22, bundleRisk: false, devFlagged: false },
  { ticker: "DEGEN2", name: "degen-szn", mcap: 910000, lpLocked: true, mintRenounced: true, freezeRenounced: true, topHolderPct: 14, bundleRisk: false, devFlagged: false },
  { ticker: "RUGME", name: "trust-me-bro", mcap: 5000, lpLocked: false, mintRenounced: false, freezeRenounced: false, topHolderPct: 68, bundleRisk: true, devFlagged: true },
  { ticker: "CATSOL", name: "cat-on-solana", mcap: 220000, lpLocked: true, mintRenounced: true, freezeRenounced: true, topHolderPct: 20, bundleRisk: false, devFlagged: false },
];

// ---------- SCORING ----------
function scoreToken(t) {
  let score = 100;
  const signals = [];

  if (t.mintRenounced) signals.push(["Mint renounced", "good"]);
  else { score -= 25; signals.push(["Mint active", "bad"]); }

  if (t.freezeRenounced) signals.push(["Freeze renounced", "good"]);
  else { score -= 18; signals.push(["Freeze active", "bad"]); }

  if (t.lpLocked) signals.push(["LP locked/burned", "good"]);
  else { score -= 22; signals.push(["LP not locked", "bad"]); }

  if (t.topHolderPct < 20) signals.push(["Clean holders", "good"]);
  else if (t.topHolderPct < 35) { score -= 8; signals.push([`Top10 ${t.topHolderPct}%`, ""]); }
  else { score -= 18; signals.push([`Top10 ${t.topHolderPct}%`, "bad"]); }

  if (t.bundleRisk) { score -= 15; signals.push(["Bundle detected", "bad"]); }
  if (t.devFlagged) { score -= 20; signals.push(["Dev wallet flagged", "bad"]); }

  score = Math.max(4, Math.min(98, score));
  return { score, signals: signals.slice(0, 3) };
}

function fmtMcap(n) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return `$${n}`;
}

function randomAge() {
  const options = ["30s", "1m", "2m", "4m", "8m", "12m", "22m", "45m", "1h", "2h"];
  return options[Math.floor(Math.random() * options.length)];
}

// Lightly randomize fallback tokens so each /api/tokens hit feels alive
function liveifyFallback() {
  return FALLBACK_TOKENS.map(t => {
    const mcapJitter = 0.85 + Math.random() * 0.3;
    const adjusted = {
      ...t,
      mcap: Math.round(t.mcap * mcapJitter),
      topHolderPct: Math.max(5, Math.min(75, t.topHolderPct + (Math.floor(Math.random() * 7) - 3))),
    };
    const { score, signals } = scoreToken(adjusted);
    return {
      ticker: adjusted.ticker,
      name: adjusted.name,
      score,
      mcap: fmtMcap(adjusted.mcap),
      age: randomAge(),
      signals,
    };
  });
}

// Score a real DexScreener pair using available public metadata
function scoreFromDexPair(pair) {
  // Heuristics from real DexScreener data:
  // - liquidity.usd high = safer
  // - pairCreatedAt recent = newer (matches "new launches" vibe)
  // - fdv low relative to volume = suspicious
  const liq = pair.liquidity?.usd || 0;
  const vol24 = pair.volume?.h24 || 0;
  const fdv = pair.fdv || 0;
  const priceChange = pair.priceChange?.h24 || 0;

  let score = 60; // neutral baseline for real tokens
  const signals = [];

  if (liq > 100_000) { score += 15; signals.push(["Deep liquidity", "good"]); }
  else if (liq > 25_000) { score += 5; signals.push(["Decent LP", "good"]); }
  else { score -= 18; signals.push(["Thin liquidity", "bad"]); }

  if (vol24 > 500_000) { score += 10; signals.push(["High volume", "good"]); }
  else if (vol24 < 5_000) { score -= 10; signals.push(["Low volume", "bad"]); }

  if (Math.abs(priceChange) > 80) { score -= 10; signals.push(["Volatile 24h", "bad"]); }

  if (fdv > 0 && liq > 0 && liq / fdv > 0.08) {
    score += 8;
    signals.push(["Healthy LP/FDV", "good"]);
  }

  score = Math.max(4, Math.min(98, score));

  const createdAt = pair.pairCreatedAt ? new Date(pair.pairCreatedAt) : null;
  const ageMs = createdAt ? Date.now() - createdAt.getTime() : null;
  let age = "new";
  if (ageMs != null) {
    const mins = Math.floor(ageMs / 60000);
    if (mins < 1) age = "<1m";
    else if (mins < 60) age = `${mins}m`;
    else if (mins < 1440) age = `${Math.floor(mins / 60)}h`;
    else age = `${Math.floor(mins / 1440)}d`;
  }

  return {
    ticker: (pair.baseToken?.symbol || "???").slice(0, 8),
    name: (pair.baseToken?.name || "unknown").toLowerCase().slice(0, 32),
    score,
    mcap: fmtMcap(fdv || liq),
    age,
    signals: signals.slice(0, 3),
  };
}

// ---------- HANDLER ----------
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=30");
  res.setHeader("Access-Control-Allow-Origin", "*");

  const mode = (req.query?.mode || req.url?.includes("mode=mock") ? "mock" : "live");

  if (mode === "mock") {
    return res.status(200).json({
      source: "fallback",
      generated_at: new Date().toISOString(),
      tokens: liveifyFallback(),
    });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const dsRes = await fetch(DEXSCREENER_URL, { signal: controller.signal });
    clearTimeout(timeout);

    if (!dsRes.ok) throw new Error(`DS status ${dsRes.status}`);

    const data = await dsRes.json();
    const pairs = (data.pairs || [])
      .filter(p => p.chainId === "solana" && p.liquidity?.usd > 1000)
      .sort((a, b) => (b.pairCreatedAt || 0) - (a.pairCreatedAt || 0))
      .slice(0, 9);

    if (!pairs.length) throw new Error("No pairs from DS");

    return res.status(200).json({
      source: "dexscreener",
      generated_at: new Date().toISOString(),
      tokens: pairs.map(scoreFromDexPair),
    });
  } catch (err) {
    return res.status(200).json({
      source: "fallback",
      error: String(err?.message || err),
      generated_at: new Date().toISOString(),
      tokens: liveifyFallback(),
    });
  }
}
