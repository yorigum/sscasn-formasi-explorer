(() => {
  "use strict";

  const {
    escapeHtml,
    safeUrl,
    csvCell,
    parseDateMs,
    formatIndoDate,
    getStageStatus,
    sortStagesChronologically,
    getStageDisplayMeta,
  } = window.FindMyASNUtils;

  const PAGE_SIZE = 40;
  const FLAGS_STORAGE_KEY = "sscasn_2026_flags_v1";
  const CHECKLIST_STORAGE_KEY = "sscasn_2026_checklist_v1";
  const PROFILE_STORAGE_KEY = "sscasn_2026_profile_v1";
  const THEME_STORAGE_KEY = "sscasn_2026_theme";
  const VIEW_MODE_STORAGE_KEY = "sscasn_2026_view_mode";
  const MAX_COMPARE = 3;

  function readViewModePref() {
    try {
      return localStorage.getItem(VIEW_MODE_STORAGE_KEY) === "split" ? "split" : "grid";
    } catch {
      return "grid";
    }
  }

  const state = {
    raw: [],
    byId: new Map(),
    persyaratanDict: {},
    filtered: [],
    page: 1,
    flagTab: "all",
    search: "",
    sort: "default",
    event: "",
    pengadaan: "",
    formasi: "",
    instansi: "",
    lokasi: "",
    region: "",
    edu: "",
    age: "",
    hasSalary: false,
    highSalaryOnly: false,
    bigQuotaOnly: false,
    noStrOnly: false,
    disabilitasOnly: false,
    hideIgnored: true,
    flags: readJsonStorage(FLAGS_STORAGE_KEY, {}),
    checklists: readJsonStorage(CHECKLIST_STORAGE_KEY, {}),
    compareIds: [],
    activeModalId: null,
    viewMode: readViewModePref(),
    selectedSplitId: null,
  };

  const els = {
    statTotalRecords: document.getElementById("stat-total-records"),
    statTotalQuota: document.getElementById("stat-total-quota"),
    statTotalAgencies: document.getElementById("stat-total-agencies"),
    statFilteredCount: document.getElementById("stat-filtered-count"),
    statCollectedAt: document.getElementById("stat-collected-at"),

    countAll: document.getElementById("count-all"),
    countFlagged: document.getElementById("count-flagged"),
    countPriority: document.getElementById("count-priority"),
    countTarget: document.getElementById("count-target"),
    countIgnored: document.getElementById("count-ignored"),

    searchInput: document.getElementById("search-input"),
    clearSearchBtn: document.getElementById("clear-search-btn"),
    sortSelect: document.getElementById("sort-select"),
    filterEvent: document.getElementById("filter-event"),
    filterPengadaan: document.getElementById("filter-pengadaan"),
    filterFormasi: document.getElementById("filter-formasi"),
    filterInstansi: document.getElementById("filter-instansi"),
    filterLokasi: document.getElementById("filter-lokasi"),
    lokasiOptions: document.getElementById("lokasi-options"),
    filterEdu: document.getElementById("filter-edu"),
    eduOptions: document.getElementById("edu-options"),
    profileAge: document.getElementById("profile-age"),

    filterHasSalary: document.getElementById("filter-has-salary"),
    presetHighSalary: document.getElementById("preset-high-salary"),
    presetBigQuota: document.getElementById("preset-big-quota"),
    presetNoStr: document.getElementById("preset-no-str"),
    filterDisabilitas: document.getElementById("filter-disabilitas"),
    filterHideIgnored: document.getElementById("filter-hide-ignored"),

    copyFilterLinkBtn: document.getElementById("copy-filter-link-btn"),
    resetFiltersBtn: document.getElementById("reset-filters-btn"),
    emptyResetBtn: document.getElementById("empty-reset-btn"),
    exportCsvBtn: document.getElementById("export-csv-btn"),
    exportJsonBtn: document.getElementById("export-json-btn"),
    importJsonBtn: document.getElementById("import-json-btn"),
    importJsonInput: document.getElementById("import-json-input"),

    resultsSummary: document.getElementById("results-summary"),
    resultsWorkspace: document.getElementById("results-workspace"),
    cardsGrid: document.getElementById("cards-grid"),
    splitDetailPane: document.getElementById("split-detail-pane"),
    splitEvent: document.getElementById("split-event"),
    splitTitle: document.getElementById("split-title"),
    splitAgency: document.getElementById("split-agency"),
    splitCompareBtn: document.getElementById("split-compare-btn"),
    splitSpecs: document.getElementById("split-specs"),
    splitJobdescBlock: document.getElementById("split-jobdesc-block"),
    splitJobdesc: document.getElementById("split-jobdesc"),
    splitRequirements: document.getElementById("split-requirements"),
    splitReqProgress: document.getElementById("split-req-progress"),
    splitNoteInput: document.getElementById("split-note-input"),
    splitCopyLinkBtn: document.getElementById("split-copy-link-btn"),
    emptyState: document.getElementById("empty-state"),
    paginationTop: document.getElementById("pagination-top"),
    paginationBottom: document.getElementById("pagination-bottom"),

    themeToggle: document.getElementById("theme-toggle"),
    mobileMenuBtn: document.getElementById("mobile-menu-btn"),
    mobileDrawer: document.getElementById("mobile-drawer"),

    modal: document.getElementById("detail-modal"),
    modalCloseBtn: document.getElementById("modal-close-btn"),
    modalEvent: document.getElementById("modal-event"),
    modalTitle: document.getElementById("modal-title"),
    modalAgency: document.getElementById("modal-agency"),
    modalSpecs: document.getElementById("modal-specs"),
    modalJobdescBlock: document.getElementById("modal-jobdesc-block"),
    modalJobdesc: document.getElementById("modal-jobdesc"),
    modalRequirements: document.getElementById("modal-requirements"),
    modalReqProgress: document.getElementById("modal-req-progress"),
    modalNoteInput: document.getElementById("modal-note-input"),
    modalCopyLinkBtn: document.getElementById("modal-copy-link-btn"),

    compareDock: document.getElementById("compare-dock"),
    compareDockLabel: document.getElementById("compare-dock-label"),
    openCompareBtn: document.getElementById("open-compare-btn"),
    clearCompareBtn: document.getElementById("clear-compare-btn"),
    compareModal: document.getElementById("compare-modal"),
    compareCloseBtn: document.getElementById("compare-close-btn"),
    compareTableWrap: document.getElementById("compare-table-wrap"),

    toggleAdvancedBtn: document.getElementById("toggle-advanced-btn"),
    toggleAdvancedLabel: document.getElementById("toggle-advanced-label"),
    advancedControls: document.getElementById("advanced-controls"),
    activeFilterChips: document.getElementById("active-filter-chips"),
    toastBanner: document.getElementById("toast-banner"),
    scrollTopBtn: document.getElementById("scroll-top-btn"),

    openInfoBtn: document.getElementById("open-info-btn"),
    mobileOpenInfoBtn: document.getElementById("mobile-open-info-btn"),
    infoModal: document.getElementById("info-modal"),
    infoCloseBtn: document.getElementById("info-close-btn"),
    tahapanEventSelect: document.getElementById("tahapan-event-select"),
    tahapanList: document.getElementById("tahapan-list"),
    beritaList: document.getElementById("berita-list"),
    artikelList: document.getElementById("artikel-list"),

    toggleAnalyticsBtn: document.getElementById("toggle-analytics-btn"),
    analyticsBody: document.getElementById("analytics-body"),
    analyticsSubtitle: document.getElementById("analytics-subtitle"),
    analyticsTopAgencies: document.getElementById("analytics-top-agencies"),
    analyticsPengadaan: document.getElementById("analytics-pengadaan"),
    analyticsReqSummary: document.getElementById("analytics-req-summary"),
    analyticsSalary: document.getElementById("analytics-salary"),
    analyticsSalaryNote: document.getElementById("analytics-salary-note"),

    toggleMapBtn: document.getElementById("toggle-map-btn"),
    mapBody: document.getElementById("map-body"),
    mapSubtitle: document.getElementById("map-subtitle"),
    mapPusatBtn: document.getElementById("map-pusat-btn"),
    mapPusatCount: document.getElementById("map-pusat-count"),
    indonesiaMapSvg: document.getElementById("indonesia-map-svg"),
    mapTooltip: document.getElementById("map-tooltip"),
    mapDetailTitle: document.getElementById("map-detail-title"),
    mapDetailHint: document.getElementById("map-detail-hint"),
    mapDetailList: document.getElementById("map-detail-list"),
    mapResetRegionBtn: document.getElementById("map-reset-region-btn"),

    activePhaseStrip: document.getElementById("active-phase-strip"),
    activePhaseText: document.getElementById("active-phase-text"),
    timelineSection: document.getElementById("timeline-section"),
    landingTimelineSubtitle: document.getElementById("landing-timeline-subtitle"),
    landingTahapanSelect: document.getElementById("landing-tahapan-select"),
    toggleTimelineBtn: document.getElementById("toggle-timeline-btn"),
    timelineBody: document.getElementById("timeline-body"),
    landingTimelineList: document.getElementById("landing-timeline-list"),
  };

  const REGION_RULES = [
    ["id-ac", ["aceh", "sabang", "lhokseumawe", "langsa", "subulussalam", "pidie", "bireuen", "simeulue", "gayo", "nagan", "singkil", "tamiang"]],
    ["id-su", ["sumatera utara", "medan", "deli serdang", "labuhanbatu", "nias", "asahan", "simalungun", "binjai", "pematangsiantar", "tapanuli", "karo", "langkat", "serdang bedagai", "mandailing", "toba", "samosir", "dairi", "pakpak", "padangsidimpuan", "tebing tinggi", "sibolga", "tanjungbalai", "batubara", "padang lawas", "humbang"]],
    ["id-sb", ["sumatera barat", "padang", "payakumbuh", "bukittinggi", "agam", "solok", "pesisir selatan", "pasaman", "tanah datar", "sijunjung", "dharmasraya", "limapuluh kota", "mentawai", "pariaman", "sawahlunto"]],
    ["id-ri", ["riau", "pekanbaru", "indragiri", "dumai", "kampar", "bengkalis", "siak", "rokan", "kuantan", "pelalawan", "meranti"]],
    ["id-kr", ["kepulauan riau", "batam", "tanjungpinang", "tanjung pinang", "bintan", "karimun", "natuna", "lingga", "anambas"]],
    ["id-ja", ["jambi", "sungai penuh", "kerinci", "bungo", "tebo", "merangin", "sarolangun", "batanghari", "tanjung jabung", "muaro jambi"]],
    ["id-ss", ["sumatera selatan", "palembang", "ogan", "muara enim", "lahat", "musi", "banyuasin", "lubuklinggau", "prabumulih", "pagar alam", "empat lawang", "penukal"]],
    ["id-bb", ["bangka belitung", "bangka", "belitung", "pangkalpinang", "pangkal pinang"]],
    ["id-be", ["bengkulu", "rejang lebong", "kepahiang", "mukomuko", "seluma", "kaur", "lebong"]],
    ["id-la", ["lampung", "bandar lampung", "metro", "tanggamus", "pesawaran", "pringsewu", "tulang bawang", "way kanan", "mesuji", "pesisir barat"]],
    ["id-bt", ["banten", "tangerang", "serang", "cilegon", "lebak", "pandeglang"]],
    ["id-jk", ["jakarta", "dki jakarta", "kepulauan seribu"]],
    ["id-jb", ["jawa barat", "bandung", "bogor", "bekasi", "cianjur", "sumedang", "depok", "garut", "cirebon", "sukabumi", "tasikmalaya", "karawang", "purwakarta", "subang", "indramayu", "kuningan", "majalengka", "ciamis", "pangandaran", "cimahi", "banjar"]],
    ["id-jt", ["jawa tengah", "semarang", "surakarta", "solo", "pemalang", "kendal", "purbalingga", "temanggung", "magelang", "banyumas", "cilacap", "tegal", "pekalongan", "klaten", "pati", "kudus", "brebes", "kebumen", "purworejo", "wonosobo", "boyolali", "sragen", "grobogan", "blora", "rembang", "jepara", "demak", "batang", "wonogiri", "karanganyar", "sukoharjo", "salatiga", "banjarnegara"]],
    ["id-yo", ["yogyakarta", "jogja", "bantul", "sleman", "kulon progo", "gunungkidul", "gunung kidul"]],
    ["id-ji", ["jawa timur", "surabaya", "malang", "banyuwangi", "sidoarjo", "gresik", "jember", "kediri", "madiun", "mojokerto", "pasuruan", "blitar", "probolinggo", "lamongan", "tuban", "bojonegoro", "jombang", "nganjuk", "tulungagung", "trenggalek", "ponorogo", "pacitan", "ngawi", "magetan", "lumajang", "bondowoso", "situbondo", "bangkalan", "sampang", "pamekasan", "sumenep", "batu"]],
    ["id-ba", ["bali", "denpasar", "badung", "gianyar", "tabanan", "buleleng", "karangasem", "klungkung", "bangli", "jembrana"]],
    ["id-nb", ["nusa tenggara barat", "mataram", "bima", "lombok", "sumbawa", "dompu"]],
    ["id-nt", ["nusa tenggara timur", "kupang", "manggarai", "flores", "ende", "sikka", "sumba", "alor", "belu", "timor", "lembata", "rote", "ngada", "nagekeo", "malaka", "sabu"]],
    ["id-kb", ["kalimantan barat", "pontianak", "ketapang", "sambas", "sanggau", "sintang", "kapuas hulu", "singkawang", "kubu raya", "bengkayang", "landak", "sekadau", "melawi", "kayong"]],
    ["id-kt", ["kalimantan tengah", "palangka raya", "palangkaraya", "gunung mas", "katingan", "kotawaringin", "kapuas", "barito", "seruyan", "pulang pisau", "lamandau", "sukamara", "murung raya"]],
    ["id-ks", ["kalimantan selatan", "banjarmasin", "banjarbaru", "tanah laut", "tanah bumbu", "kotabaru", "tapin", "hulu sungai", "tabalong", "balangan"]],
    ["id-ki", ["kalimantan timur", "samarinda", "balikpapan", "penajam paser utara", "mahakam ulu", "kutai", "berau", "bontang", "paser"]],
    ["id-ku", ["kalimantan utara", "tarakan", "malinau", "bulungan", "nunukan", "tana tidung"]],
    ["id-sa", ["sulawesi utara", "manado", "bitung", "tomohon", "kotamobagu", "kepulauan sangihe", "sangihe", "minahasa", "bolaang", "talaud", "sitaro"]],
    ["id-go", ["gorontalo", "boalemo", "bone bolango", "pohuwato"]],
    ["id-st", ["sulawesi tengah", "palu", "poso", "donggala", "tolitoli", "banggai", "morowali", "parigi", "buol", "sigi", "tojo"]],
    ["id-sr", ["sulawesi barat", "mamuju", "majene", "polewali", "mamasa", "pasangkayu"]],
    ["id-sn", ["sulawesi selatan", "makassar", "gowa", "maros", "bone", "bulukumba", "luwu", "parepare", "palopo", "pinrang", "wajo", "sinjai", "bantaeng", "takalar", "toraja", "jeneponto", "selayar", "pangkajene", "barru", "soppeng", "sidenreng", "enrekang"]],
    ["id-sg", ["sulawesi tenggara", "kendari", "baubau", "konawe", "kolaka", "muna", "buton", "bombana", "wakatobi"]],
    ["id-ma", ["maluku", "ambon", "tual", "seram", "buru", "tanimbar", "kei", "aru"]],
    ["id-mu", ["maluku utara", "ternate", "tidore", "halmahera", "morotai", "sula", "taliabu"]],
    ["id-pb", ["papua barat", "manokwari", "sorong", "fakfak", "raja ampat", "kaimana", "teluk bintuni", "teluk wondama", "tambrauw", "maybrat"]],
    ["id-pa", ["papua", "jayapura", "merauke", "mimika", "nabire", "biak", "keerom", "sentani", "wamena", "jayawijaya", "asmat", "boven digoel", "yapen", "sarmi", "timika"]],
  ];

  const REGION_NAMES = new Map([["PUSAT", "Unit Pusat / Nasional"]]);
  if (window.INDONESIA_SVG_MAP?.locations) {
    for (const loc of window.INDONESIA_SVG_MAP.locations) {
      REGION_NAMES.set(loc.id, loc.name);
    }
  }

  const REGION_MATCHERS = REGION_RULES.map(([code, keywords]) => ({
    code,
    keywords,
    patterns: keywords.map((kw) => ({
      kw,
      re: new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"),
    })),
  }));

  function resolveRegionCode(lokasi) {
    if (!lokasi) return "PUSAT";
    for (const group of REGION_MATCHERS) {
      for (const p of group.patterns) {
        if (p.re.test(lokasi)) return group.code;
      }
    }
    return "PUSAT";
  }

  function extractDistrictLabel(lokasi, regionCode) {
    if (!lokasi) return "Unit Pusat";
    const kabMatch = lokasi.match(/\b((?:Kab\.|Kota)\s+[^|]+)/i);
    if (kabMatch) return kabMatch[1].trim();

    if (regionCode && regionCode !== "PUSAT") {
      const group = REGION_MATCHERS.find((g) => g.code === regionCode);
      if (group) {
        for (const p of group.patterns) {
          if (p.re.test(lokasi)) {
            return p.kw.replace(/\b\w/g, (ch) => ch.toUpperCase());
          }
        }
      }
    }

    const parts = lokasi.split("|").map((s) => s.trim()).filter(Boolean);
    return parts[1] || parts[0] || "Lainnya";
  }

  function readJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJsonStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  }

  function initTheme() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        document.documentElement.setAttribute("data-theme", saved);
      }
    } catch {
      // ignore
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }

  let toastTimer = null;
  function showToast(message) {
    if (!els.toastBanner) return;
    els.toastBanner.textContent = message;
    els.toastBanner.hidden = false;
    requestAnimationFrame(() => {
      els.toastBanner.classList.add("is-visible");
    });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toastBanner.classList.remove("is-visible");
      setTimeout(() => {
        if (!els.toastBanner.classList.contains("is-visible")) {
          els.toastBanner.hidden = true;
        }
      }, 420);
    }, 2400);
  }

  function formatNumber(n) {
    return new Intl.NumberFormat("id-ID").format(n || 0);
  }

  function formatCurrency(val) {
    if (val === null || val === undefined || val === "") return null;
    const num = Number(val);
    if (!Number.isFinite(num) || num <= 0) return null;
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num);
  }

  function formatSalaryRange(minVal, maxVal) {
    const minStr = formatCurrency(minVal);
    const maxStr = formatCurrency(maxVal);
    if (minStr && maxStr) return `${minStr} – ${maxStr}`;
    if (maxStr) return `s.d. ${maxStr}`;
    if (minStr) return `Mulai ${minStr}`;
    return "Tidak dicantumkan";
  }

  function formatEducationSummary(item, maxTokens = 3) {
    const tokens = item._eduTokens;
    if (!tokens || tokens.length === 0) {
      return escapeHtml(item.group_pendidikan || "Lihat detail persyaratan");
    }

    let ordered = tokens;
    const eduQuery = state.edu.trim().toUpperCase();
    if (eduQuery) {
      const matched = tokens.filter((t) => t.includes(eduQuery));
      const rest = tokens.filter((t) => !t.includes(eduQuery));
      ordered = [...matched, ...rest];
    }

    if (ordered.length <= maxTokens) {
      return escapeHtml(ordered.join(" · "));
    }

    const shown = ordered.slice(0, maxTokens).map(escapeHtml).join(" · ");
    const remaining = ordered.length - maxTokens;
    return `${shown} <span class="edu-more-badge">+${remaining} jurusan</span>`;
  }

  function getFlagEntry(id) {
    return state.flags[id] || { flag: "", note: "" };
  }

  function setFlag(id, flagValue) {
    const existing = getFlagEntry(id);
    const nextFlag = existing.flag === flagValue ? "" : flagValue;
    updateFlagState(id, nextFlag, existing.note || "");
  }

  function setModalFlagExplicit(id, flagValue) {
    const existing = getFlagEntry(id);
    updateFlagState(id, flagValue, existing.note || "");
  }

  function updateFlagState(id, flag, note) {
    if (!flag && !note.trim()) {
      delete state.flags[id];
    } else {
      state.flags[id] = { flag, note };
    }
    writeJsonStorage(FLAGS_STORAGE_KEY, state.flags);
    updateFlagCounts();
    applyFiltersAndRender(false);
    if (state.activeModalId === id) {
      syncFlagButtonsIn(els.modal, id);
    }
    if (isSplitDesktopActive() && state.selectedSplitId === id) {
      syncFlagButtonsIn(els.splitDetailPane, id);
    }
  }

  function setNote(id, noteText) {
    const existing = getFlagEntry(id);
    if (!existing.flag && !noteText.trim()) {
      delete state.flags[id];
    } else {
      state.flags[id] = { flag: existing.flag || "", note: noteText };
    }
    writeJsonStorage(FLAGS_STORAGE_KEY, state.flags);

    const card = Array.from(els.cardsGrid.querySelectorAll("[data-id]")).find(
      (el) => el.getAttribute("data-id") === id
    );
    if (!card) return;
    const body = card.querySelector(".formasi-card-core > div");
    if (!body) return;
    let preview = body.querySelector(".card-note-preview");
    if (noteText) {
      if (!preview) {
        preview = document.createElement("p");
        preview.className = "card-note-preview";
        preview.style.marginTop = "12px";
        body.appendChild(preview);
      }
      preview.textContent = `Catatan: ${noteText}`;
    } else if (preview) {
      preview.remove();
    }
  }

  function updateFlagCounts() {
    let flagged = 0;
    let priority = 0;
    let target = 0;
    let ignored = 0;

    for (const entry of Object.values(state.flags)) {
      if (entry && entry.flag) {
        flagged++;
        if (entry.flag === "priority") priority++;
        else if (entry.flag === "target") target++;
        else if (entry.flag === "ignored") ignored++;
      }
    }

    const counts = {
      all: formatNumber(state.raw.length),
      flagged: formatNumber(flagged),
      priority: formatNumber(priority),
      target: formatNumber(target),
      ignored: formatNumber(ignored),
    };

    els.countAll.textContent = counts.all;
    els.countFlagged.textContent = counts.flagged;
    els.countPriority.textContent = counts.priority;
    els.countTarget.textContent = counts.target;
    els.countIgnored.textContent = counts.ignored;

    document.querySelectorAll("[data-sync-count]").forEach((el) => {
      const key = el.getAttribute("data-sync-count");
      if (key && counts[key] !== undefined) el.textContent = counts[key];
    });
  }

  function populateFacets() {
    const events = new Set();
    const pengadaan = new Set();
    const formasi = new Set();
    const instansi = new Set();
    const lokasiTokens = new Set();
    const eduTokens = new Set();

    let totalQuota = 0;

    for (const item of state.raw) {
      if (item.nama_event) events.add(item.nama_event);
      if (item.jenis_pengadaan) pengadaan.add(item.jenis_pengadaan);
      if (item.jenis_formasi) formasi.add(item.jenis_formasi);
      if (item.instansi) instansi.add(item.instansi);
      if (item.lokasi_formasi) {
        for (const seg of item.lokasi_formasi.split("|")) {
          const clean = seg.trim();
          if (clean) lokasiTokens.add(clean);
        }
      }
      for (const tok of item._eduTokens) eduTokens.add(tok);
      totalQuota += Number(item.jumlah || 0);
    }

    fillSelect(els.filterEvent, Array.from(events).sort());
    fillSelect(els.filterPengadaan, Array.from(pengadaan).sort());
    fillSelect(els.filterFormasi, Array.from(formasi).sort());
    fillSelect(els.filterInstansi, Array.from(instansi).sort((a, b) => a.localeCompare(b, "id")));

    els.lokasiOptions.innerHTML = Array.from(lokasiTokens)
      .sort((a, b) => a.localeCompare(b, "id"))
      .map((tok) => `<option value="${escapeHtml(tok)}"></option>`)
      .join("");

    els.eduOptions.innerHTML = Array.from(eduTokens)
      .sort((a, b) => a.localeCompare(b, "id"))
      .map((tok) => `<option value="${escapeHtml(tok)}"></option>`)
      .join("");

    els.statTotalRecords.textContent = formatNumber(state.raw.length);
    els.statTotalQuota.textContent = formatNumber(totalQuota);
    els.statTotalAgencies.textContent = formatNumber(instansi.size);
  }

  function fillSelect(selectEl, options) {
    const first = selectEl.options[0];
    selectEl.innerHTML = "";
    selectEl.appendChild(first);
    for (const opt of options) {
      const el = document.createElement("option");
      el.value = opt;
      el.textContent = opt;
      selectEl.appendChild(el);
    }
  }

  function saveProfilePrefs() {
    writeJsonStorage(PROFILE_STORAGE_KEY, { edu: state.edu, age: state.age });
  }

  function restoreProfileAndUrl() {
    const savedProfile = readJsonStorage(PROFILE_STORAGE_KEY, {});
    const params = new URLSearchParams(window.location.search);

    state.search = params.get("q") || "";
    state.sort = params.get("sort") || "default";
    state.event = params.get("event") || "";
    state.pengadaan = params.get("pengadaan") || "";
    state.formasi = params.get("formasi") || "";
    state.instansi = params.get("instansi") || "";
    state.lokasi = params.get("lokasi") || "";
    state.region = params.get("region") || "";
    state.edu = params.get("edu") ?? savedProfile.edu ?? "";
    state.age = params.get("age") ?? savedProfile.age ?? "";
    state.flagTab = params.get("tab") || "all";

    els.searchInput.value = state.search;
    els.clearSearchBtn.hidden = state.search.length === 0;
    els.sortSelect.value = state.sort;
    els.filterEvent.value = state.event;
    els.filterPengadaan.value = state.pengadaan;
    els.filterFormasi.value = state.formasi;
    els.filterInstansi.value = state.instansi;
    els.filterLokasi.value = state.lokasi;
    els.filterEdu.value = state.edu;
    els.profileAge.value = state.age;
    syncFlagTabButtons();

    return params.get("id") || "";
  }

  function syncUrlFromState() {
    const params = new URLSearchParams();
    if (state.search) params.set("q", state.search);
    if (state.sort !== "default") params.set("sort", state.sort);
    if (state.event) params.set("event", state.event);
    if (state.pengadaan) params.set("pengadaan", state.pengadaan);
    if (state.formasi) params.set("formasi", state.formasi);
    if (state.instansi) params.set("instansi", state.instansi);
    if (state.lokasi) params.set("lokasi", state.lokasi);
    if (state.region) params.set("region", state.region);
    if (state.edu) params.set("edu", state.edu);
    if (state.age) params.set("age", state.age);
    if (state.flagTab !== "all") params.set("tab", state.flagTab);
    if (state.activeModalId) params.set("id", state.activeModalId);

    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    history.replaceState(null, "", nextUrl);
  }

  function buildFilterContext() {
    const query = state.search.trim().toLowerCase();
    return {
      terms: query ? query.split(/\s+/).filter(Boolean) : [],
      eduQuery: state.edu.trim().toUpperCase(),
      lokasiQuery: state.lokasi.trim().toLowerCase(),
      ageNum: state.age ? Number(state.age) : null,
    };
  }

  function matchesActiveFilters(item, ctx, { ignoreLokasi = false } = {}) {
    const flag = state.flags[item.id]?.flag || "";

    if (state.flagTab === "flagged" && !flag) return false;
    if (state.flagTab === "priority" && flag !== "priority") return false;
    if (state.flagTab === "target" && flag !== "target") return false;
    if (state.flagTab === "ignored" && flag !== "ignored") return false;
    if (state.flagTab === "all" && state.hideIgnored && flag === "ignored") return false;

    if (state.event && item.nama_event !== state.event) return false;
    if (state.pengadaan && item.jenis_pengadaan !== state.pengadaan) return false;
    if (state.formasi && item.jenis_formasi !== state.formasi) return false;
    if (state.instansi && item.instansi !== state.instansi) return false;

    if (!ignoreLokasi && ctx.lokasiQuery && !item._lokasiLower.includes(ctx.lokasiQuery)) {
      return false;
    }

    if (state.region && item._regionCode !== state.region) return false;

    if (ctx.eduQuery && !item._eduUpper.includes(ctx.eduQuery)) return false;

    if (ctx.ageNum !== null && Number.isFinite(ctx.ageNum) && ctx.ageNum > 0) {
      if (item.usia_min && ctx.ageNum < Number(item.usia_min)) return false;
      if (item.usia_max && ctx.ageNum > Number(item.usia_max)) return false;
    }

    const maxSal = Number(item.penghasilan_max || item.penghasilan_min || 0);
    if (state.hasSalary && maxSal <= 0) return false;
    if (state.highSalaryOnly && maxSal < 8000000) return false;
    if (state.bigQuotaOnly && Number(item.jumlah || 0) < 10) return false;
    if (state.noStrOnly && Boolean(item.is_butuh_str)) return false;
    if (state.disabilitasOnly && !item._isDisabilitas) return false;

    for (const t of ctx.terms) {
      if (!item._searchText.includes(t)) return false;
    }

    return true;
  }

  function applyFiltersAndRender(resetPage = true) {
    if (resetPage) state.page = 1;

    const ctx = buildFilterContext();
    const out = state.raw.filter((item) => matchesActiveFilters(item, ctx));

    sortRecords(out);
    state.filtered = out;

    els.statFilteredCount.textContent = formatNumber(out.length);
    syncUrlFromState();
    renderActiveFilterChips();
    renderIndonesiaMap();
    renderAnalytics();
    renderCards();
    renderPagination();
  }

  let mapInitialized = false;
  function initIndonesiaMap() {
    if (mapInitialized || !window.INDONESIA_SVG_MAP || !els.indonesiaMapSvg) return;
    const mapData = window.INDONESIA_SVG_MAP;
    els.indonesiaMapSvg.setAttribute("viewBox", mapData.viewBox || "0 29 793 288");
    els.indonesiaMapSvg.innerHTML = mapData.locations
      .map(
        (loc) =>
          `<path id="${escapeHtml(loc.id)}" data-region-code="${escapeHtml(loc.id)}" class="map-province map-tier-0" d="${escapeHtml(loc.path)}"><title>${escapeHtml(loc.name)}</title></path>`
      )
      .join("");
    mapInitialized = true;
  }

  function renderIndonesiaMap() {
    if (!els.indonesiaMapSvg) return;

    const sourceRows = state.region ? state.raw : state.filtered;
    if (els.mapBody?.hidden) {
      let pusatCount = 0;
      let selCount = 0;
      let selQuota = 0;
      for (const item of sourceRows) {
        const code = item._regionCode || "PUSAT";
        if (code === "PUSAT") pusatCount += 1;
        if (state.region && code === state.region) {
          selCount += 1;
          selQuota += Number(item.jumlah || 0);
        }
      }
      els.mapPusatCount.textContent = formatNumber(pusatCount);
      els.mapPusatBtn.classList.toggle("is-selected", state.region === "PUSAT");
      if (state.region) {
        const regName = REGION_NAMES.get(state.region) || state.region;
        els.mapSubtitle.textContent = `Terpilih: ${regName} (${formatNumber(selCount)} formasi · ${formatNumber(selQuota)} kebutuhan) — klik lagi untuk reset`;
      } else {
        els.mapSubtitle.textContent = "Klik provinsi atau Unit Pusat untuk menyaring formasi";
      }
      return;
    }

    initIndonesiaMap();
    const statsByRegion = new Map();
    for (const item of sourceRows) {
      const code = item._regionCode || "PUSAT";
      const prev = statsByRegion.get(code) || { count: 0, quota: 0 };
      prev.count += 1;
      prev.quota += Number(item.jumlah || 0);
      statsByRegion.set(code, prev);
    }

    let maxCount = 0;
    for (const [code, st] of statsByRegion.entries()) {
      if (code !== "PUSAT" && st.count > maxCount) maxCount = st.count;
    }

    els.indonesiaMapSvg.querySelectorAll(".map-province").forEach((pathEl) => {
      const code = pathEl.getAttribute("data-region-code");
      const st = statsByRegion.get(code) || { count: 0, quota: 0 };
      let tier = 0;
      if (st.count > 0 && maxCount > 0) {
        const ratio = st.count / maxCount;
        tier = ratio > 0.65 ? 4 : ratio > 0.35 ? 3 : ratio > 0.12 ? 2 : 1;
      }
      const isSelected = state.region === code;
      const isDimmed = Boolean(state.region) && !isSelected;
      pathEl.setAttribute(
        "class",
        `map-province map-tier-${tier}${isSelected ? " is-selected" : ""}${isDimmed ? " is-dimmed" : ""}`
      );
      pathEl.dataset.count = String(st.count);
      pathEl.dataset.quota = String(st.quota);
    });

    const pusatStats = statsByRegion.get("PUSAT") || { count: 0, quota: 0 };
    els.mapPusatCount.textContent = formatNumber(pusatStats.count);
    els.mapPusatBtn.classList.toggle("is-selected", state.region === "PUSAT");

    if (state.region) {
      const regName = REGION_NAMES.get(state.region) || state.region;
      const st = statsByRegion.get(state.region) || { count: 0, quota: 0 };
      els.mapSubtitle.textContent = `Terpilih: ${regName} (${formatNumber(st.count)} formasi · ${formatNumber(st.quota)} kebutuhan) — klik lagi untuk reset`;
    } else {
      els.mapSubtitle.textContent = "Klik provinsi atau Unit Pusat untuk menyaring formasi";
    }

    renderMapDetailPanel(statsByRegion);
  }

  function renderMapDetailPanel(statsByRegion) {
    if (!els.mapDetailList) return;

    if (!state.region) {
      els.mapDetailTitle.textContent = "Top 12 Provinsi";
      els.mapDetailHint.textContent = "Klik provinsi di peta atau daftar untuk lihat Kab/Kota";
      els.mapResetRegionBtn.hidden = true;

      const topProv = Array.from(statsByRegion.entries())
        .filter(([code]) => code !== "PUSAT")
        .sort((a, b) => b[1].quota - a[1].quota)
        .slice(0, 12);
      const maxQ = topProv[0]?.[1].quota || 1;

      els.mapDetailList.innerHTML = topProv
        .map(([code, st]) => {
          const pct = Math.max(4, Math.round((st.quota / maxQ) * 100));
          const name = REGION_NAMES.get(code) || code;
          return `
            <button type="button" class="bar-item" data-detail-region="${escapeHtml(code)}">
              <div class="bar-row-top">
                <span class="bar-label">${escapeHtml(name)}</span>
                <span class="bar-val">${formatNumber(st.count)} formasi · ${formatNumber(st.quota)}</span>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
            </button>
          `;
        })
        .join("");
      return;
    }

    const regName = REGION_NAMES.get(state.region) || state.region;
    els.mapDetailTitle.textContent = `Daerah di ${regName}`;
    els.mapDetailHint.textContent = "Klik Kabupaten/Kota atau unit untuk menyaring lebih spesifik";
    els.mapResetRegionBtn.hidden = false;

    const ctx = buildFilterContext();
    const districtMap = new Map();
    for (const item of state.raw) {
      if (!matchesActiveFilters(item, ctx, { ignoreLokasi: true })) continue;
      const label = item._districtLabel || "Lainnya";
      const prev = districtMap.get(label) || { count: 0, quota: 0 };
      prev.count += 1;
      prev.quota += Number(item.jumlah || 0);
      districtMap.set(label, prev);
    }

    const sorted = Array.from(districtMap.entries()).sort((a, b) => b[1].quota - a[1].quota);
    const maxQ = sorted[0]?.[1].quota || 1;

    els.mapDetailList.innerHTML = sorted.length
      ? sorted
          .map(([label, st]) => {
            const pct = Math.max(4, Math.round((st.quota / maxQ) * 100));
            const isSel = state.lokasi.trim().toLowerCase() === label.toLowerCase();
            return `
              <button type="button" class="bar-item ${isSel ? "is-selected" : ""}" data-detail-lokasi="${escapeHtml(label)}">
                <div class="bar-row-top">
                  <span class="bar-label">${escapeHtml(label)}</span>
                  <span class="bar-val">${formatNumber(st.count)} · ${formatNumber(st.quota)}</span>
                </div>
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
              </button>
            `;
          })
          .join("")
      : "<p class='analytics-hint'>Tidak ada rincian daerah.</p>";
  }

  function renderAnalytics() {
    const rows = state.filtered;
    const total = rows.length;

    if (total === 0) {
      if (els.analyticsSubtitle) els.analyticsSubtitle.textContent = "0 formasi pada filter saat ini";
      if (!els.analyticsBody || els.analyticsBody.hidden) return;
      els.analyticsTopAgencies.innerHTML = "<p class='analytics-hint'>Tidak ada data untuk dihitung.</p>";
      els.analyticsPengadaan.innerHTML = "";
      els.analyticsReqSummary.innerHTML = "";
      els.analyticsSalary.innerHTML = "";
      return;
    }

    if (!els.analyticsBody || els.analyticsBody.hidden) {
      let quickQuota = 0;
      for (const item of rows) quickQuota += Number(item.jumlah || 0);
      if (els.analyticsSubtitle) {
        els.analyticsSubtitle.textContent = `Berdasarkan ${formatNumber(total)} formasi (${formatNumber(quickQuota)} kebutuhan)`;
      }
      return;
    }

    let totalQuota = 0;
    let noStrCount = 0;
    let disabilitasCount = 0;
    let withSalaryCount = 0;
    const agencyQuota = new Map();
    const pengadaanCount = new Map();
    const salaryBuckets = [
      { label: "< Rp 5 Jt", count: 0 },
      { label: "Rp 5 – 8 Jt", count: 0 },
      { label: "Rp 8 – 12 Jt", count: 0 },
      { label: "> Rp 12 Jt", count: 0 },
    ];

    for (const item of rows) {
      const q = Number(item.jumlah || 0);
      totalQuota += q;
      if (!item.is_butuh_str) noStrCount++;
      if (item._isDisabilitas) disabilitasCount++;

      if (item.instansi) {
        agencyQuota.set(item.instansi, (agencyQuota.get(item.instansi) || 0) + q);
      }
      const pKey = item.jenis_pengadaan || "Lainnya";
      pengadaanCount.set(pKey, (pengadaanCount.get(pKey) || 0) + 1);

      const sal = Number(item.penghasilan_max || item.penghasilan_min || 0);
      if (sal > 0) {
        withSalaryCount++;
        if (sal < 5000000) salaryBuckets[0].count++;
        else if (sal < 8000000) salaryBuckets[1].count++;
        else if (sal <= 12000000) salaryBuckets[2].count++;
        else salaryBuckets[3].count++;
      }
    }

    els.analyticsSubtitle.textContent = `Berdasarkan ${formatNumber(total)} formasi (${formatNumber(totalQuota)} kebutuhan)`;

    const topAgencies = Array.from(agencyQuota.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const maxAgencyQuota = topAgencies[0]?.[1] || 1;

    els.analyticsTopAgencies.innerHTML = topAgencies
      .map(([name, quota]) => {
        const pct = Math.max(4, Math.round((quota / maxAgencyQuota) * 100));
        return `
          <button type="button" class="bar-item" data-analytics-instansi="${escapeHtml(name)}" title="Filter ${escapeHtml(name)}">
            <div class="bar-row-top">
              <span class="bar-label">${escapeHtml(name)}</span>
              <span class="bar-val">${formatNumber(quota)}</span>
            </div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          </button>
        `;
      })
      .join("");

    const pengadaanEntries = Array.from(pengadaanCount.entries()).sort((a, b) => b[1] - a[1]);
    els.analyticsPengadaan.innerHTML = pengadaanEntries
      .map(([name, cnt]) => {
        const pct = Math.max(3, Math.round((cnt / total) * 100));
        return `
          <button type="button" class="bar-item" data-analytics-pengadaan="${escapeHtml(name)}" title="Filter ${escapeHtml(name)}">
            <div class="bar-row-top">
              <span class="bar-label">${escapeHtml(name)}</span>
              <span class="bar-val">${formatNumber(cnt)} (${Math.round((cnt / total) * 100)}%)</span>
            </div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          </button>
        `;
      })
      .join("");

    const noStrPct = Math.round((noStrCount / total) * 100);
    els.analyticsReqSummary.innerHTML = `
      <div class="mini-stat-box">
        <span class="mini-stat-k">Tanpa Wajib STR</span>
        <span class="mini-stat-v">${noStrPct}%</span>
      </div>
      <div class="mini-stat-box">
        <span class="mini-stat-k">Khusus Disabilitas</span>
        <span class="mini-stat-v">${formatNumber(disabilitasCount)}</span>
      </div>
    `;

    els.analyticsSalaryNote.textContent =
      withSalaryCount > 0
        ? `${formatNumber(withSalaryCount)} dari ${formatNumber(total)} formasi mencantumkan gaji`
        : "Belum ada data gaji pada filter ini";

    const maxSalBucket = Math.max(1, ...salaryBuckets.map((b) => b.count));
    els.analyticsSalary.innerHTML = salaryBuckets
      .map((b) => {
        const pct = b.count > 0 ? Math.max(4, Math.round((b.count / maxSalBucket) * 100)) : 0;
        return `
          <div class="bar-item is-static">
            <div class="bar-row-top">
              <span class="bar-label">${escapeHtml(b.label)}</span>
              <span class="bar-val">${formatNumber(b.count)}</span>
            </div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      })
      .join("");
  }

  function renderActiveFilterChips() {
    const active = [];
    const addChip = (label, clearFn) => active.push({ label, clearFn });

    if (state.search) addChip(`Cari: ${state.search}`, () => { state.search = ""; els.searchInput.value = ""; els.clearSearchBtn.hidden = true; });
    if (state.event) addChip(`Seleksi: ${state.event}`, () => { state.event = ""; els.filterEvent.value = ""; });
    if (state.pengadaan) addChip(`Pengadaan: ${state.pengadaan}`, () => { state.pengadaan = ""; els.filterPengadaan.value = ""; });
    if (state.formasi) addChip(`Formasi: ${state.formasi}`, () => { state.formasi = ""; els.filterFormasi.value = ""; });
    if (state.instansi) addChip(`Instansi: ${state.instansi}`, () => { state.instansi = ""; els.filterInstansi.value = ""; });
    if (state.lokasi) addChip(`Lokasi: ${state.lokasi}`, () => { state.lokasi = ""; els.filterLokasi.value = ""; });
    if (state.region) addChip(`Wilayah: ${REGION_NAMES.get(state.region) || state.region}`, () => { state.region = ""; });
    if (state.edu) addChip(`Pendidikan: ${state.edu}`, () => { state.edu = ""; els.filterEdu.value = ""; saveProfilePrefs(); });
    if (state.age) addChip(`Usia: ${state.age} th`, () => { state.age = ""; els.profileAge.value = ""; saveProfilePrefs(); });
    if (state.hasSalary) addChip("Ada Penghasilan", () => { state.hasSalary = false; els.filterHasSalary.checked = false; });
    if (state.highSalaryOnly) addChip("≥ Rp 8 Jt", () => { state.highSalaryOnly = false; els.presetHighSalary.checked = false; });
    if (state.bigQuotaOnly) addChip("Kuota ≥ 10", () => { state.bigQuotaOnly = false; els.presetBigQuota.checked = false; });
    if (state.noStrOnly) addChip("Tanpa STR", () => { state.noStrOnly = false; els.presetNoStr.checked = false; });
    if (state.disabilitasOnly) addChip("Khusus Disabilitas", () => { state.disabilitasOnly = false; els.filterDisabilitas.checked = false; });

    const advCount = active.filter((c) => !c.label.startsWith("Cari:")).length;
    els.toggleAdvancedLabel.textContent = advCount > 0 ? `Filter Lanjutan (${advCount} aktif)` : "Filter Lanjutan";

    if (active.length === 0) {
      els.activeFilterChips.hidden = true;
      els.activeFilterChips.innerHTML = "";
      return;
    }

    els.activeFilterChips.hidden = false;
    els.activeFilterChips.innerHTML = active
      .map((c, idx) => `<button type="button" class="filter-chip" data-chip-idx="${idx}">${escapeHtml(c.label)} <span aria-hidden="true">×</span></button>`)
      .join("");
    els.activeFilterChips._clearHandlers = active.map((c) => c.clearFn);
  }

  function sortRecords(arr) {
    const mode = state.sort;
    if (mode === "default") return;

    const flagRank = { priority: 1, target: 2, "": 3, ignored: 4 };

    arr.sort((a, b) => {
      switch (mode) {
        case "quota-desc":
          return Number(b.jumlah || 0) - Number(a.jumlah || 0);
        case "quota-asc":
          return Number(a.jumlah || 0) - Number(b.jumlah || 0);
        case "jabatan-asc":
          return (a.nama_jabatan || "").localeCompare(b.nama_jabatan || "", "id");
        case "jabatan-desc":
          return (b.nama_jabatan || "").localeCompare(a.nama_jabatan || "", "id");
        case "instansi-asc":
          return (a.instansi || "").localeCompare(b.instansi || "", "id");
        case "lokasi-asc":
          return (a.lokasi_formasi || "").localeCompare(b.lokasi_formasi || "", "id");
        case "salary-desc":
          return Number(b.penghasilan_max || b.penghasilan_min || 0) - Number(a.penghasilan_max || a.penghasilan_min || 0);
        case "flag-first": {
          const fa = state.flags[a.id]?.flag || "";
          const fb = state.flags[b.id]?.flag || "";
          return (flagRank[fa] || 3) - (flagRank[fb] || 3);
        }
        default:
          return 0;
      }
    });
  }

  function isSplitDesktopActive() {
    return state.viewMode === "split" && !window.matchMedia("(max-width: 900px)").matches;
  }

  function syncViewModeButtons() {
    document.querySelectorAll("[data-view-mode]").forEach((btn) => {
      const active = btn.getAttribute("data-view-mode") === state.viewMode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function selectSplitItem(id) {
    if (!isSplitDesktopActive()) return;
    state.selectedSplitId = id;
    els.cardsGrid.querySelectorAll("[data-id]").forEach((el) => {
      el.classList.toggle("is-selected", el.getAttribute("data-id") === id);
    });
    const item = state.byId.get(id);
    if (item) syncSplitPane([item]);
  }

  function syncSplitPane(slice) {
    if (!els.resultsWorkspace || !els.splitDetailPane) return;
    const active = isSplitDesktopActive() && slice.length > 0;
    els.resultsWorkspace.classList.toggle("is-split", active);
    els.splitDetailPane.hidden = !active;
    if (!active) return;

    if (!state.selectedSplitId || !slice.some((x) => x.id === state.selectedSplitId)) {
      state.selectedSplitId = slice[0].id;
    }
    const item = state.byId.get(state.selectedSplitId);
    if (!item) return;

    populateDetailTarget(
      {
        root: els.splitDetailPane,
        eventEl: els.splitEvent,
        titleEl: els.splitTitle,
        agencyEl: els.splitAgency,
        specsEl: els.splitSpecs,
        jobdescBlockEl: els.splitJobdescBlock,
        jobdescEl: els.splitJobdesc,
        reqProgressEl: els.splitReqProgress,
        reqListEl: els.splitRequirements,
        noteInputEl: els.splitNoteInput,
        compareBtnEl: els.splitCompareBtn,
      },
      item
    );
  }

  function renderCards() {
    const total = state.filtered.length;
    if (total === 0) {
      els.cardsGrid.innerHTML = "";
      els.emptyState.hidden = false;
      els.resultsSummary.textContent = "0 formasi ditemukan";
      syncSplitPane([]);
      return;
    }

    els.emptyState.hidden = true;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;

    const startIdx = (state.page - 1) * PAGE_SIZE;
    const endIdx = Math.min(startIdx + PAGE_SIZE, total);
    const slice = state.filtered.slice(startIdx, endIdx);

    const splitActive = isSplitDesktopActive();
    if (splitActive && (!state.selectedSplitId || !slice.some((x) => x.id === state.selectedSplitId))) {
      state.selectedSplitId = slice[0].id;
    }

    els.resultsSummary.textContent = `Menampilkan ${formatNumber(startIdx + 1)}–${formatNumber(endIdx)} dari ${formatNumber(total)} formasi`;

    const html = slice
      .map((item) => {
        const entry = getFlagEntry(item.id);
        const flag = entry.flag || "";
        const note = entry.note || "";
        const isCompared = state.compareIds.includes(item.id);
        const isSplitSelected = splitActive && item.id === state.selectedSplitId;
        const salary =
          Number(item.penghasilan_max) > 0 || Number(item.penghasilan_min) > 0
            ? formatSalaryRange(item.penghasilan_min, item.penghasilan_max)
            : null;

        return `
          <article class="bezel-shell formasi-card-shell${isSplitSelected ? " is-selected" : ""}" data-id="${escapeHtml(item.id)}">
            <div class="bezel-core formasi-card-core">
              <div>
                <div class="card-top">
                  <div>
                    <p class="card-agency">${escapeHtml(item.instansi || "Instansi tidak tercatat")}</p>
                    <h3 class="card-title">${escapeHtml(item.nama_jabatan || "Tanpa Nama Jabatan")}</h3>
                  </div>
                  <span class="card-quota-pill">${formatNumber(item.jumlah)} kebutuhan</span>
                </div>

                <div class="card-meta-list" style="margin-top: 14px;">
                  <div class="card-meta-item">
                    <span class="meta-key">Lokasi</span>
                    <span>${escapeHtml(item.lokasi_formasi || "—")}</span>
                  </div>
                  <div class="card-meta-item">
                    <span class="meta-key">Pendidikan</span>
                    <span>${formatEducationSummary(item, 3)}</span>
                  </div>
                  ${
                    salary
                      ? `<div class="card-meta-item">
                          <span class="meta-key">Penghasilan</span>
                          <span>${escapeHtml(salary)}</span>
                        </div>`
                      : ""
                  }
                </div>

                <div class="card-tags" style="margin-top: 14px;">
                  <span class="tag-chip">${escapeHtml(item.jenis_pengadaan || "CASN")}</span>
                  <span class="tag-chip">${escapeHtml(item.jenis_formasi || "UMUM")}</span>
                  ${item.jabatan_kode ? `<span class="tag-chip tag-code">${escapeHtml(item.jabatan_kode)}</span>` : ""}
                  ${item.is_butuh_str ? `<span class="tag-chip">Wajib STR</span>` : ""}
                  ${
                    (state.checklists[item.id]?.length || 0) > 0 && (item.persyaratan_ids?.length || 0) > 0
                      ? `<span class="tag-chip tag-progress">${state.checklists[item.id].length}/${item.persyaratan_ids.length} berkas</span>`
                      : ""
                  }
                </div>
                ${note ? `<p class="card-note-preview" style="margin-top: 12px;">Catatan: ${escapeHtml(note)}</p>` : ""}
              </div>

              <div class="card-actions">
                <div class="flag-bar" role="group" aria-label="Tandai formasi">
                  <button type="button" class="flag-btn ${flag === "priority" ? "is-selected" : ""}" data-action="flag" data-flag="priority">Prioritas</button>
                  <button type="button" class="flag-btn ${flag === "target" ? "is-selected" : ""}" data-action="flag" data-flag="target">Target</button>
                  <button type="button" class="flag-btn ${flag === "ignored" ? "is-selected" : ""}" data-action="flag" data-flag="ignored">Abaikan</button>
                </div>
                <div class="card-right-actions">
                  <button type="button" class="compare-toggle-btn ${isCompared ? "is-selected" : ""}" data-action="compare">
                    ${isCompared ? "Dipilih" : "Bandingkan"}
                  </button>
                  <button type="button" class="detail-open-btn" data-action="detail">Detail</button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    els.cardsGrid.innerHTML = html;
    syncSplitPane(slice);
  }

  function renderPagination() {
    const total = state.filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    if (total <= PAGE_SIZE) {
      els.paginationTop.innerHTML = "";
      els.paginationBottom.innerHTML = "";
      return;
    }

    const curr = state.page;
    const pages = new Set([1, totalPages, curr - 1, curr, curr + 1]);
    const sortedPages = Array.from(pages)
      .filter((p) => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);

    let out = `<button type="button" class="page-btn" data-page="${curr - 1}" ${curr === 1 ? "disabled" : ""} aria-label="Halaman sebelumnya">‹</button>`;
    let prev = 0;
    for (const p of sortedPages) {
      if (prev && p - prev > 1) {
        out += `<span style="color:var(--ink-muted);padding:0 4px;">…</span>`;
      }
      out += `<button type="button" class="page-btn ${p === curr ? "is-current" : ""}" data-page="${p}">${p}</button>`;
      prev = p;
    }
    out += `<button type="button" class="page-btn" data-page="${curr + 1}" ${curr === totalPages ? "disabled" : ""} aria-label="Halaman berikutnya">›</button>`;

    els.paginationTop.innerHTML = out;
    els.paginationBottom.innerHTML = out;
  }

  function toggleCompare(id) {
    const idx = state.compareIds.indexOf(id);
    if (idx >= 0) {
      state.compareIds.splice(idx, 1);
    } else {
      if (state.compareIds.length >= MAX_COMPARE) {
        state.compareIds.shift();
      }
      state.compareIds.push(id);
    }
    updateCompareDock();
    renderCards();
  }

  function updateCompareDock() {
    const count = state.compareIds.length;
    els.compareDock.hidden = count === 0;
    els.compareDockLabel.textContent = `${count}/${MAX_COMPARE} formasi dipilih`;
    els.openCompareBtn.disabled = count < 2;
  }

  function openCompareModal() {
    const items = state.compareIds.map((id) => state.byId.get(id)).filter(Boolean);
    if (items.length < 2) return;

    const rows = [
      { label: "Seleksi", fn: (x) => x.nama_event || "—" },
      { label: "Pengadaan", fn: (x) => `${x.jenis_pengadaan || "—"} · ${x.jenis_formasi || "—"}` },
      { label: "Lokasi", fn: (x) => x.lokasi_formasi || "—" },
      { label: "Kebutuhan", fn: (x) => `${formatNumber(x.jumlah)} formasi` },
      { label: "Penghasilan", fn: (x) => formatSalaryRange(x.penghasilan_min, x.penghasilan_max) },
      { label: "Batas Usia", fn: (x) => (x.usia_min || x.usia_max ? `${x.usia_min ?? "?"} – ${x.usia_max ?? "?"} th` : "—") },
      { label: "Pendidikan", fn: (x) => (x._eduTokens.length > 3 ? `${x._eduTokens.slice(0, 3).join(" · ")} (+${x._eduTokens.length - 3} lainnya)` : x.nama_pendidikan || x.group_pendidikan || "Sesuai persyaratan") },
      { label: "Wajib STR", fn: (x) => (x.is_butuh_str ? "Ya" : "Tidak") },
      { label: "Persyaratan", fn: (x) => `${(x.persyaratan_ids || []).length} butir` },
    ];

    const thead = `<tr><th>Kriteria</th>${items
      .map(
        (x) =>
          `<td><p class="compare-col-agency">${escapeHtml(x.instansi || "—")}</p><p class="compare-col-title">${escapeHtml(x.nama_jabatan || "—")}</p></td>`
      )
      .join("")}</tr>`;

    const tbody = rows
      .map(
        (r) =>
          `<tr><th>${escapeHtml(r.label)}</th>${items
            .map((x) => `<td>${escapeHtml(r.fn(x))}</td>`)
            .join("")}</tr>`
      )
      .join("");

    els.compareTableWrap.innerHTML = `<table class="compare-table"><thead>${thead}</thead><tbody>${tbody}</tbody></table>`;
    els.compareModal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeCompareModal() {
    els.compareModal.hidden = true;
    document.body.style.overflow = "";
  }

  let infoLoaded = false;
  let tahapanData = [];
  let defaultTahapanIdx = 0;

  async function fetchStaticOrGlobal(globalKey, jsonPath) {
    if (window[globalKey]) return window[globalKey];
    const res = await fetch(jsonPath);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  function buildTimelineSummaryHtml(stages) {
    let doneCount = 0;
    let activeCount = 0;
    let upcomingCount = 0;
    for (const s of stages) {
      const cls = getStageStatus(s.tanggal_mulai, s.tanggal_akhir).cls;
      if (cls === "is-done") doneCount += 1;
      else if (cls === "is-active") activeCount += 1;
      else upcomingCount += 1;
    }
    const pct = stages.length ? Math.round((doneCount / stages.length) * 100) : 0;
    return `
      <div class="h-summary-badges">
        <span class="h-summary-pill is-done">Selesai: ${doneCount}</span>
        <span class="h-summary-pill is-active">Berlangsung: ${activeCount}</span>
        <span class="h-summary-pill is-upcoming">Akan Datang: ${upcomingCount}</span>
      </div>
      <div class="h-progress-wrap" aria-label="Progres historis tahapan">
        <div class="h-progress-track">
          <div class="h-progress-fill" style="width: ${pct}%"></div>
        </div>
        <span class="h-progress-label">${pct}% selesai</span>
      </div>
    `;
  }

  function renderVerticalTimeline(containerEl, entry, summaryEl = null) {
    if (!containerEl) return;
    if (!entry) {
      if (summaryEl) summaryEl.hidden = true;
      containerEl.innerHTML = "<p class='info-card-summary'>Jadwal tahapan belum tersedia.</p>";
      return;
    }

    const stages = sortStagesChronologically(
      (entry.rekrutmen_tahapan || []).filter((s) => s && s.nama)
    );
    if (stages.length === 0) {
      if (summaryEl) summaryEl.hidden = true;
      containerEl.innerHTML = "<p class='info-card-summary'>Belum ada rincian tahapan pada seleksi ini.</p>";
      return;
    }

    if (summaryEl) {
      summaryEl.innerHTML = buildTimelineSummaryHtml(stages);
      summaryEl.hidden = false;
    }

    containerEl.innerHTML = stages
      .map((s, idx) => {
        const meta = getStageDisplayMeta(s, idx);
        return `
          <div class="v-node ${meta.status.cls}">
            <span class="v-dot" aria-hidden="true"></span>
            <div class="v-card">
              <div class="v-head">
                <p class="v-title">${escapeHtml(s.nama)}</p>
                <span class="tahapan-status ${meta.status.cls}">${meta.status.label}</span>
              </div>
              <p class="v-meta">${escapeHtml(meta.dateRange)}</p>
              ${meta.link ? `<a class="info-card-link" href="${escapeHtml(meta.link)}" target="_blank" rel="noopener noreferrer">Tautan Terkait ↗</a>` : ""}
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderHorizontalTimeline(containerEl, entry) {
    if (!containerEl) return;
    if (!entry) {
      containerEl.innerHTML = "<p class='info-card-summary'>Jadwal tahapan belum tersedia.</p>";
      return;
    }

    const stages = sortStagesChronologically(
      (entry.rekrutmen_tahapan || []).filter((s) => s && s.nama)
    );
    if (stages.length === 0) {
      containerEl.innerHTML = "<p class='info-card-summary'>Belum ada rincian tahapan pada seleksi ini.</p>";
      return;
    }

    const nodesHtml = stages
      .map((s, idx) => {
        const meta = getStageDisplayMeta(s, idx);
        return `
          <div class="h-node ${meta.status.cls}">
            <div class="h-axis">Tahap ${idx + 1} · ${escapeHtml(meta.axisDate)}</div>
            <span class="h-dot" aria-hidden="true"></span>
            <div class="h-card">
              <span class="tahapan-status ${meta.status.cls}">${meta.status.label}</span>
              <p class="h-title">${escapeHtml(s.nama)}</p>
              <p class="h-meta">${escapeHtml(meta.dateRange)}</p>
              ${meta.link ? `<a class="info-card-link" href="${escapeHtml(meta.link)}" target="_blank" rel="noopener noreferrer">Tautan Terkait ↗</a>` : ""}
            </div>
          </div>
        `;
      })
      .join("");

    containerEl.innerHTML = `
      <div class="h-timeline-summary">
        ${buildTimelineSummaryHtml(stages)}
      </div>
      <div class="h-timeline" role="region" aria-label="Garis waktu horizontal tahapan seleksi">
        ${nodesHtml}
      </div>
    `;
  }

  function renderTahapanByIndex(idx) {
    const entry = tahapanData[idx];
    const summaryEl = document.getElementById("tahapan-summary");
    renderVerticalTimeline(els.tahapanList, entry, summaryEl);
    const countEl = document.getElementById("info-count-tahapan");
    if (countEl) {
      const cnt = (entry?.rekrutmen_tahapan || []).filter((s) => s && s.nama).length;
      countEl.textContent = String(cnt);
    }
  }

  async function loadActivePhaseStrip() {
    if (!els.activePhaseStrip && !els.landingTimelineList) return;
    try {
      const payload = await fetchStaticOrGlobal("SSCASN_TAHAPAN", "data/tahapan.json");
      const list = payload?.data || [];
      if (list.length === 0) return;

      const now = Date.now();
      let foundIdx = list.findIndex((ev) => (ev.event_nama || "").includes("Nasional"));
      if (foundIdx < 0) foundIdx = 0;

      defaultTahapanIdx = foundIdx;
      tahapanData = list;

      if (els.landingTahapanSelect) {
        els.landingTahapanSelect.innerHTML = list
          .map((ev, idx) => {
            const label = `${ev.event_nama || "Seleksi"}${ev.rekrutmen_instansi_nama ? ` — ${ev.rekrutmen_instansi_nama}` : ""}`;
            return `<option value="${idx}">${escapeHtml(label)}</option>`;
          })
          .join("");
        els.landingTahapanSelect.value = String(foundIdx);
        renderHorizontalTimeline(els.landingTimelineList, list[foundIdx]);
      }

      const ev = list[foundIdx];
      const stages = (ev.rekrutmen_tahapan || []).filter((s) => s && s.nama);
      const activeStages = stages.filter((s) => {
        const st = parseDateMs(s.tanggal_mulai);
        const en = parseDateMs(s.tanggal_akhir);
        return st !== null && en !== null && now >= st && now <= en;
      });

      const pick = activeStages[activeStages.length - 1] || stages[0];
      if (!pick) return;

      const endMs = parseDateMs(pick.tanggal_akhir);
      const daysLeft = endMs !== null && endMs >= now ? Math.ceil((endMs - now) / 86400000) : null;
      const countdown = daysLeft !== null ? ` · Berakhir ${daysLeft === 0 ? "hari ini" : `${daysLeft} hari lagi`}` : "";

      if (els.landingTimelineSubtitle) {
        els.landingTimelineSubtitle.textContent = `${ev.event_nama || "CASN 2026"}${ev.rekrutmen_instansi_nama ? ` · ${ev.rekrutmen_instansi_nama}` : ""} (${stages.length} tahap)`;
      }
      if (els.activePhaseStrip) {
        els.activePhaseText.innerHTML = `Fase aktif: <strong>${escapeHtml(pick.nama)}</strong> (${escapeHtml(ev.event_nama || "CASN 2026")})${escapeHtml(countdown)}`;
        els.activePhaseStrip.hidden = false;
      }
    } catch {
      // Ignore optional strip errors
    }
  }

  async function openInfoModal() {
    els.infoModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (infoLoaded) return;

    els.tahapanList.innerHTML = "<p class='info-card-summary'>Memuat jadwal resmi BKN...</p>";
    try {
      const [tahapanRes, beritaRes, artikelRes] = await Promise.allSettled([
        fetchStaticOrGlobal("SSCASN_TAHAPAN", "data/tahapan.json"),
        fetchStaticOrGlobal("SSCASN_BERITA", "data/berita.json"),
        fetchStaticOrGlobal("SSCASN_ARTIKEL", "data/artikel.json"),
      ]);

      if (tahapanRes.status === "fulfilled") {
        tahapanData = tahapanRes.value.data || [];
        els.tahapanEventSelect.innerHTML = tahapanData
          .map((ev, idx) => {
            const label = `${ev.event_nama || "Seleksi"}${ev.rekrutmen_instansi_nama ? ` — ${ev.rekrutmen_instansi_nama}` : ""}`;
            return `<option value="${idx}">${escapeHtml(label)}</option>`;
          })
          .join("");
        els.tahapanEventSelect.value = String(defaultTahapanIdx);
        renderTahapanByIndex(defaultTahapanIdx);
      } else {
        els.tahapanList.innerHTML = "<p class='info-card-summary'>Gagal memuat data tahapan.</p>";
      }

      if (beritaRes.status === "fulfilled") {
        const items = beritaRes.value.data || [];
        const bCount = document.getElementById("info-count-berita");
        if (bCount) bCount.textContent = String(items.length);
        els.beritaList.innerHTML = items.length
          ? items
              .map((b) => {
                const href = safeUrl(b.link);
                return `
                <article class="info-card">
                  <p class="info-card-meta">${escapeHtml(b.source || "Berita")} · ${escapeHtml(formatIndoDate(b.pubDate))}</p>
                  <h3 class="info-card-title">${escapeHtml(b.title)}</h3>
                  ${href ? `<a class="info-card-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">Baca Selengkapnya ↗</a>` : ""}
                </article>
              `;
              })
              .join("")
          : "<p class='info-card-summary'>Belum ada berita terbaru.</p>";
      }

      if (artikelRes.status === "fulfilled") {
        const guides = artikelRes.value.data || [];
        const pCount = document.getElementById("info-count-panduan");
        if (pCount) pCount.textContent = String(guides.length);
        els.artikelList.innerHTML = guides
          .map((g) => {
            const href = safeUrl(g.link);
            return `
            <article class="info-card">
              <p class="info-card-meta">${escapeHtml(g.category || "Panduan")}</p>
              <h3 class="info-card-title">${escapeHtml(g.title)}</h3>
              <p class="info-card-summary">${escapeHtml(g.summary)}</p>
              ${href ? `<a class="info-card-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(g.linkLabel || "Pelajari")} ↗</a>` : ""}
            </article>
          `;
          })
          .join("");
      }

      infoLoaded = true;
    } catch {
      els.tahapanList.innerHTML = "<p class='info-card-summary'>Gagal memuat pusat informasi.</p>";
    }
  }

  function closeInfoModal() {
    els.infoModal.hidden = true;
    document.body.style.overflow = "";
  }

  function populateDetailTarget(target, item) {
    target.eventEl.textContent = item.nama_event || "Seleksi CASN 2026";
    target.titleEl.textContent = item.nama_jabatan || "Detail Formasi";
    target.agencyEl.textContent = `${item.instansi || "—"} · ${item.lokasi_formasi || "—"}`;

    const specs = [
      { label: "Jenis Pengadaan", value: item.jenis_pengadaan || "—" },
      { label: "Jenis Formasi", value: item.jenis_formasi || "—" },
      { label: "Jumlah Kebutuhan", value: `${formatNumber(item.jumlah)} formasi` },
      { label: "Kode Jabatan", value: item.jabatan_kode || "—" },
      { label: "Pendidikan", value: item._eduTokens.length > 4 ? `${item._eduTokens.slice(0, 4).join(" · ")} (+${item._eduTokens.length - 4} jurusan lainnya)` : (item.nama_pendidikan || item.group_pendidikan || "Sesuai persyaratan"), fullList: item._eduTokens.length > 4 ? item._eduTokens : null },
      { label: "Batas Usia", value: item.usia_min || item.usia_max ? `${item.usia_min ?? "?"} – ${item.usia_max ?? "?"} tahun` : "—" },
      { label: "Rentang Penghasilan", value: formatSalaryRange(item.penghasilan_min, item.penghasilan_max) },
      { label: "Butuh STR", value: item.is_butuh_str ? "Ya" : "Tidak / Tidak ada keterangan" },
    ];

    target.specsEl.innerHTML = specs
      .map(
        (s) => `
        <div class="spec-box">
          <span class="spec-label">${escapeHtml(s.label)}</span>
          <span class="spec-val">${escapeHtml(s.value)}</span>
          ${
            s.fullList
              ? `<details class="edu-details"><summary>Lihat semua ${s.fullList.length} jurusan</summary><p class="edu-details-list">${escapeHtml(s.fullList.join(" · "))}</p></details>`
              : ""
          }
        </div>
      `
      )
      .join("");

    if (item.jobdesc) {
      target.jobdescBlockEl.hidden = false;
      target.jobdescEl.textContent = item.jobdesc;
    } else {
      target.jobdescBlockEl.hidden = true;
    }

    renderChecklistInto(target.reqProgressEl, target.reqListEl, item.id, item.persyaratan_ids || []);

    const entry = getFlagEntry(item.id);
    target.noteInputEl.value = entry.note || "";
    syncFlagButtonsIn(target.root, item.id);

    if (target.compareBtnEl) {
      const isComp = state.compareIds.includes(item.id);
      target.compareBtnEl.classList.toggle("is-selected", isComp);
      target.compareBtnEl.textContent = isComp ? "Dipilih" : "Bandingkan";
    }
  }

  function openModal(id) {
    const item = state.byId.get(id);
    if (!item) return;

    state.activeModalId = id;
    syncUrlFromState();
    populateDetailTarget(
      {
        root: els.modal,
        eventEl: els.modalEvent,
        titleEl: els.modalTitle,
        agencyEl: els.modalAgency,
        specsEl: els.modalSpecs,
        jobdescBlockEl: els.modalJobdescBlock,
        jobdescEl: els.modalJobdesc,
        reqProgressEl: els.modalReqProgress,
        reqListEl: els.modalRequirements,
        noteInputEl: els.modalNoteInput,
      },
      item
    );

    els.modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function renderChecklistInto(progressEl, listEl, formasiId, reqIds) {
    if (reqIds.length === 0) {
      progressEl.textContent = "0/0";
      listEl.innerHTML = "<li>Tidak ada rincian persyaratan tambahan pada API.</li>";
      return;
    }

    const checkedSet = new Set(Array.isArray(state.checklists[formasiId]) ? state.checklists[formasiId] : []);
    let doneCount = 0;

    listEl.innerHTML = reqIds
      .map((rid) => {
        const req = state.persyaratanDict[rid];
        if (!req) return "";
        const isChecked = checkedSet.has(rid);
        if (isChecked) doneCount++;
        return `
          <li>
            <label class="req-check-item ${isChecked ? "is-checked" : ""}">
              <input type="checkbox" data-req-id="${escapeHtml(rid)}" ${isChecked ? "checked" : ""} />
              <span>${escapeHtml(req.nama)}</span>
            </label>
          </li>
        `;
      })
      .join("");

    progressEl.textContent = `${doneCount}/${reqIds.length} siap`;
  }

  function toggleRequirementCheck(formasiId, reqId, checked) {
    const curr = new Set(Array.isArray(state.checklists[formasiId]) ? state.checklists[formasiId] : []);
    if (checked) curr.add(reqId);
    else curr.delete(reqId);

    if (curr.size === 0) {
      delete state.checklists[formasiId];
    } else {
      state.checklists[formasiId] = Array.from(curr);
    }
    writeJsonStorage(CHECKLIST_STORAGE_KEY, state.checklists);

    const item = state.byId.get(formasiId);
    if (item) {
      if (state.activeModalId === formasiId) {
        renderChecklistInto(els.modalReqProgress, els.modalRequirements, formasiId, item.persyaratan_ids || []);
      }
      renderCards();
    }
  }

  function syncFlagButtonsIn(containerEl, id) {
    if (!containerEl) return;
    const flag = getFlagEntry(id).flag || "";
    containerEl.querySelectorAll("[data-modal-flag]").forEach((btn) => {
      const val = btn.getAttribute("data-modal-flag");
      btn.classList.toggle("is-selected", val !== "" && val === flag);
    });
  }

  function closeModal() {
    els.modal.hidden = true;
    state.activeModalId = null;
    syncUrlFromState();
    document.body.style.overflow = "";
  }

  function copyTextWithFeedback(_btn, text, message = "Tautan disalin ke clipboard.") {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(() => {
      showToast(message);
    }).catch(() => {});
  }

  function exportFlagged(format) {
    const stamp = new Date().toISOString().slice(0, 10);

    if (format === "json") {
      const backup = {
        version: 1,
        exported_at: new Date().toISOString(),
        flags: state.flags,
        checklists: state.checklists,
        profile: { edu: state.edu, age: state.age },
      };
      downloadFile(
        `sscasn-backup-${stamp}.json`,
        JSON.stringify(backup, null, 2),
        "application/json;charset=utf-8"
      );
      return;
    }

    const flaggedItems = state.raw
      .filter((item) => {
        const entry = state.flags[item.id];
        return entry && (entry.flag || entry.note);
      })
      .map((item) => {
        const entry = state.flags[item.id];
        return {
          flag: entry.flag || "",
          catatan: entry.note || "",
          id: item.id,
          nama_event: item.nama_event,
          instansi: item.instansi,
          nama_jabatan: item.nama_jabatan,
          lokasi_formasi: item.lokasi_formasi,
          jenis_pengadaan: item.jenis_pengadaan,
          jenis_formasi: item.jenis_formasi,
          jumlah: item.jumlah,
          nama_pendidikan: item.nama_pendidikan,
          penghasilan_min: item.penghasilan_min,
          penghasilan_max: item.penghasilan_max,
        };
      });

    if (flaggedItems.length === 0) {
      showToast("Belum ada formasi yang ditandai atau diberi catatan.");
      return;
    }

    const headers = Object.keys(flaggedItems[0]);
    const csvRows = [
      headers.join(","),
      ...flaggedItems.map((row) =>
        headers.map((h) => csvCell(row[h])).join(",")
      ),
    ];
    downloadFile(
      `sscasn-flagged-${stamp}.csv`,
      "\uFEFF" + csvRows.join("\r\n"),
      "text/csv;charset=utf-8"
    );
  }

  function importBackupFile(file) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("Ukuran file backup terlalu besar (maks. 2 MB).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("Format backup tidak valid.");
        }

        const isKnownKey = (k) =>
          k !== "__proto__" &&
          k !== "constructor" &&
          k !== "prototype" &&
          (state.byId.size === 0 || state.byId.has(k));

        const allowedFlags = new Set(["", "priority", "target", "ignored"]);
        if (parsed.flags && typeof parsed.flags === "object" && !Array.isArray(parsed.flags)) {
          for (const [k, v] of Object.entries(parsed.flags)) {
            if (!isKnownKey(k) || !v || typeof v !== "object") continue;
            const flagVal = allowedFlags.has(v.flag) ? v.flag : "";
            const noteVal = typeof v.note === "string" ? v.note : "";
            if (flagVal || noteVal.trim()) {
              state.flags[k] = { flag: flagVal, note: noteVal };
            }
          }
          writeJsonStorage(FLAGS_STORAGE_KEY, state.flags);
        }

        if (parsed.checklists && typeof parsed.checklists === "object" && !Array.isArray(parsed.checklists)) {
          for (const [k, v] of Object.entries(parsed.checklists)) {
            if (!isKnownKey(k) || !Array.isArray(v)) continue;
            state.checklists[k] = v.filter((x) => typeof x === "string");
          }
          writeJsonStorage(CHECKLIST_STORAGE_KEY, state.checklists);
        }

        if (parsed.profile && typeof parsed.profile === "object" && !Array.isArray(parsed.profile)) {
          if (typeof parsed.profile.edu === "string") {
            state.edu = parsed.profile.edu;
            els.filterEdu.value = state.edu;
          }
          if (typeof parsed.profile.age === "string" || typeof parsed.profile.age === "number") {
            state.age = String(parsed.profile.age);
            els.profileAge.value = state.age;
          }
          saveProfilePrefs();
        }

        updateFlagCounts();
        applyFiltersAndRender(false);
        showToast("Backup JSON berhasil dipulihkan.");
      } catch {
        showToast("File JSON tidak valid atau rusak.");
      }
    };
    reader.readAsText(file);
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function resetAllFilters() {
    state.search = "";
    state.sort = "default";
    state.event = "";
    state.pengadaan = "";
    state.formasi = "";
    state.instansi = "";
    state.lokasi = "";
    state.region = "";
    state.edu = "";
    state.age = "";
    state.hasSalary = false;
    state.highSalaryOnly = false;
    state.bigQuotaOnly = false;
    state.noStrOnly = false;
    state.disabilitasOnly = false;
    state.hideIgnored = true;
    state.flagTab = "all";

    els.searchInput.value = "";
    els.clearSearchBtn.hidden = true;
    els.sortSelect.value = "default";
    els.filterEvent.value = "";
    els.filterPengadaan.value = "";
    els.filterFormasi.value = "";
    els.filterInstansi.value = "";
    els.filterLokasi.value = "";
    els.filterEdu.value = "";
    els.profileAge.value = "";
    els.filterHasSalary.checked = false;
    els.presetHighSalary.checked = false;
    els.presetBigQuota.checked = false;
    els.presetNoStr.checked = false;
    els.filterDisabilitas.checked = false;
    els.filterHideIgnored.checked = true;

    saveProfilePrefs();
    syncFlagTabButtons();
    applyFiltersAndRender(true);
  }

  function syncFlagTabButtons() {
    document.querySelectorAll("[data-flag-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-flag-tab") === state.flagTab);
    });
  }

  function bindEvents() {
    let debounceTimer = null;
    els.searchInput.addEventListener("input", (e) => {
      const val = e.target.value;
      els.clearSearchBtn.hidden = val.length === 0;
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state.search = val;
        applyFiltersAndRender(true);
      }, 160);
    });

    els.clearSearchBtn.addEventListener("click", () => {
      els.searchInput.value = "";
      els.clearSearchBtn.hidden = true;
      state.search = "";
      applyFiltersAndRender(true);
      els.searchInput.focus();
    });

    els.sortSelect.addEventListener("change", (e) => {
      state.sort = e.target.value;
      applyFiltersAndRender(true);
    });

    els.filterEvent.addEventListener("change", (e) => {
      state.event = e.target.value;
      applyFiltersAndRender(true);
    });

    els.filterPengadaan.addEventListener("change", (e) => {
      state.pengadaan = e.target.value;
      applyFiltersAndRender(true);
    });

    els.filterFormasi.addEventListener("change", (e) => {
      state.formasi = e.target.value;
      applyFiltersAndRender(true);
    });

    els.filterInstansi.addEventListener("change", (e) => {
      state.instansi = e.target.value;
      applyFiltersAndRender(true);
    });

    let lokasiTimer = null;
    els.filterLokasi.addEventListener("input", (e) => {
      clearTimeout(lokasiTimer);
      lokasiTimer = setTimeout(() => {
        state.lokasi = e.target.value;
        applyFiltersAndRender(true);
      }, 160);
    });

    let eduTimer = null;
    els.filterEdu.addEventListener("input", (e) => {
      clearTimeout(eduTimer);
      eduTimer = setTimeout(() => {
        state.edu = e.target.value;
        saveProfilePrefs();
        applyFiltersAndRender(true);
      }, 160);
    });

    els.profileAge.addEventListener("input", (e) => {
      state.age = e.target.value;
      saveProfilePrefs();
      applyFiltersAndRender(true);
    });

    els.filterHasSalary.addEventListener("change", (e) => {
      state.hasSalary = e.target.checked;
      applyFiltersAndRender(true);
    });

    els.presetHighSalary.addEventListener("change", (e) => {
      state.highSalaryOnly = e.target.checked;
      applyFiltersAndRender(true);
    });

    els.presetBigQuota.addEventListener("change", (e) => {
      state.bigQuotaOnly = e.target.checked;
      applyFiltersAndRender(true);
    });

    els.presetNoStr.addEventListener("change", (e) => {
      state.noStrOnly = e.target.checked;
      applyFiltersAndRender(true);
    });

    els.filterDisabilitas.addEventListener("change", (e) => {
      state.disabilitasOnly = e.target.checked;
      applyFiltersAndRender(true);
    });

    els.filterHideIgnored.addEventListener("change", (e) => {
      state.hideIgnored = e.target.checked;
      applyFiltersAndRender(true);
    });

    document.querySelectorAll("[data-flag-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.flagTab = btn.getAttribute("data-flag-tab") || "all";
        syncFlagTabButtons();
        closeMobileDrawer();
        applyFiltersAndRender(true);
      });
    });

    els.copyFilterLinkBtn.addEventListener("click", () => {
      copyTextWithFeedback(els.copyFilterLinkBtn, window.location.href, "Link filter disalin ke clipboard.");
    });

    els.toggleAdvancedBtn.addEventListener("click", () => {
      const isHidden = els.advancedControls.hidden;
      els.advancedControls.hidden = !isHidden;
      els.toggleAdvancedBtn.setAttribute("aria-expanded", String(isHidden));
    });

    els.toggleMapBtn.addEventListener("click", () => {
      const isHidden = els.mapBody.hidden;
      els.mapBody.hidden = !isHidden;
      els.toggleMapBtn.setAttribute("aria-expanded", String(isHidden));
      els.toggleMapBtn.textContent = isHidden ? "Sembunyikan Peta" : "Tampilkan Peta";
      if (isHidden) renderIndonesiaMap();
    });

    const toggleRegion = (code) => {
      state.region = state.region === code ? "" : code;
      if (!state.region) {
        state.lokasi = "";
        els.filterLokasi.value = "";
      }
      applyFiltersAndRender(true);
    };

    els.mapResetRegionBtn.addEventListener("click", () => {
      state.region = "";
      state.lokasi = "";
      els.filterLokasi.value = "";
      applyFiltersAndRender(true);
    });

    els.mapDetailList.addEventListener("click", (e) => {
      const regBtn = e.target.closest("[data-detail-region]");
      if (regBtn) {
        state.region = regBtn.getAttribute("data-detail-region") || "";
        applyFiltersAndRender(true);
        return;
      }
      const lokBtn = e.target.closest("[data-detail-lokasi]");
      if (lokBtn) {
        const val = lokBtn.getAttribute("data-detail-lokasi") || "";
        state.lokasi = state.lokasi.trim().toLowerCase() === val.toLowerCase() ? "" : val;
        els.filterLokasi.value = state.lokasi;
        applyFiltersAndRender(true);
      }
    });

    els.mapPusatBtn.addEventListener("click", () => toggleRegion("PUSAT"));

    els.indonesiaMapSvg.addEventListener("click", (e) => {
      const pathEl = e.target.closest("[data-region-code]");
      if (!pathEl) return;
      toggleRegion(pathEl.getAttribute("data-region-code"));
    });

    els.indonesiaMapSvg.addEventListener("mouseover", (e) => {
      const pathEl = e.target.closest("[data-region-code]");
      if (!pathEl) return;
      const code = pathEl.getAttribute("data-region-code");
      const name = REGION_NAMES.get(code) || code;
      const cnt = Number(pathEl.dataset.count || 0);
      const q = Number(pathEl.dataset.quota || 0);
      els.mapTooltip.textContent = `${name}: ${formatNumber(cnt)} formasi (${formatNumber(q)} kebutuhan)`;
      els.mapTooltip.hidden = false;
    });

    els.indonesiaMapSvg.addEventListener("mouseleave", () => {
      els.mapTooltip.hidden = true;
    });

    els.toggleAnalyticsBtn.addEventListener("click", () => {
      const isHidden = els.analyticsBody.hidden;
      els.analyticsBody.hidden = !isHidden;
      els.toggleAnalyticsBtn.setAttribute("aria-expanded", String(isHidden));
      els.toggleAnalyticsBtn.textContent = isHidden ? "Sembunyikan Statistik" : "Tampilkan Statistik";
      if (isHidden) renderAnalytics();
    });

    els.analyticsTopAgencies.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-analytics-instansi]");
      if (!btn) return;
      const val = btn.getAttribute("data-analytics-instansi") || "";
      state.instansi = state.instansi === val ? "" : val;
      els.filterInstansi.value = state.instansi;
      applyFiltersAndRender(true);
      showToast(state.instansi ? `Filter instansi: ${state.instansi} (${formatNumber(state.filtered.length)} formasi)` : "Filter instansi dihapus");
    });

    els.analyticsPengadaan.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-analytics-pengadaan]");
      if (!btn) return;
      const val = btn.getAttribute("data-analytics-pengadaan") || "";
      state.pengadaan = state.pengadaan === val ? "" : val;
      els.filterPengadaan.value = state.pengadaan;
      applyFiltersAndRender(true);
      showToast(state.pengadaan ? `Filter pengadaan: ${state.pengadaan} (${formatNumber(state.filtered.length)} formasi)` : "Filter pengadaan dihapus");
    });

    els.activeFilterChips.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-chip-idx]");
      if (!chip) return;
      const idx = Number(chip.getAttribute("data-chip-idx"));
      const fn = els.activeFilterChips._clearHandlers?.[idx];
      if (fn) {
        fn();
        applyFiltersAndRender(true);
      }
    });

    els.scrollTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    window.addEventListener(
      "scroll",
      () => {
        els.scrollTopBtn.hidden = window.scrollY < 480;
      },
      { passive: true }
    );

    els.resetFiltersBtn.addEventListener("click", resetAllFilters);
    els.emptyResetBtn.addEventListener("click", resetAllFilters);
    const backupMenu = document.getElementById("backup-menu");
    els.exportCsvBtn.addEventListener("click", () => exportFlagged("csv"));
    els.exportJsonBtn.addEventListener("click", () => {
      if (backupMenu) backupMenu.open = false;
      exportFlagged("json");
    });

    els.importJsonBtn.addEventListener("click", () => {
      if (backupMenu) backupMenu.open = false;
      els.importJsonInput.click();
    });
    document.addEventListener("click", (e) => {
      if (backupMenu?.open && !backupMenu.contains(e.target)) {
        backupMenu.open = false;
      }
    });
    els.importJsonInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) importBackupFile(file);
      e.target.value = "";
    });

    els.cardsGrid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-id]");
      if (!card) return;
      const id = card.getAttribute("data-id");
      const btn = e.target.closest("button");
      const action = btn?.getAttribute("data-action");

      if (action === "flag") {
        setFlag(id, btn.getAttribute("data-flag") || "");
      } else if (action === "compare") {
        toggleCompare(id);
      } else if (action === "detail" || (!btn && isSplitDesktopActive())) {
        if (isSplitDesktopActive()) {
          selectSplitItem(id);
        } else {
          openModal(id);
        }
      }
    });

    document.querySelectorAll("[data-view-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-view-mode") === "split" ? "split" : "grid";
        state.viewMode = mode;
        try {
          localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
        } catch {
          // ignore
        }
        syncViewModeButtons();
        renderCards();
      });
    });

    window.matchMedia("(max-width: 900px)").addEventListener("change", () => {
      renderCards();
    });

    const bindDetailSurface = (rootEl, noteEl, reqEl, getIdFn) => {
      if (!rootEl) return;
      rootEl.querySelectorAll("[data-modal-flag]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = getIdFn();
          if (id) setModalFlagExplicit(id, btn.getAttribute("data-modal-flag") || "");
        });
      });
      noteEl?.addEventListener("input", (e) => {
        const id = getIdFn();
        if (id) setNote(id, e.target.value);
      });
      reqEl?.addEventListener("change", (e) => {
        const cb = e.target.closest("input[data-req-id]");
        const id = getIdFn();
        if (cb && id) toggleRequirementCheck(id, cb.getAttribute("data-req-id"), cb.checked);
      });
    };

    bindDetailSurface(els.modal, els.modalNoteInput, els.modalRequirements, () => state.activeModalId);
    bindDetailSurface(els.splitDetailPane, els.splitNoteInput, els.splitRequirements, () => state.selectedSplitId);

    els.splitCompareBtn?.addEventListener("click", () => {
      if (state.selectedSplitId) toggleCompare(state.selectedSplitId);
    });

    els.splitCopyLinkBtn?.addEventListener("click", () => {
      if (!state.selectedSplitId) return;
      const url = new URL(window.location.href);
      url.searchParams.set("id", state.selectedSplitId);
      copyTextWithFeedback(els.splitCopyLinkBtn, url.toString(), "Tautan formasi disalin ke clipboard.");
    });

    const handlePageClick = (e) => {
      const btn = e.target.closest("[data-page]");
      if (!btn || btn.disabled) return;
      const nextPage = Number(btn.getAttribute("data-page"));
      if (!Number.isFinite(nextPage)) return;
      state.page = nextPage;
      renderCards();
      renderPagination();
      window.scrollTo({ top: 240, behavior: "smooth" });
    };

    els.paginationTop.addEventListener("click", handlePageClick);
    els.paginationBottom.addEventListener("click", handlePageClick);

    els.modalCloseBtn.addEventListener("click", closeModal);
    els.modal.addEventListener("click", (e) => {
      if (e.target === els.modal) closeModal();
    });

    els.modalCopyLinkBtn.addEventListener("click", () => {
      copyTextWithFeedback(els.modalCopyLinkBtn, window.location.href, "Tautan formasi disalin ke clipboard.");
    });

    els.openCompareBtn.addEventListener("click", openCompareModal);
    els.clearCompareBtn.addEventListener("click", () => {
      state.compareIds = [];
      updateCompareDock();
      renderCards();
    });
    els.compareCloseBtn.addEventListener("click", closeCompareModal);
    els.compareModal.addEventListener("click", (e) => {
      if (e.target === els.compareModal) closeCompareModal();
    });

    els.openInfoBtn.addEventListener("click", openInfoModal);
    els.activePhaseStrip?.addEventListener("click", () => {
      if (els.timelineBody.hidden) {
        els.timelineBody.hidden = false;
        els.toggleTimelineBtn.setAttribute("aria-expanded", "true");
        els.toggleTimelineBtn.textContent = "Minimize";
      }
      els.timelineSection?.scrollIntoView({ behavior: "smooth", block: "start" });
      els.landingTimelineList?.querySelector(".h-node.is-active")?.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    });

    els.toggleTimelineBtn?.addEventListener("click", () => {
      const isHidden = els.timelineBody.hidden;
      els.timelineBody.hidden = !isHidden;
      els.toggleTimelineBtn.setAttribute("aria-expanded", String(isHidden));
      els.toggleTimelineBtn.textContent = isHidden ? "Minimize" : "Tampilkan Timeline";
      if (isHidden) {
        els.landingTimelineList?.querySelector(".h-node.is-active")?.scrollIntoView({
          behavior: "smooth",
          inline: "center",
          block: "nearest",
        });
      }
    });

    els.landingTahapanSelect?.addEventListener("change", (e) => {
      const idx = Number(e.target.value);
      const ev = tahapanData[idx];
      renderHorizontalTimeline(els.landingTimelineList, ev);
      if (ev && els.landingTimelineSubtitle) {
        const stagesCount = (ev.rekrutmen_tahapan || []).filter((s) => s && s.nama).length;
        els.landingTimelineSubtitle.textContent = `${ev.event_nama || "CASN 2026"}${ev.rekrutmen_instansi_nama ? ` · ${ev.rekrutmen_instansi_nama}` : ""} (${stagesCount} tahap)`;
      }
    });
    els.mobileOpenInfoBtn.addEventListener("click", () => {
      closeMobileDrawer();
      openInfoModal();
    });
    els.infoCloseBtn.addEventListener("click", closeInfoModal);
    els.infoModal.addEventListener("click", (e) => {
      if (e.target === els.infoModal) closeInfoModal();
    });
    els.tahapanEventSelect.addEventListener("change", (e) => {
      renderTahapanByIndex(Number(e.target.value));
    });
    els.infoModal.querySelectorAll("[data-info-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetTab = btn.getAttribute("data-info-tab");
        els.infoModal.querySelectorAll("[data-info-tab]").forEach((b) => {
          const active = b.getAttribute("data-info-tab") === targetTab;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", String(active));
        });
        ["tahapan", "berita", "panduan"].forEach((name) => {
          const panel = document.getElementById(`info-panel-${name}`);
          if (panel) panel.hidden = name !== targetTab;
        });
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!els.modal.hidden) closeModal();
        if (!els.compareModal.hidden) closeCompareModal();
        if (!els.infoModal.hidden) closeInfoModal();
        return;
      }

      const tag = document.activeElement?.tagName;
      const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if ((e.key === "/" && !isTyping) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        els.searchInput.focus();
        els.searchInput.select();
      }
    });

    els.themeToggle.addEventListener("click", toggleTheme);

    els.mobileMenuBtn.addEventListener("click", () => {
      const isOpen = els.mobileDrawer.classList.toggle("is-open");
      els.mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
      els.mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
    });
  }

  function closeMobileDrawer() {
    els.mobileDrawer.classList.remove("is-open");
    els.mobileMenuBtn.setAttribute("aria-expanded", "false");
    els.mobileDrawer.setAttribute("aria-hidden", "true");
  }

  function setupScrollReveal() {
    const targets = document.querySelectorAll(".reveal-on-scroll");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08 }
    );

    targets.forEach((el) => observer.observe(el));
  }

  async function loadDataset() {
    els.resultsSummary.textContent = "Memuat data formasi...";

    let payload = window.SSCASN_FORMASI;
    let statusPayload = window.SSCASN_STATUS || null;
    if (!payload) {
      const [formasiRes, statusRes] = await Promise.all([
        fetch("data/formasi.json"),
        fetch("data/status.json").catch(() => null),
      ]);
      if (!formasiRes.ok) throw new Error(`HTTP ${formasiRes.status}`);
      payload = await formasiRes.json();
      if (statusRes && statusRes.ok) {
        statusPayload = await statusRes.json().catch(() => null);
      }
    }

    state.persyaratanDict = payload.persyaratan_dict || {};
    state.raw = (payload.data || []).map((item) => {
      const eduTokens = (item.nama_pendidikan || "")
        .split("|")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

      const regionCode = resolveRegionCode(item.lokasi_formasi);
      const isDisabilitas =
        item.is_disabilitas === 1 ||
        item.is_disabilitas === true ||
        Boolean(item.jenis_formasi && item.jenis_formasi.toLowerCase().includes("disabilitas"));
      const enriched = {
        ...item,
        _regionCode: regionCode,
        _districtLabel: extractDistrictLabel(item.lokasi_formasi, regionCode),
        _lokasiLower: (item.lokasi_formasi || "").toLowerCase(),
        _eduUpper: (item.nama_pendidikan || item.group_pendidikan || "").toUpperCase(),
        _isDisabilitas: isDisabilitas,
        _eduTokens: eduTokens,
        _searchText: [
          item.nama_jabatan,
          item.instansi,
          item.lokasi_formasi,
          item.nama_pendidikan,
          item.group_pendidikan,
          item.jabatan_kode,
          item.jenis_pengadaan,
          item.jenis_formasi,
          item.nama_event,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase(),
      };
      state.byId.set(item.id, enriched);
      return enriched;
    });

    const fmtShort = (iso) =>
      new Date(iso).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      });

    if (payload.collected_at && statusPayload?.checked_at) {
      els.statCollectedAt.textContent = `Data ${fmtShort(payload.collected_at)} · Dicek ${fmtShort(statusPayload.checked_at)}`;
    } else if (payload.collected_at) {
      els.statCollectedAt.textContent = `Diperbarui ${fmtShort(payload.collected_at)}`;
    } else {
      els.statCollectedAt.textContent = "Data lokal siap digunakan";
    }

    populateFacets();
    const deepLinkId = restoreProfileAndUrl();
    updateFlagCounts();
    updateCompareDock();
    applyFiltersAndRender(true);

    if (deepLinkId && state.byId.has(deepLinkId)) {
      openModal(deepLinkId);
    }
    loadActivePhaseStrip();
  }

  function initAdvancedToggle() {
    const isSmall = window.matchMedia("(max-width: 768px)").matches;
    els.advancedControls.hidden = isSmall;
    els.toggleAdvancedBtn.setAttribute("aria-expanded", String(!isSmall));
  }

  initTheme();
  initAdvancedToggle();
  syncViewModeButtons();
  bindEvents();
  setupScrollReveal();
  loadDataset().catch((err) => {
    console.error("Gagal memuat dataset formasi:", err);
    els.resultsSummary.textContent = "Gagal memuat data/formasi.js atau data/formasi.json.";
    els.statCollectedAt.textContent = "Data belum tersedia";
  });
})();
