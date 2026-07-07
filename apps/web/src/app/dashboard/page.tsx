"use client";
import { useMemo } from "react";
import Link from "next/link";
import { useStore } from "@/contexts/StoreContext";
import { useLang } from "@/contexts/LanguageContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Car, Users, TrendingUp, Clock, CheckCircle, XCircle, AlertCircle, Play, ArrowRight } from "lucide-react";
import { BOOKING_STATUS_CONFIG, BookingStatus } from "@/lib/store";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const [datePart, timePart] = dateStr.split(" ");
  const parts = datePart.split("/");
  if (parts.length !== 3) return null;
  const [dd, mm, yyyy] = parts;
  const [hh, min] = (timePart || "00:00").split(":");
  return new Date(+yyyy, +mm - 1, +dd, +hh, +min);
}

function fmtDay(d: Date) {
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// ─── Charts ───────────────────────────────────────────────────────────────────

function MiniBarChart({ data, color = "#3b82f6" }: { data: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="flex items-end gap-1.5 w-full" style={{ height: 88 }}>
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center justify-end gap-1 flex-1 min-w-0 h-full">
          {d.value > 0 && <span className="text-[10px] font-semibold text-muted-foreground leading-none">{d.value}</span>}
          <div
            className="w-full rounded-t-md transition-all duration-700"
            style={{
              height: `${Math.max((d.value / max) * 64, d.value > 0 ? 4 : 0)}px`,
              backgroundColor: color,
              opacity: d.value > 0 ? 1 : 0.12,
            }}
          />
          <span className="text-[10px] text-muted-foreground truncate w-full text-center leading-none">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function MiniLineChart({ data, color = "#10b981" }: { data: { value: number }[]; color?: string }) {
  if (data.length < 2) return <div className="h-36 flex items-center justify-center text-xs text-muted-foreground">—</div>;

  const max = Math.max(...data.map(d => d.value), 1);
  const W = 800, H = 160;
  const PL = 58, PR = 16, PT = 26, PB = 8;
  const chartW = W - PL - PR;
  const chartH = H - PT - PB;

  const toX = (i: number) => PL + (i / (data.length - 1)) * chartW;
  const toY = (v: number) => PT + (1 - v / max) * chartH;

  const pts = data.map((d, i) => [toX(i), toY(d.value)] as [number, number]);

  function smoothPath(points: [number, number][]) {
    let d = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`;
    for (let i = 1; i < points.length; i++) {
      const cpx = ((points[i - 1][0] + points[i][0]) / 2).toFixed(1);
      d += ` C${cpx},${points[i - 1][1].toFixed(1)} ${cpx},${points[i][1].toFixed(1)} ${points[i][0].toFixed(1)},${points[i][1].toFixed(1)}`;
    }
    return d;
  }

  const linePath = smoothPath(pts);
  const areaPath = `${linePath} L${pts[pts.length - 1][0]},${PT + chartH} L${pts[0][0]},${PT + chartH} Z`;

  const fmtK = (v: number) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v);
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(r => ({ value: Math.round(r * max), y: PT + (1 - r) * chartH }));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" style={{ height: 170 }}>
      <defs>
        <linearGradient id="dashGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0.01" />
        </linearGradient>
      </defs>
      {yTicks.map((t, i) => (
        <g key={i}>
          <line x1={PL} y1={t.y} x2={W - PR} y2={t.y} stroke="#e2e8f0" strokeWidth="1" strokeDasharray={i === 0 ? "0" : "4,3"} />
          <text x={PL - 8} y={t.y + 1} textAnchor="end" dominantBaseline="middle" fontSize="10" fill="#94a3b8">{fmtK(t.value)}</text>
        </g>
      ))}
      <path d={areaPath} fill="url(#dashGrad)" />
      <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map(([x, y], i) => (
        <g key={i}>
          <text x={x} y={y - 11} textAnchor="middle" fontSize="10" fontWeight="700" fill={color}>{fmtK(data[i].value)}</text>
          <circle cx={x} cy={y} r="5" fill="white" stroke={color} strokeWidth="2.5" />
        </g>
      ))}
    </svg>
  );
}

function DonutSmall({ segments }: { segments: { value: number; color: string }[] }) {
  const total = segments.reduce((s, d) => s + d.value, 0) || 1;
  const R = 30, r = 18, cx = 36, cy = 36;
  let angle = -Math.PI / 2;
  return (
    <svg viewBox="0 0 72 72" className="w-20 h-20 flex-shrink-0">
      {segments.map((seg, i) => {
        if (seg.value === 0) return null;
        const a = (seg.value / total) * 2 * Math.PI;
        const x1 = cx + R * Math.cos(angle), y1 = cy + R * Math.sin(angle);
        const x2 = cx + R * Math.cos(angle + a), y2 = cy + R * Math.sin(angle + a);
        const xi1 = cx + r * Math.cos(angle + a), yi1 = cy + r * Math.sin(angle + a);
        const xi2 = cx + r * Math.cos(angle), yi2 = cy + r * Math.sin(angle);
        const large = a > Math.PI ? 1 : 0;
        const path = `M${x1.toFixed(2)},${y1.toFixed(2)} A${R},${R} 0 ${large},1 ${x2.toFixed(2)},${y2.toFixed(2)} L${xi1.toFixed(2)},${yi1.toFixed(2)} A${r},${r} 0 ${large},0 ${xi2.toFixed(2)},${yi2.toFixed(2)} Z`;
        angle += a;
        return <path key={i} d={path} fill={seg.color} />;
      })}
      <circle cx={cx} cy={cy} r={r - 2} fill="white" />
      <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle" fontSize="11" fontWeight="bold" fill="#1e293b">{total}</text>
    </svg>
  );
}

// ─── Status config ────────────────────────────────────────────────────────────

const STATUS_ICON: Record<string, React.ElementType> = {
  pending: AlertCircle, confirmed: CheckCircle,
  in_progress: Play, completed: CheckCircle, cancelled: XCircle,
};

const STATUS_COLORS: Record<BookingStatus, string> = {
  completed: "#10b981", confirmed: "#3b82f6",
  in_progress: "#8b5cf6", pending: "#f59e0b", cancelled: "#ef4444",
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { data } = useStore();
  const { t } = useLang();
  const devise = data.settings.devise || "XOF";

  // Même définition que la page Rapport : toutes les réservations non annulées comptent dans le revenu,
  // pas seulement celles marquées "terminées" — sinon les chiffres divergent entre les deux pages.
  const revenu = data.bookings.filter(b => b.statut !== "cancelled").reduce((s, b) => s + b.montant, 0);
  const chauffeursDispo = data.drivers.filter(d => d.statut === "DISPONIBLE").length;
  const vehiculesActifs = data.vehicles.filter(v => v.actif).length;
  const tauxAnnulation = data.bookings.length > 0
    ? Math.round((data.bookings.filter(b => b.statut === "cancelled").length / data.bookings.length) * 100)
    : 0;

  const STATS = [
    { label: t("stat_bookings"), value: String(data.bookings.length), delta: t("dash_confirmed_count", { n: data.bookings.filter(b => b.statut === "confirmed").length }), icon: Calendar, color: "bg-blue-50 text-blue-600" },
    { label: t("stat_vehicles"), value: String(vehiculesActifs), delta: t("dash_out_of", { n: data.vehicles.length }), icon: Car, color: "bg-emerald-50 text-emerald-600" },
    { label: t("stat_drivers"), value: String(data.drivers.length), delta: t("dash_available_count", { n: chauffeursDispo }), icon: Users, color: "bg-violet-50 text-violet-600" },
    { label: t("stat_revenue"), value: `${revenu.toLocaleString()} ${devise}`, delta: t("dash_completed_count", { n: data.bookings.filter(b => b.statut === "completed").length }), icon: TrendingUp, color: "bg-amber-50 text-amber-600" },
  ];

  // ── Chart data ──
  const byDay = useMemo(() => {
    const map: Record<string, { count: number; revenue: number }> = {};
    data.bookings.forEach(b => {
      const d = parseDate(b.date);
      if (!d) return;
      const key = fmtDay(d);
      if (!map[key]) map[key] = { count: 0, revenue: 0 };
      map[key].count++;
      if (b.statut !== "cancelled") map[key].revenue += b.montant;
    });
    return Object.entries(map).sort((a, b) => {
      const [da, ma] = a[0].split("/").map(Number);
      const [db, mb] = b[0].split("/").map(Number);
      return ma !== mb ? ma - mb : da - db;
    });
  }, [data.bookings]);

  const barData = byDay.map(([label, { count }]) => ({ label, value: count }));
  const lineData = byDay.map(([, { revenue }]) => ({ value: revenue }));

  // Status breakdown
  const statusMap: Partial<Record<BookingStatus, number>> = {};
  data.bookings.forEach(b => { statusMap[b.statut] = (statusMap[b.statut] || 0) + 1; });
  const donutSegments = (Object.entries(statusMap) as [BookingStatus, number][]).map(([s, v]) => ({
    label: BOOKING_STATUS_CONFIG[s].label,
    value: v,
    color: STATUS_COLORS[s],
  }));

  // Vehicle ranking
  const vehicleMap: Record<string, { nom: string; courses: number; revenue: number }> = {};
  data.bookings.forEach(b => {
    if (!vehicleMap[b.vehicule_id]) vehicleMap[b.vehicule_id] = { nom: b.vehicule, courses: 0, revenue: 0 };
    vehicleMap[b.vehicule_id].courses++;
    if (b.statut !== "cancelled") vehicleMap[b.vehicule_id].revenue += b.montant;
  });
  const topVehicles = Object.values(vehicleMap).sort((a, b) => b.revenue - a.revenue).slice(0, 3);

  const recentBookings = [...data.bookings].reverse().slice(0, 5);

  return (
    <>
      <DashboardHeader title={t("title_dashboard")} subtitle={t("dash_welcome")} />
      <div className="flex-1 p-4 sm:p-6 space-y-5">

        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          {STATS.map((stat) => (
            <Card key={stat.label} className="border-0 shadow-sm hover:shadow-md transition-shadow duration-200">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground font-medium mb-1 truncate">{stat.label}</p>
                    <p className="text-xl sm:text-2xl font-bold text-foreground leading-tight tabular-nums">{stat.value}</p>
                    <p className="text-xs text-muted-foreground mt-1">{stat.delta}</p>
                  </div>
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ml-2 ${stat.color}`}>
                    <stat.icon size={16} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* ── Deux colonnes principales ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">

          {/* Colonne gauche — 2/3 */}
          <div className="lg:col-span-2 space-y-4">

            {/* Bar chart — réservations par jour */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-1 pt-4 px-5">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">{t("dash_bookings_per_day")}</CardTitle>
                  <Link href="/dashboard/rapport" className="text-xs text-brand hover:underline flex items-center gap-1">
                    {t("dash_full_report")} <ArrowRight size={11} />
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-4">
                {barData.length === 0 ? (
                  <div className="h-24 flex items-center justify-center text-xs text-muted-foreground">{t("dash_no_data")}</div>
                ) : (
                  <MiniBarChart data={barData} color="#3b82f6" />
                )}
              </CardContent>
            </Card>

            {/* Line chart — revenus */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-1 pt-4 px-5">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">{t("dash_revenue_evolution", { devise })}</CardTitle>
                  <Link href="/dashboard/rapport" className="text-xs text-brand hover:underline flex items-center gap-1">
                    {t("dash_full_report")} <ArrowRight size={11} />
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-2">
                {lineData.length < 2 ? (
                  <div className="h-36 flex items-center justify-center text-xs text-muted-foreground">{t("dash_insufficient_data")}</div>
                ) : (
                  <>
                    <MiniLineChart data={lineData} color="#10b981" />
                    <div className="flex mt-1" style={{ paddingLeft: 58, paddingRight: 16 }}>
                      {byDay.map(([label], i) => (
                        <span key={i} className="text-[10px] text-muted-foreground flex-1 text-center">{label}</span>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

          </div>

          {/* Colonne droite — 1/3 */}
          <div className="space-y-4">

            {/* Donut — statuts */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-1 pt-4 px-5">
                <CardTitle className="text-sm font-semibold">{t("dash_statuses")}</CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-4 flex items-center gap-4">
                {donutSegments.length > 0 ? (
                  <>
                    <DonutSmall segments={donutSegments} />
                    <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                      {donutSegments.map((seg, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs">
                          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: seg.color }} />
                          <span className="text-muted-foreground truncate flex-1">{seg.label}</span>
                          <span className="font-semibold">{seg.value}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="h-20 w-full flex items-center justify-center text-xs text-muted-foreground">{t("dash_no_data")}</div>
                )}
              </CardContent>
            </Card>

            {/* Taux annulation */}
            <Card className="border-0 shadow-sm">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium">{t("dash_cancellation_rate")}</p>
                  <p className="text-3xl font-bold mt-1">{tauxAnnulation}%</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("dash_cancelled_of", { n: data.bookings.filter(b => b.statut === "cancelled").length, total: data.bookings.length })}
                  </p>
                </div>
                <div className="w-16 h-16 flex-shrink-0">
                  <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                    <circle cx="18" cy="18" r="14" fill="none" stroke="#f1f5f9" strokeWidth="4" />
                    <circle
                      cx="18" cy="18" r="14" fill="none"
                      stroke={tauxAnnulation > 30 ? "#ef4444" : tauxAnnulation > 15 ? "#f59e0b" : "#10b981"}
                      strokeWidth="4"
                      strokeDasharray={`${(tauxAnnulation / 100) * 87.96} 87.96`}
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </CardContent>
            </Card>

            {/* Top véhicules */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2 pt-4 px-5">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Car size={13} className="text-brand" /> {t("dash_top_vehicles")}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-4 space-y-3">
                {topVehicles.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{t("dash_no_data")}</p>
                ) : topVehicles.map((v, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="text-sm font-bold text-muted-foreground w-4">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{v.nom}</p>
                      <div className="h-1.5 bg-muted rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full transition-all duration-700"
                          style={{ width: `${(v.revenue / (topVehicles[0]?.revenue || 1)) * 100}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-emerald-600 whitespace-nowrap">{v.revenue.toLocaleString()} {devise}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

          </div>
        </div>

        {/* ── Réservations récentes ── */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3 pt-4 px-5">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">{t("dash_recent_bookings")}</CardTitle>
              <Link href="/dashboard/reservations" className="text-xs text-brand hover:underline font-medium flex items-center gap-1">
                {t("dash_view_all")} <ArrowRight size={11} />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    {[t("th_reference"), t("th_client"), t("th_trajet"), t("th_date"), t("th_montant"), t("th_statut")].map(h => (
                      <th key={h} className="text-left text-xs font-medium text-muted-foreground px-4 py-3 first:pl-6 last:pr-6">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recentBookings.length === 0 && (
                    <tr><td colSpan={6} className="px-6 py-8 text-center text-sm text-muted-foreground">{t("dash_no_bookings")}</td></tr>
                  )}
                  {recentBookings.map((b) => {
                    const cfg = BOOKING_STATUS_CONFIG[b.statut];
                    const Icon = STATUS_ICON[b.statut] ?? AlertCircle;
                    return (
                      <tr key={b.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                        <td className="pl-6 pr-4 py-3 text-xs font-mono text-muted-foreground whitespace-nowrap">{b.id}</td>
                        <td className="px-4 py-3 text-sm font-medium whitespace-nowrap">{b.client_prenom} {b.client_nom}</td>
                        <td className="px-4 py-3 text-sm text-muted-foreground max-w-[160px] truncate">{b.trajet}</td>
                        <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap"><Clock size={11} className="inline mr-1" />{b.date}</td>
                        <td className="px-4 py-3 text-sm font-semibold whitespace-nowrap">{b.montant.toLocaleString()} {b.devise}</td>
                        <td className="px-4 py-3 pr-6">
                          <Badge className={`inline-flex items-center gap-1 text-xs border ${cfg.class} bg-transparent whitespace-nowrap`}>
                            <Icon size={10} />{cfg.label}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

      </div>
    </>
  );
}
