import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const SOURCE_URL = "https://sscasn.bkn.go.id/daftar-formasi/";
const PORTAL_URL = "https://sscasn.bkn.go.id/";
const API_FORMASI = "https://api-rekrutmen.bkn.go.id/portal/api/spf";
const API_TAHAPAN = "https://api-rekrutmen.bkn.go.id/portal/api/tahapan";
const RSS_BERITA =
  "https://news.google.com/rss/search?q=SSCASN+BKN+2026&hl=id&gl=ID&ceid=ID:id";

const HEADERS = {
  Accept: "application/json",
  "User-Agent": "sscasn-formasi-explorer-updater/1.0",
};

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
        return;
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
}

async function updateFormasi(dataDir) {
  const res = await fetch(API_FORMASI, { headers: HEADERS });
  if (!res.ok) throw new Error(`Formasi API HTTP ${res.status}`);

  const raw = await res.json();
  const rows = Array.isArray(raw.data) ? raw.data : [];
  if (rows.length === 0) {
    throw new Error("Formasi API returned 0 records; aborting.");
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

  writeIfChanged(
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
  const res = await fetch(API_TAHAPAN, { headers: HEADERS });
  if (!res.ok) throw new Error(`Tahapan API HTTP ${res.status}`);
  const raw = await res.json();
  const rows = Array.isArray(raw.data) ? raw.data : [];
  if (rows.length === 0) return;

  writeIfChanged(dataDir, "tahapan", "SSCASN_TAHAPAN", rows, {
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
  try {
    const res = await fetch(RSS_BERITA, {
      headers: { "User-Agent": HEADERS["User-Agent"] },
    });
    if (!res.ok) return;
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
    if (items.length > 0) {
      writeIfChanged(dataDir, "berita", "SSCASN_BERITA", items, {
        source: RSS_BERITA,
        total: items.length,
        data: items,
      });
    }
  } catch (err) {
    console.warn("Skipping RSS berita update:", err.message);
  }
}

async function main() {
  const dataDir = path.resolve("data");
  fs.mkdirSync(dataDir, { recursive: true });
  await updateFormasi(dataDir);
  await updateTahapan(dataDir);
  await updateBerita(dataDir);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
