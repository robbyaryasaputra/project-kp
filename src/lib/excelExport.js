import XLSXStyle from "xlsx-js-style";

const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

// 7 Kecamatan resmi Kota Dumai (urutan tetap meski sheet kosong)
const KECAMATAN_ORDER = [
  "DUMAI TIMUR",
  "BUKIT KAPUR",
  "DUMAI BARAT",
  "SUNGAI SEMBILAN",
  "MEDANG KAMPAI",
  "DUMAI SELATAN",
  "DUMAI KOTA",
];

/**
 * Convert a date/timestamp into a YYYY-MM key in WIB (Asia/Jakarta).
 * @param {string|Date} dateInput
 * @returns {string|null}
 */
export function getMonthKey(dateInput = new Date()) {
  const dateKey = getDateKey(dateInput);
  return dateKey ? dateKey.slice(0, 7) : null;
}

/**
 * Convert a date/timestamp into a YYYY-MM-DD key in WIB (Asia/Jakarta).
 * @param {string|Date} dateInput
 * @returns {string|null}
 */
export function getDateKey(dateInput = new Date()) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return null;

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  return year && month && day ? `${year}-${month}-${day}` : null;
}

/**
 * Return first and last YYYY-MM-DD bounds for a YYYY-MM month key.
 * @param {string} monthKey
 * @returns {{ min: string, max: string } | null}
 */
export function getMonthBounds(monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return null;
  const [yearStr, monthStr] = monthKey.split("-");
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    min: `${yearStr}-${monthStr}-01`,
    max: `${yearStr}-${monthStr}-${String(lastDay).padStart(2, "0")}`,
  };
}

/**
 * Format YYYY-MM into an Indonesian month label (e.g. "Desember 2026").
 * @param {string} monthKey
 * @returns {string}
 */
export function formatMonthLabel(monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return "Semua Bulan";
  const [year, monthStr] = monthKey.split("-");
  const idx = parseInt(monthStr, 10) - 1;
  const name = MONTH_NAMES_ID[idx] || monthStr;
  return `${name} ${year}`;
}

/**
 * Build a distinct Excel filename per month, date range, and status filter.
 * @param {{ monthKey?: string | null, startDate?: string, endDate?: string, statusFilter?: string }} params
 * @returns {string}
 */
export function buildMonthlyExcelFilename({
  monthKey = null,
  startDate = "",
  endDate = "",
  statusFilter = "approved",
} = {}) {
  const statusSuffix =
    statusFilter === "all"
      ? "_Semua_Status"
      : statusFilter === "pending"
        ? "_Pending"
        : statusFilter === "rejected"
          ? "_Ditolak"
          : "";

  if (startDate && endDate) {
    const rangePart = startDate === endDate ? startDate : `${startDate}_sd_${endDate}`;
    return `Rekap_BPJS_${rangePart}${statusSuffix}.xlsx`;
  }

  if (startDate) {
    return `Rekap_BPJS_Mulai_${startDate}${statusSuffix}.xlsx`;
  }

  if (endDate) {
    return `Rekap_BPJS_Sampai_${endDate}${statusSuffix}.xlsx`;
  }

  if (monthKey && /^\d{4}-\d{2}$/.test(monthKey)) {
    const monthIdx = parseInt(monthKey.split("-")[1], 10) - 1;
    const monthName = MONTH_NAMES_ID[monthIdx] || monthKey.split("-")[1];
    return `Rekap_BPJS_${monthKey}_${monthName}${statusSuffix}.xlsx`;
  }

  const today = getDateKey(new Date()) || new Date().toISOString().slice(0, 10);
  return `Rekap_BPJS_Semua_Bulan_${today}${statusSuffix}.xlsx`;
}

/**
 * Export applicants data to Excel (.xlsx) with official BPJS format.
 * - Setiap kecamatan mendapat sheet tersendiri (tab terpisah).
 * - Sheet "SEMUA DATA" berisi seluruh data pada periode tersebut.
 * - Header row: UPPERCASE, background kuning, bold.
 * - Nama file dan isi difilter berdasarkan bulan & rentang tanggal jika dipilih.
 * @param {Array} data - Array of applicant objects from Supabase
 * @param {{ monthKey?: string | null, startDate?: string, endDate?: string, statusFilter?: string, fileName?: string }} [options]
 * @returns {string} The generated filename
 */
