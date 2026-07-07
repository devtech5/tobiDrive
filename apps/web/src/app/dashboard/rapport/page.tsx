"use client";

import { useState, useMemo, useCallback } from "react";
import { useStore } from "@/contexts/StoreContext";
import { useLang } from "@/contexts/LanguageContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BOOKING_STATUS_CONFIG, BookingStatus } from "@/lib/store";
import {
  Calendar, TrendingUp, Car, Users, RefreshCw, Printer,
  CheckCircle2, XCircle, Clock, AlertCircle, FileDown, FileSpreadsheet,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Period = "today" | "7d" | "30d" | "month" | "all" | "custom";

function parseBookingDate(dateStr: string): Date {
  const [datePart, timePart] = dateStr.split(" ");
  const [dd, mm, yyyy] = datePart.split("/");
  const [hh, min] = (timePart || "00:00").split(":");
  return new Date(+yyyy, +mm - 1, +dd, +hh, +min);
}

function formatShortDate(d: Date) {
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// ─── Charts ────────────────────────────────────────────────────────────────

function BarChart({ data, color = "#3b82f6" }: { data: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="flex items-end gap-1.5 w-full" style={{ height: 120 }}>
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center justify-end gap-1 flex-1 min-w-0 h-full">
          {d.value > 0 && (
            <span className="text-[10px] font-semibold text-muted-foreground">{d.value}</span>
          )}
          <div
            className="w-full rounded-t-md transition-all duration-700 ease-out"
            style={{
              height: `${Math.max((d.value / max) * 88, d.value > 0 ? 6 : 0)}px`,
              backgroundColor: color,
              opacity: d.value > 0 ? 1 : 0.15,
            }}
          />
          <span className="text-[10px] text-muted-foreground truncate w-full text-center">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function LineChart({ data, devise = "XOF" }: { data: { label: string; value: number }[]; devise?: string }) {
  if (data.length < 2) {
    return (
      <div className="h-40 flex items-center justify-center text-xs text-muted-foreground">
        Données insuffisantes pour le graphique
      </div>
    );
  }

  const max = Math.max(...data.map(d => d.value), 1);
  const min = 0;

  // Layout
  const W = 560, H = 150;
  const PAD_LEFT = 72, PAD_RIGHT = 16, PAD_TOP = 24, PAD_BOTTOM = 8;
  const chartW = W - PAD_LEFT - PAD_RIGHT;
  const chartH = H - PAD_TOP - PAD_BOTTOM;

  const toX = (i: number) => PAD_LEFT + (i / (data.length - 1)) * chartW;
  const toY = (v: number) => PAD_TOP + (1 - (v - min) / (max - min)) * chartH;

  const pts = data.map((d, i) => [toX(i), toY(d.value)] as [number, number]);

  // Smooth cubic bezier path
  function smoothPath(points: [number, number][]) {
    if (points.length < 2) return "";
    let d = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`;
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      const cpx = (x0 + x1) / 2;
      d += ` C${cpx.toFixed(1)},${y0.toFixed(1)} ${cpx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
    }
    return d;
  }

  const linePath = smoothPath(pts);
  const areaPath = `${linePath} L${pts[pts.length - 1][0]},${PAD_TOP + chartH} L${pts[0][0]},${PAD_TOP + chartH} Z`;

  // Y-axis ticks (4 levels)
  const yTicks = [0, 0.33, 0.66, 1].map(r => ({
    value: Math.round(min + r * (max - min)),
    y: PAD_TOP + (1 - r) * chartH,
  }));

  function fmtK(v: number) {
    return v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v);
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" style={{ height: 170 }}>
      <defs>
        <linearGradient id="lineGradR" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* Grid lines */}
      {yTicks.map((t, i) => (
        <g key={i}>
          <line
            x1={PAD_LEFT} y1={t.y} x2={W - PAD_RIGHT} y2={t.y}
            stroke="#e2e8f0" strokeWidth="1"
            strokeDasharray={i === 0 ? "0" : "4,3"}
          />
          <text
            x={PAD_LEFT - 8} y={t.y + 1}
            textAnchor="end" dominantBaseline="middle"
            fontSize="9" fill="#94a3b8"
          >
            {fmtK(t.value)}
          </text>
        </g>
      ))}

      {/* Area fill */}
      <path d={areaPath} fill="url(#lineGradR)" />

      {/* Line */}
      <path d={linePath} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* Points + value labels */}
      {pts.map(([x, y], i) => (
        <g key={i}>
          {/* Value label above point */}
          <text
            x={x} y={y - 10}
            textAnchor="middle" fontSize="9.5" fontWeight="600"
            fill="#10b981"
          >
            {fmtK(data[i].value)} {devise}
          </text>
          <circle cx={x} cy={y} r="5" fill="white" stroke="#10b981" strokeWidth="2.5" />
        </g>
      ))}
    </svg>
  );
}

function DonutChart({ segments }: { segments: { label: string; value: number; color: string }[] }) {
  const total = segments.reduce((s, d) => s + d.value, 0) || 1;
  const R = 42, r = 26, cx = 60, cy = 60;
  let angle = -Math.PI / 2;

  return (
    <svg viewBox="0 0 120 120" className="w-28 h-28 flex-shrink-0">
      {segments.map((seg, i) => {
        if (seg.value === 0) return null;
        const a = (seg.value / total) * 2 * Math.PI;
        const x1 = cx + R * Math.cos(angle);
        const y1 = cy + R * Math.sin(angle);
        const x2 = cx + R * Math.cos(angle + a);
        const y2 = cy + R * Math.sin(angle + a);
        const xi1 = cx + r * Math.cos(angle + a);
        const yi1 = cy + r * Math.sin(angle + a);
        const xi2 = cx + r * Math.cos(angle);
        const yi2 = cy + r * Math.sin(angle);
        const large = a > Math.PI ? 1 : 0;
        const path = `M${x1.toFixed(2)},${y1.toFixed(2)} A${R},${R} 0 ${large},1 ${x2.toFixed(2)},${y2.toFixed(2)} L${xi1.toFixed(2)},${yi1.toFixed(2)} A${r},${r} 0 ${large},0 ${xi2.toFixed(2)},${yi2.toFixed(2)} Z`;
        angle += a;
        return <path key={i} d={path} fill={seg.color} />;
      })}
      <circle cx={cx} cy={cy} r={r - 2} fill="white" />
      <text x={cx} y={cy - 3} textAnchor="middle" fontSize="12" fontWeight="bold" fill="#1e293b">{total}</text>
      <text x={cx} y={cy + 10} textAnchor="middle" fontSize="7" fill="#64748b">courses</text>
    </svg>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────

function periodLabels(t: (key: import("@/contexts/LanguageContext").TKey) => string): Record<Period, string> {
  return {
    today: t("period_today"),
    "7d": t("period_7d"),
    "30d": t("period_30d"),
    month: t("period_month"),
    all: t("period_all"),
    custom: t("period_custom"),
  };
}
const STATUS_COLORS: Record<BookingStatus, string> = {
  completed: "#10b981",
  confirmed: "#3b82f6",
  in_progress: "#8b5cf6",
  pending: "#f59e0b",
  cancelled: "#ef4444",
};

export default function RapportPage() {
  const { data } = useStore();
  const { t } = useLang();
  const PERIOD_LABELS = periodLabels(t);
  const devise = data.settings.devise || "XOF";
  const [period, setPeriod] = useState<Period>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => setRefreshKey(k => k + 1), []);

  const filtered = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    refreshKey; // depend on it to re-compute on refresh
    if (period === "all") return data.bookings;
    const now = new Date();

    if (period === "custom" && customFrom && customTo) {
      const [fdd, fmm, fyyyy] = customFrom.split("-");
      const [tdd, tmm, tyyyy] = customTo.split("-");
      const from = new Date(+fyyyy, +fmm - 1, +fdd, 0, 0, 0);
      const to = new Date(+tyyyy, +tmm - 1, +tdd, 23, 59, 59);
      return data.bookings.filter(b => {
        const d = parseBookingDate(b.date);
        return d >= from && d <= to;
      });
    }

    let from: Date;
    if (period === "today") {
      from = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    } else if (period === "7d") {
      from = new Date(now); from.setDate(from.getDate() - 7);
    } else if (period === "30d") {
      from = new Date(now); from.setDate(from.getDate() - 30);
    } else {
      from = new Date(now.getFullYear(), now.getMonth(), 1);
    }
    return data.bookings.filter(b => parseBookingDate(b.date) >= from);
  }, [data.bookings, period, customFrom, customTo, refreshKey]);

  // ── KPIs ──────────────────────────────────────────────────────────────
  const totalRevenu = filtered.reduce((s, b) => s + (b.statut !== "cancelled" ? b.montant : 0), 0);
  const completed = filtered.filter(b => b.statut === "completed").length;
  const cancelled = filtered.filter(b => b.statut === "cancelled").length;
  const avgMontant = filtered.length > 0 ? Math.round(totalRevenu / Math.max(completed, 1)) : 0;

  // ── Booking per day ───────────────────────────────────────────────────
  const byDay = useMemo(() => {
    const map: Record<string, { count: number; revenue: number }> = {};
    filtered.forEach(b => {
      const d = parseBookingDate(b.date);
      const key = formatShortDate(d);
      if (!map[key]) map[key] = { count: 0, revenue: 0 };
      map[key].count++;
      if (b.statut !== "cancelled") map[key].revenue += b.montant;
    });
    const days = Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
    return days;
  }, [filtered]);

  const barData = byDay.map(([label, { count }]) => ({ label, value: count }));
  const lineData = byDay.map(([label, { revenue }]) => ({ label, value: revenue }));

  // ── Status distribution ───────────────────────────────────────────────
  const statusMap: Partial<Record<BookingStatus, number>> = {};
  filtered.forEach(b => { statusMap[b.statut] = (statusMap[b.statut] || 0) + 1; });
  const donutSegments = (Object.entries(statusMap) as [BookingStatus, number][]).map(([s, v]) => ({
    label: BOOKING_STATUS_CONFIG[s].label,
    value: v,
    color: STATUS_COLORS[s],
  }));

  // ── Vehicle stats ─────────────────────────────────────────────────────
  const vehicleStats: Record<string, { nom: string; courses: number; revenue: number }> = {};
  filtered.forEach(b => {
    if (!vehicleStats[b.vehicule_id]) vehicleStats[b.vehicule_id] = { nom: b.vehicule, courses: 0, revenue: 0 };
    vehicleStats[b.vehicule_id].courses++;
    if (b.statut !== "cancelled") vehicleStats[b.vehicule_id].revenue += b.montant;
  });
  const topVehicles = Object.values(vehicleStats).sort((a, b) => b.revenue - a.revenue);

  // ── Driver stats ──────────────────────────────────────────────────────
  const driverStats: Record<string, { nom: string; courses: number; revenue: number }> = {};
  filtered.forEach(b => {
    if (!b.driver_id || b.driver_id === "") return;
    if (!driverStats[b.driver_id]) driverStats[b.driver_id] = { nom: b.chauffeur, courses: 0, revenue: 0 };
    driverStats[b.driver_id].courses++;
    if (b.statut !== "cancelled") driverStats[b.driver_id].revenue += b.montant;
  });
  const topDrivers = Object.values(driverStats).sort((a, b) => b.courses - a.courses);

  function handlePrint() {
    window.print();
  }

  function reportFileBase(tenantNom: string) {
    const safeName = tenantNom.trim().replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "rapport";
    const dateStr = new Date().toISOString().slice(0, 10);
    return `rapport-${safeName}-${dateStr}`;
  }

  async function handleExportExcel() {
    const XLSX = await import("xlsx");

    const resumeRows = [
      ["Période", PERIOD_LABELS[period]],
      ["Total courses", filtered.length],
      ["Courses terminées", completed],
      ["Revenu total", totalRevenu],
      ["Devise", devise],
      ["Panier moyen", avgMontant],
      ["Annulations", cancelled],
      ["Taux d'annulation (%)", filtered.length > 0 ? Math.round((cancelled / filtered.length) * 100) : 0],
    ];
    const wsResume = XLSX.utils.aoa_to_sheet(resumeRows);
    wsResume["!cols"] = [{ wch: 22 }, { wch: 18 }];

    const wsParJour = XLSX.utils.json_to_sheet(
      byDay.map(([label, v]) => ({ Jour: label, "Nb réservations": v.count, [`Revenu (${devise})`]: v.revenue }))
    );

    const wsVehicules = XLSX.utils.json_to_sheet(
      topVehicles.map((v, i) => ({ "#": i + 1, Véhicule: v.nom, Courses: v.courses, [`Revenu (${devise})`]: v.revenue }))
    );

    const wsChauffeurs = XLSX.utils.json_to_sheet(
      topDrivers.map((d, i) => ({ "#": i + 1, Chauffeur: d.nom, Courses: d.courses, [`Revenu (${devise})`]: d.revenue }))
    );

    const wsReservations = XLSX.utils.json_to_sheet(
      filtered.map(b => ({
        Client: `${b.client_prenom} ${b.client_nom}`.trim(),
        Téléphone: b.client_telephone,
        Trajet: b.trajet || `${b.depart} → ${b.arrivee}`,
        Date: b.date,
        Véhicule: b.vehicule,
        Chauffeur: b.chauffeur || "—",
        Montant: b.montant,
        Devise: b.devise,
        Statut: BOOKING_STATUS_CONFIG[b.statut].label,
      }))
    );

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsResume, "Résumé");
    XLSX.utils.book_append_sheet(wb, wsParJour, "Par jour");
    XLSX.utils.book_append_sheet(wb, wsVehicules, "Top véhicules");
    XLSX.utils.book_append_sheet(wb, wsChauffeurs, "Top chauffeurs");
    XLSX.utils.book_append_sheet(wb, wsReservations, "Réservations");

    XLSX.writeFile(wb, `${reportFileBase(data.tenant.nom)}.xlsx`);
  }

  async function handleExportPDF() {
    const [{ default: jsPDF }, autoTableModule] = await Promise.all([
      import("jspdf"),
      import("jspdf-autotable"),
    ]);
    const autoTable = autoTableModule.default;

    const doc = new jsPDF();
    const marginX = 14;
    let y = 18;

    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text(`Rapport — ${data.tenant.nom}`, marginX, y);
    y += 7;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100);
    doc.text(`Période : ${PERIOD_LABELS[period]}  ·  Généré le ${new Date().toLocaleDateString("fr-FR")}`, marginX, y);
    doc.setTextColor(0);
    y += 8;

    autoTable(doc, {
      startY: y,
      head: [["Total courses", "Terminées", `Revenu (${devise})`, `Panier moyen (${devise})`, "Annulations"]],
      body: [[
        String(filtered.length),
        String(completed),
        totalRevenu.toLocaleString(),
        avgMontant.toLocaleString(),
        `${cancelled} (${filtered.length > 0 ? Math.round((cancelled / filtered.length) * 100) : 0}%)`,
      ]],
      theme: "grid",
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 9 },
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    y = (doc as any).lastAutoTable.finalY + 10;

    if (topVehicles.length > 0) {
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Top véhicules", marginX, y);
      y += 4;
      autoTable(doc, {
        startY: y,
        head: [["#", "Véhicule", "Courses", `Revenu (${devise})`]],
        body: topVehicles.map((v, i) => [String(i + 1), v.nom, String(v.courses), v.revenue.toLocaleString()]),
        theme: "striped",
        headStyles: { fillColor: [37, 99, 235] },
        styles: { fontSize: 9 },
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      y = (doc as any).lastAutoTable.finalY + 10;
    }

    if (topDrivers.length > 0) {
      if (y > 260) { doc.addPage(); y = 18; }
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Top chauffeurs", marginX, y);
      y += 4;
      autoTable(doc, {
        startY: y,
        head: [["#", "Chauffeur", "Courses", `Revenu (${devise})`]],
        body: topDrivers.map((d, i) => [String(i + 1), d.nom, String(d.courses), d.revenue.toLocaleString()]),
        theme: "striped",
        headStyles: { fillColor: [124, 58, 237] },
        styles: { fontSize: 9 },
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      y = (doc as any).lastAutoTable.finalY + 10;
    }

    if (donutSegments.length > 0) {
      if (y > 260) { doc.addPage(); y = 18; }
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Répartition des statuts", marginX, y);
      y += 4;
      autoTable(doc, {
        startY: y,
        head: [["Statut", "Nombre"]],
        body: donutSegments.map(s => [s.label, String(s.value)]),
        theme: "striped",
        styles: { fontSize: 9 },
      });
    }

    doc.save(`${reportFileBase(data.tenant.nom)}.pdf`);
  }

  return (
    <>
      <DashboardHeader title={t("title_rapport")} subtitle={t("sub_rapport")} />
      <div className="flex-1 p-4 sm:p-6 space-y-5 print:p-4">

        {/* ── Period selector + actions ── */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(PERIOD_LABELS) as Period[]).map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium rounded-lg border transition-all",
                  period === p
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-muted-foreground border-border hover:border-blue-300 hover:text-blue-600"
                )}
              >
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-2 print:hidden">
            <Button size="sm" variant="outline" className="gap-1.5" onClick={refresh}>
              <RefreshCw size={13} /> {t("btn_refresh")}
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={handleExportExcel} disabled={filtered.length === 0}>
              <FileSpreadsheet size={13} /> Excel
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={handleExportPDF} disabled={filtered.length === 0}>
              <FileDown size={13} /> PDF
            </Button>
            <Button size="sm" className="gap-1.5 bg-blue-600 hover:bg-blue-700" onClick={handlePrint}>
              <Printer size={13} /> {t("btn_print")}
            </Button>
          </div>
        </div>

        {/* ── Custom date range ── */}
        {period === "custom" && (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex flex-wrap gap-4 items-end">
              <div className="space-y-1">
                <Label className="text-xs">{t("lbl_date_start")}</Label>
                <Input type="date" className="w-44 text-sm" value={customFrom} onChange={e => setCustomFrom(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t("lbl_date_end")}</Label>
                <Input type="date" className="w-44 text-sm" value={customTo} onChange={e => setCustomTo(e.target.value)} />
              </div>
            </CardContent>
          </Card>
        )}

        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">{t("rap_total_courses")}</p>
                <p className="text-2xl font-bold mt-1">{filtered.length}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{t("rap_completed_of", { n: completed })}</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <Calendar size={16} className="text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">{t("rap_total_revenue")}</p>
                <p className="text-2xl font-bold mt-1">{totalRevenu.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{devise}</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
                <TrendingUp size={16} className="text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">{t("rap_avg_basket")}</p>
                <p className="text-2xl font-bold mt-1">{avgMontant.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{t("rap_per_course", { devise })}</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-violet-50 flex items-center justify-center">
                <Car size={16} className="text-violet-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">{t("rap_cancellations")}</p>
                <p className="text-2xl font-bold mt-1">{cancelled}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {t("rap_cancel_rate", { pct: filtered.length > 0 ? Math.round((cancelled / filtered.length) * 100) : 0 })}
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center">
                <XCircle size={16} className="text-red-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {filtered.length === 0 ? (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-12 text-center space-y-2">
              <AlertCircle size={32} className="mx-auto text-muted-foreground/40" />
              <p className="text-sm font-medium text-muted-foreground">{t("rap_no_data_period")}</p>
              <p className="text-xs text-muted-foreground">{t("rap_try_all")}</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* ── Charts row ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Bar chart */}
              <Card className="border-0 shadow-sm lg:col-span-2">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold">{t("dash_bookings_per_day")}</CardTitle>
                </CardHeader>
                <CardContent className="px-5 pb-4">
                  {barData.length === 0 ? (
                    <div className="h-28 flex items-center justify-center text-xs text-muted-foreground">{t("dash_no_data")}</div>
                  ) : (
                    <BarChart data={barData} color="#3b82f6" />
                  )}
                </CardContent>
              </Card>

              {/* Donut chart */}
              <Card className="border-0 shadow-sm">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold">{t("dash_statuses")}</CardTitle>
                </CardHeader>
                <CardContent className="px-5 pb-4 flex items-center gap-4">
                  {donutSegments.length > 0 && <DonutChart segments={donutSegments} />}
                  <div className="flex flex-col gap-1.5 min-w-0">
                    {donutSegments.map((seg, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: seg.color }} />
                        <span className="text-muted-foreground truncate">{seg.label}</span>
                        <span className="font-semibold ml-auto pl-2">{seg.value}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* ── Revenue line chart ── */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2 pt-4 px-5">
                <CardTitle className="text-sm font-semibold">{t("dash_revenue_evolution", { devise })}</CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-4">
                <LineChart data={lineData} devise={devise} />
                <div className="flex justify-between mt-1">
                  {lineData.map((d, i) => (
                    <span key={i} className="text-[10px] text-muted-foreground flex-1 text-center">{d.label}</span>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* ── Stats tables ── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Top vehicles */}
              <Card className="border-0 shadow-sm">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Car size={14} className="text-blue-600" /> {t("dash_top_vehicles")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-5 pb-4">
                  {topVehicles.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{t("dash_no_data")}</p>
                  ) : (
                    <div className="space-y-2">
                      {topVehicles.map((v, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold truncate">{v.nom}</p>
                            <p className="text-xs text-muted-foreground">{v.courses} course{v.courses > 1 ? "s" : ""}</p>
                          </div>
                          <span className="text-xs font-bold text-emerald-600">{v.revenue.toLocaleString()} {devise}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Top drivers */}
              <Card className="border-0 shadow-sm">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Users size={14} className="text-violet-600" /> {t("dash_top_drivers")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-5 pb-4">
                  {topDrivers.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{t("dash_no_driver_period")}</p>
                  ) : (
                    <div className="space-y-2">
                      {topDrivers.map((d, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold truncate">{d.nom}</p>
                            <p className="text-xs text-muted-foreground">{d.courses} course{d.courses > 1 ? "s" : ""}</p>
                          </div>
                          <span className="text-xs font-bold text-blue-600">{d.revenue.toLocaleString()} {devise}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* ── Status breakdown cards ── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {([
                { s: "completed" as BookingStatus, icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50" },
                { s: "confirmed" as BookingStatus, icon: Clock, color: "text-blue-600", bg: "bg-blue-50" },
                { s: "in_progress" as BookingStatus, icon: TrendingUp, color: "text-violet-600", bg: "bg-violet-50" },
                { s: "cancelled" as BookingStatus, icon: XCircle, color: "text-red-500", bg: "bg-red-50" },
              ]).map(({ s, icon: Icon, color, bg }) => {
                const count = filtered.filter(b => b.statut === s).length;
                return (
                  <Card key={s} className="border-0 shadow-sm">
                    <CardContent className="p-4 flex items-center gap-3">
                      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0", bg)}>
                        <Icon size={14} className={color} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-lg font-bold">{count}</p>
                        <p className="text-xs text-muted-foreground truncate">{BOOKING_STATUS_CONFIG[s].label}</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>
    </>
  );
}
