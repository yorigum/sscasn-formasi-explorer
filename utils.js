(function (root) {
  "use strict";

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(raw) {
    if (!raw || typeof raw !== "string") return "";
    const trimmed = raw.trim();
    if (!trimmed) return "";
    try {
      const u = new URL(trimmed);
      return u.protocol === "http:" || u.protocol === "https:" ? u.href : "";
    } catch {
      return "";
    }
  }

  function csvCell(val) {
    let s = String(val ?? "");
    if (/^[=+\-@\t\r]/.test(s)) {
      s = `'${s}`;
    }
    return `"${s.replace(/"/g, '""')}"`;
  }

  function parseDateMs(raw) {
    if (!raw) return null;
    const ms = new Date(String(raw).replace(" ", "T")).getTime();
    return Number.isFinite(ms) ? ms : null;
  }

  function formatIndoDate(raw) {
    const ms = parseDateMs(raw);
    if (ms === null) return "—";
    return new Date(ms).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }

  function getStageStatus(startRaw, endRaw, nowMs = Date.now()) {
    const start = parseDateMs(startRaw);
    const end = parseDateMs(endRaw);
    if (start !== null && end !== null && nowMs >= start && nowMs <= end) {
      const daysLeft = Math.max(0, Math.ceil((end - nowMs) / 86400000));
      const suffix = daysLeft === 0 ? "Hari terakhir" : `Sisa ${daysLeft} hari`;
      return { label: `Sedang Berlangsung · ${suffix}`, cls: "is-active" };
    }
    if (start !== null && nowMs < start) return { label: "Akan Datang", cls: "is-upcoming" };
    return { label: "Selesai", cls: "is-done" };
  }

  function sortStagesChronologically(stages) {
    return [...stages].sort((a, b) => {
      const am = parseDateMs(a.tanggal_mulai);
      const bm = parseDateMs(b.tanggal_mulai);
      if (am !== null && bm !== null && am !== bm) return am - bm;
      if (am !== null && bm === null) return -1;
      if (am === null && bm !== null) return 1;
      return 0;
    });
  }

  function getStageDisplayMeta(stage, idx, nowMs = Date.now()) {
    const status = getStageStatus(stage.tanggal_mulai, stage.tanggal_akhir, nowMs);
    const sMs = parseDateMs(stage.tanggal_mulai);
    const eMs = parseDateMs(stage.tanggal_akhir);
    const durDays =
      sMs !== null && eMs !== null && eMs >= sMs
        ? Math.max(1, Math.round((eMs - sMs) / 86400000) + 1)
        : null;
    const durText = durDays !== null ? ` · ${durDays} hari` : "";
    const axisDate = stage.tanggal_mulai ? formatIndoDate(stage.tanggal_mulai) : `Tahap ${idx + 1}`;
    const dateRange = `${formatIndoDate(stage.tanggal_mulai)} – ${formatIndoDate(stage.tanggal_akhir)}${durText}`;
    const link = safeUrl(stage.link);
    return { status, axisDate, dateRange, link };
  }

  const api = {
    escapeHtml,
    safeUrl,
    csvCell,
    parseDateMs,
    formatIndoDate,
    getStageStatus,
    sortStagesChronologically,
    getStageDisplayMeta,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.FindMyASNUtils = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