export function exportToExcel(data, options = {}) {
  // Helper: uppercase a string value, leave non-strings untouched
  const up = (val) =>
    typeof val === "string" && val ? val.toUpperCase() : val;

  // Column definitions — key = header label (UPPERCASE), value fn = data getter
  const columns = [
    { header: "NO KK", get: (i) => i.family_card_number ? String(i.family_card_number) : "" },
    { header: "JUMLAH DIGIT KK", get: (i) => i.family_card_number ? String(i.family_card_number).length : 0 },
    { header: "NIK", get: (i) => i.nik ? String(i.nik) : "" },
    { header: "JUMLAH DIGIT NIK", get: (i) => i.nik ? String(i.nik).length : 0 },
    { header: "NAMA LENGKAP", get: (i) => up(i.full_name) },
    {
      header: "PISAT",
      subHeader: "1 = Peserta\n2 = Suami\n3 = Istri\n4 = Anak\n5 = Lainnya",
      get: (i) => up(i.pisat_code),
    },
    { header: "TEMPAT LAHIR", get: (i) => up(i.birth_place) },
    { header: "TGL LAHIR", get: (i) => i.birth_date },
    { header: "JENIS KELAMIN", subHeader: "1=L\n2=P", get: (i) => getGenderCode(i.gender) },
    {
      header: "STATUS KAWIN",
      subHeader: "0=TD\n1=B\n2=K\n3=C",
      get: (i) => getMaritalStatusCode(i.marital_status),
    },
    { header: "ALAMAT TEMPAT TINGGAL", get: (i) => up(i.address) },
    { header: "RT", get: (i) => i.rt },
    { header: "RW", get: (i) => i.rw },
    { header: "KODE POS", get: (i) => i.postal_code },
    { header: "NAMA KECAMATAN", get: (i) => up(i.district) },
    { header: "NAMA DESA", get: (i) => up(i.village) },
    { header: "NAMA FASKES TK.I", get: (i) => up(i.facility_name) },
    {
      header: "KETERANGAN",
      get: (i) => up(
        i.notes && i.notes.trim()
          ? i.notes.trim()
          : i.status === "approved" ? "DISETUJUI" : i.status || ""
      ),
    },
  ];

  // Header style: yellow background + bold + center aligned
  const headerStyle = {
    font: { bold: true, name: "Arial", sz: 11 },
    fill: { fgColor: { rgb: "FFFF00" }, patternType: "solid" },
    alignment: { horizontal: "center", vertical: "center", wrapText: true },
    border: {
      top: { style: "thin", color: { rgb: "000000" } },
      bottom: { style: "thin", color: { rgb: "000000" } },
      left: { style: "thin", color: { rgb: "000000" } },
      right: { style: "thin", color: { rgb: "000000" } },
    },
  };

  // Sub-header legend style: soft blue-gray fill + bold + center aligned + wrapped
  const subHeaderStyle = {
    font: { bold: true, name: "Arial", sz: 9 },
    fill: { fgColor: { rgb: "D9E1F2" }, patternType: "solid" },
    alignment: { horizontal: "center", vertical: "center", wrapText: true },
    border: {
      top: { style: "thin", color: { rgb: "000000" } },
      bottom: { style: "thin", color: { rgb: "000000" } },
      left: { style: "thin", color: { rgb: "000000" } },
      right: { style: "thin", color: { rgb: "000000" } },
    },
  };

  // Data cell style: thin border
  const dataStyle = {
    font: { name: "Arial", sz: 10 },
    border: {
      top: { style: "thin", color: { rgb: "CCCCCC" } },
      bottom: { style: "thin", color: { rgb: "CCCCCC" } },
      left: { style: "thin", color: { rgb: "CCCCCC" } },
      right: { style: "thin", color: { rgb: "CCCCCC" } },
    },
  };

  /**
   * Build a styled worksheet from a subset of data rows.
   */
  const buildSheet = (rows) => {
    const ws = {};
    const nCols = columns.length;
    const nRows = rows.length;

    // Header row (row 0) & code legend row (row 1)
    columns.forEach((col, c) => {
      ws[XLSXStyle.utils.encode_cell({ r: 0, c })] = {
        v: col.header, t: "s", s: headerStyle,
      };
      ws[XLSXStyle.utils.encode_cell({ r: 1, c })] = {
        v: col.subHeader || "", t: "s", s: subHeaderStyle,
      };
    });

    // Data rows start at row 2 below header + legend rows
    rows.forEach((item, r) => {
      columns.forEach((col, c) => {
        const val = col.get(item);
        ws[XLSXStyle.utils.encode_cell({ r: r + 2, c })] = {
          v: val ?? "",
          t: typeof val === "number" ? "n" : "s",
          s: dataStyle,
        };
      });
    });

    ws["!ref"] = XLSXStyle.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: nRows + 1, c: nCols - 1 },
    });

    // Auto-fit column widths based on header, legend lines, and row values
    ws["!cols"] = columns.map((col) => {
      const subHeaderLines = col.subHeader
        ? col.subHeader.split("\n").map((line) => line.length)
        : [0];
      const maxLen = Math.max(
        col.header.length,
        ...subHeaderLines,
        ...(rows.length ? rows.map((item) => String(col.get(item) ?? "").length) : [0])
      );
      return { wch: Math.min(maxLen + 2, 42) };
    });

    ws["!rows"] = [{ hpt: 28 }, { hpt: 78 }];
    return ws;
  };

  const targetRows = data.filter((item) => {
    if (!item.created_at) return true;
    if (options.monthKey && options.monthKey !== "all") {
      if (getMonthKey(item.created_at) !== options.monthKey) return false;
    }
    const dateKey = getDateKey(item.created_at);
    if (dateKey) {
      if (options.startDate && dateKey < options.startDate) return false;
      if (options.endDate && dateKey > options.endDate) return false;
    }
    return true;
  });

  // Group data by district (kecamatan), normalized to UPPERCASE
  const grouped = {};
  targetRows.forEach((item) => {
    const kec = item.district
      ? String(item.district).toUpperCase().trim()
      : "LAINNYA";
    if (!grouped[kec]) grouped[kec] = [];
    grouped[kec].push(item);
  });

  const workbook = XLSXStyle.utils.book_new();

  // Sheet 1: Semua Data
  XLSXStyle.utils.book_append_sheet(workbook, buildSheet(targetRows), "SEMUA DATA");

  // Sheets per kecamatan — fixed order first, then any extra districts not in list
  const extraDistricts = Object.keys(grouped).filter(
    (k) => !KECAMATAN_ORDER.includes(k)
  );
  const sheetOrder = [...KECAMATAN_ORDER, ...extraDistricts];

  sheetOrder.forEach((kec) => {
    const rows = grouped[kec] || [];
    // Always add sheet for the 7 official kecamatan (even if empty); skip empty extras
    const isOfficial = KECAMATAN_ORDER.includes(kec);
    if (rows.length > 0 || isOfficial) {
      // Excel sheet name max 31 chars
      const sheetName = kec.length > 31 ? kec.slice(0, 31) : kec;
      XLSXStyle.utils.book_append_sheet(workbook, buildSheet(rows), sheetName);
    }
  });

  const outputFileName =
    options.fileName ||
    buildMonthlyExcelFilename({
      monthKey: options.monthKey,
      startDate: options.startDate,
      endDate: options.endDate,
      statusFilter: options.statusFilter,
    });
  XLSXStyle.writeFile(workbook, outputFileName);
  return outputFileName;
}

