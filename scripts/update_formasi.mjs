import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const SOURCE_URL = "https://sscasn.bkn.go.id/daftar-formasi/";
const API_URL = "https://api-rekrutmen.bkn.go.id/portal/api/spf";

async function main() {
  const res = await fetch(API_URL, {
    headers: {
      Accept: "application/json",
      "User-Agent": "sscasn-formasi-explorer-updater/1.0",
    },
  });
  if (!res.ok) {
    throw new Error(`SSCASN API returned HTTP ${res.status}`);
  }

  const raw = await res.json();
  const rows = Array.isArray(raw.data) ? raw.data : [];
  if (rows.length === 0) {
    throw new Error("SSCASN API returned 0 records; aborting update to preserve existing dataset.");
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

  const dataDir = path.resolve("data");
  fs.mkdirSync(dataDir, { recursive: true });
  const jsonPath = path.join(dataDir, "formasi.json");
  const jsPath = path.join(dataDir, "formasi.js");

  const coreHash = crypto
    .createHash("sha256")
    .update(JSON.stringify({ dict, normalized }))
    .digest("hex");

  if (fs.existsSync(jsonPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
      const prevHash = crypto
        .createHash("sha256")
        .update(JSON.stringify({ dict: prev.persyaratan_dict, normalized: prev.data }))
        .digest("hex");
      if (prevHash === coreHash) {
        console.log(`No data changes detected (${normalized.length} records).`);
        return;
      }
    } catch {
      // Proceed to overwrite if previous file cannot be parsed
    }
  }

  const payload = {
    collected_at: new Date().toISOString(),
    source: SOURCE_URL,
    api: API_URL,
    total: normalized.length,
    persyaratan_dict: dict,
    data: normalized,
  };

  const jsonString = JSON.stringify(payload);
  fs.writeFileSync(jsonPath, jsonString, "utf8");
  fs.writeFileSync(jsPath, `window.SSCASN_FORMASI = ${jsonString};\n`, "utf8");
  console.log(`Updated dataset: ${normalized.length} records, ${map.size} requirements.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
