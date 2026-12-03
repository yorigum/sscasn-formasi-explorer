import test from "node:test";
import assert from "node:assert/strict";
import utils from "../utils.js";

const {
  escapeHtml,
  safeUrl,
  csvCell,
  parseDateMs,
  getStageStatus,
  sortStagesChronologically,
  getStageDisplayMeta,
} = utils;

test("safeUrl allows http/https and blocks javascript/data/invalid URLs", () => {
  assert.equal(safeUrl("https://sscasn.bkn.go.id/faq"), "https://sscasn.bkn.go.id/faq");
  assert.equal(safeUrl("  http://example.com/a?b=1  "), "http://example.com/a?b=1");
  assert.equal(safeUrl("javascript:alert(1)"), "");
  assert.equal(safeUrl("JAVASCRIPT:alert(1)"), "");
  assert.equal(safeUrl("data:text/html,<script>alert(1)</script>"), "");
  assert.equal(safeUrl("not a url"), "");
  assert.equal(safeUrl(""), "");
});

test("csvCell neutralizes spreadsheet formula prefixes and escapes quotes", () => {
  assert.equal(csvCell("=CMD('calc')"), `"'=CMD('calc')"`);
  assert.equal(csvCell("+1+1"), `"'+1+1"`);
  assert.equal(csvCell("-2+3"), `"'-2+3"`);
  assert.equal(csvCell("@SUM(A1:A2)"), `"'@SUM(A1:A2)"`);
  assert.equal(csvCell("\t123"), `"'\t123"`);
  assert.equal(csvCell('Say "Halo"'), `'"Say ""Halo"""'`.slice(1, -1));
  assert.equal(csvCell("Normal text"), '"Normal text"');
});

test("escapeHtml escapes special characters", () => {
  assert.equal(
    escapeHtml(`<script>"a" & 'b'</script>`),
    "&lt;script&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/script&gt;"
  );
  assert.equal(escapeHtml(null), "");
});

test("sortStagesChronologically orders stages ascending by tanggal_mulai", () => {
  const input = [
    { nama: "Akhir", tanggal_mulai: "2027-01-10 00:00:00" },
    { nama: "Awal", tanggal_mulai: "2026-11-25 00:00:00" },
    { nama: "Tanpa Tanggal", tanggal_mulai: "" },
    { nama: "Tengah", tanggal_mulai: "2026-12-01 00:00:00" },
  ];
  const sorted = sortStagesChronologically(input);
  assert.deepEqual(
    sorted.map((s) => s.nama),
    ["Awal", "Tengah", "Akhir", "Tanpa Tanggal"]
  );
});

test("getStageStatus classifies done, active, and upcoming correctly", () => {
  const now = parseDateMs("2026-12-03 12:00:00");
  assert.equal(
    getStageStatus("2026-11-01 00:00:00", "2026-11-10 23:59:59", now).cls,
    "is-done"
  );
  const active = getStageStatus("2026-12-01 00:00:00", "2026-12-05 12:00:00", now);
  assert.equal(active.cls, "is-active");
  assert.match(active.label, /Sisa 2 hari/);
  assert.equal(
    getStageStatus("2026-12-10 00:00:00", "2026-12-20 00:00:00", now).cls,
    "is-upcoming"
  );
});

test("getStageDisplayMeta sanitizes unsafe link and formats duration", () => {
  const now = parseDateMs("2026-12-03 12:00:00");
  const meta = getStageDisplayMeta(
    {
      nama: "Pendaftaran",
      tanggal_mulai: "2026-12-01 00:00:00",
      tanggal_akhir: "2026-12-03 00:00:00",
      link: "javascript:alert(1)",
    },
    0,
    now
  );
  assert.equal(meta.link, "");
  assert.match(meta.dateRange, /3 hari/);
});