function getGenderCode(gender) {
  if (gender === 1 || gender === "1") return 1;
  if (gender === 2 || gender === "2") return 2;
  if (typeof gender === "string") {
    const normalized = gender.trim().toUpperCase();
    if (
      normalized === "LAKI-LAKI" ||
      normalized === "LAKI LAKI" ||
      normalized === "L"
    ) {
      return 1;
    }
    if (normalized === "PEREMPUAN" || normalized === "P") return 2;
  }
  return "";
}

/**
 * Map applicant marital_status to Excel export numeric code:
 * 1 = belum kawin, 2 = sudah kawin, 3 = cerai, 0 = tidak ada.
 * @param {number|string|null|undefined} status
 * @returns {number}
 */
function getMaritalStatusCode(status) {
  const numeric = typeof status === "string" && /^\d+$/.test(status.trim())
    ? parseInt(status.trim(), 10)
    : status;

  if (numeric === 1) return 1;
  if (numeric === 2 || numeric === 3) return 2;
  if (numeric === 4 || numeric === 5) return 3;
  if (numeric === 0 || status === null || status === undefined) return 0;

  if (typeof status === "string") {
    const normalized = status.trim().toUpperCase();
    if (normalized === "BELUM KAWIN") return 1;
    if (
      normalized === "KAWIN TERCATAT" ||
      normalized === "KAWIN BELUM TERCATAT" ||
      normalized === "SUDAH KAWIN" ||
      normalized === "KAWIN"
    ) {
      return 2;
    }
    if (
      normalized === "CERAI HIDUP" ||
      normalized === "CERAI MATI" ||
      normalized === "CERAI"
    ) {
      return 3;
    }
  }

  return 0;
}
