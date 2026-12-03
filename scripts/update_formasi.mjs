import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const SOURCE_URL = "https://sscasn.bkn.go.id/daftar-formasi/";
const PORTAL_URL = "https://sscasn.bkn.go.id/";
const API_EVENT = "https://api-rekrutmen.bkn.go.id/portal/api/event";
const API_FORMASI = "https://api-rekrutmen.bkn.go.id/portal/api/spf";
const API_TAHAPAN = "https://api-rekrutmen.bkn.go.id/portal/api/tahapan";
const RSS_BERITA =
  "https://news.google.com/rss/search?q=SSCASN+BKN+2026&hl=id&gl=ID&ceid=ID:id";

const HEADERS = {
  Accept: "application/json, text/plain, */*",
  Origin: "https://sscasn.bkn.go.id",
  Referer: "https://sscasn.bkn.go.id/",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithRetry(url, options, maxAttempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, options);
      if (res.ok) return res;
      lastError = new Error(`HTTP ${res.status}`);
      if (res.status < 500 || attempt === maxAttempts) {
        throw lastError;
      }
    } catch (err) {
      lastError = err;
      if (attempt === maxAttempts) throw lastError;
    }
    const delayMs = 3000 * 2 ** (attempt - 1);
    console.warn(`[retry ${attempt}/${maxAttempts - 1}] ${url} failed (${lastError.message}), waiting ${delayMs}ms...`);
    await sleep(delayMs);
  }
  throw lastError;
}

function writeIfChanged(dataDir, baseName, globalVar, coreData, meta) {
  const jsonPath = path.join(dataDir, `${baseName}.json`);
  const jsPath = path.join(dataDir, `${baseName}.js`);
  const coreHash = crypto.createHash("sha256").update(JSON.stringify(coreData)).digest("hex");

  if (fs.existsSync(jsonPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
      const prevCore = prev.persyaratan_dict
        ? { dict: prev.persyaratan_dict, data: prev.data }
        : prev.data;
      const prevHash = crypto.createHash("sha256").update(JSON.stringify(prevCore)).digest("hex");
      if (prevHash === coreHash) {
        console.log(`No changes for ${baseName}.json`);
        return "unchanged";
      }
    } catch {
      // Overwrite if unreadable
    }
  }

  const payload = {
    collected_at: new Date().toISOString(),
    ...meta,
  };
  const jsonString = JSON.stringify(payload);
  fs.writeFileSync(jsonPath, jsonString, "utf8");
  fs.writeFileSync(jsPath, `window.${globalVar} = ${jsonString};\n`, "utf8");
  console.log(`Updated ${baseName}.json & ${baseName}.js`);
  return "updated";
}

async function updateFormasi(dataDir) {
  const evRes = await fetchWithRetry(API_EVENT, { headers: HEADERS });
  const evJson = await evRes.json();
  const events = Array.isArray(evJson.data) ? evJson.data : [];
  if (events.length === 0) {
    throw new Error("Event API returned 0 events; keeping existing dataset.");
  }

  const byId = new Map();
  for (const ev of events) {
    if (!ev?.event_id) continue;
    const res = await fetchWithRetry(`${API_FORMASI}/${ev.event_id}`, { headers: HEADERS });
    const raw = await res.json();
    const evRows = Array.isArray(raw.data) ? raw.data : [];
    console.log(`Fetched ${evRows.length} records for event: ${ev.nama_event || ev.event_id}`);
    for (const item of evRows) {
      if (item?.id && !byId.has(item.id)) {
        byId.set(item.id, item);
      }
    }
  }

  const rows = Array.from(byId.values());
  if (rows.length === 0) {
    throw new Error("Formasi API returned 0 records across all events; keeping existing dataset.");
  }

  const dict = {};
  const map = new Map();
  const normalized = rows.map((item) => {
    const ids = [];
    for (const req of item.persyaratan || []) {
      const m = Boolean(req.mandatory);
      const k = `${m ? "1" : "0"}:${req.nama}`;
      if (!map.has(k)) {
        const id = `req_${map.size + 1}`;
        map.set(k, id);
        dict[id] = { nama: req.nama, mandatory: m };
      }
      ids.push(map.get(k));
    }
    const { persyaratan: _omit, ...rest } = item;
    return { ...rest, persyaratan_ids: ids };
  });

  return writeIfChanged(
    dataDir,
    "formasi",
    "SSCASN_FORMASI",
    { dict, data: normalized },
    {
      source: SOURCE_URL,
      api: API_FORMASI,
      total: normalized.length,
      persyaratan_dict: dict,
      data: normalized,
    }
  );
}

async function updateTahapan(dataDir) {
  const res = await fetchWithRetry(API_TAHAPAN, { headers: HEADERS });
  const raw = await res.json();
  const rows = Array.isArray(raw.data) ? raw.data : [];
  if (rows.length === 0) return "empty (skipped)";

  return writeIfChanged(dataDir, "tahapan", "SSCASN_TAHAPAN", rows, {
    source: PORTAL_URL,
    api: API_TAHAPAN,
    total: rows.length,
    data: rows,
  });
}

function decodeXml(str) {
  return String(str || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

async function updateBerita(dataDir) {
  const res = await fetchWithRetry(RSS_BERITA, {
    headers: { "User-Agent": HEADERS["User-Agent"] },
  });
  const xml = await res.text();
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let m;
  while ((m = itemRegex.exec(xml)) !== null && items.length < 8) {
    const block = m[1];
    const title = decodeXml(block.match(/<title>([\s\S]*?)<\/title>/)?.[1]);
    const link = decodeXml(block.match(/<link>([\s\S]*?)<\/link>/)?.[1]);
    const pubDate = decodeXml(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1]);
    const source = decodeXml(block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1]);
    if (title && link) {
      items.push({ title, link, pubDate, source: source || "Berita" });
    }
  }
  if (items.length === 0) return "empty (skipped)";
  return writeIfChanged(dataDir, "berita", "SSCASN_BERITA", items, {
    source: RSS_BERITA,
    total: items.length,
    data: items,
  });
}

async function runFeed(name, fn) {
  try {
    const status = await fn();
    return { name, status };
  } catch (err) {
    console.warn(`[warn] ${name} skipped (${err.message}); existing data preserved.`);
    return { name, status: `skipped (${err.message})` };
  }
}

async function main() {
  const dataDir = path.resolve("data");
  fs.mkdirSync(dataDir, { recursive: true });

  const results = [
    await runFeed("formasi", () => updateFormasi(dataDir)),
    await runFeed("tahapan", () => updateTahapan(dataDir)),
    await runFeed("berita", () => updateBerita(dataDir)),
  ];

  const statusPayload = {
    checked_at: new Date().toISOString(),
    feeds: Object.fromEntries(results.map((r) => [r.name, r.status])),
  };
  const statusStr = JSON.stringify(statusPayload);
  fs.writeFileSync(path.join(dataDir, "status.json"), statusStr, "utf8");
  fs.writeFileSync(
    path.join(dataDir, "status.js"),
    `window.SSCASN_STATUS = ${statusStr};\n`,
    "utf8"
  );

  if (process.env.GITHUB_STEP_SUMMARY) {
    const lines = [
      "### SSCASN Data Sync Summary",
      "| Feed | Status |",
      "| --- | --- |",
      ...results.map((r) => `| ${r.name} | ${r.status} |`),
      "",
    ];
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n"), "utf8");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
