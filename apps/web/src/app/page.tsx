"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Car, Package, MapPin, CheckCircle2, ArrowRight, Zap, Globe,
  BarChart3, Users, Smartphone, Bell, Clock,
  CreditCard, Headphones, FileText, MessageSquare, ChevronDown, Shield, ArrowUp,
} from "lucide-react";
import { APP_DOMAIN, SUPPORT_EMAIL } from "@/lib/constants";
import { useLang, type TKey } from "@/contexts/LanguageContext";

// ─── Illustrations SVG ────────────────────────────────────────────────────────

function VtcIllustration() {
  return (
    <svg viewBox="0 0 420 320" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <defs>
        <linearGradient id="road" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#22c55e" stopOpacity="0" />
          <stop offset="50%" stopColor="#22c55e" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="carGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="100%" stopColor="#16a34a" />
        </linearGradient>
      </defs>
      {/* City silhouette background */}
      <rect x="20" y="120" width="30" height="100" fill="#0f2e0f" rx="2" />
      <rect x="55" y="80" width="45" height="140" fill="#0a200a" rx="2" />
      <rect x="105" y="100" width="25" height="120" fill="#0f2e0f" rx="2" />
      <rect x="335" y="90" width="40" height="130" fill="#0a200a" rx="2" />
      <rect x="380" y="110" width="25" height="110" fill="#0f2e0f" rx="2" />
      {/* Window lights */}
      {[140, 160, 180].map(y => [60, 70, 80].map(x => (
        <rect key={`${x}-${y}`} x={x} y={y} width="8" height="6" fill="#4ade80" opacity="0.3" rx="1" />
      )))}
      {[100, 120, 140, 160].map(y => [340, 355, 365].map(x => (
        <rect key={`${x}-${y}`} x={x} y={y} width="7" height="5" fill="#4ade80" opacity="0.25" rx="1" />
      )))}
      {/* Road */}
      <rect x="0" y="220" width="420" height="60" fill="#0a1a0a" />
      <rect x="0" y="218" width="420" height="4" fill="url(#road)" />
      {/* Road dashes */}
      {[0, 70, 140, 210, 280, 350].map(x => (
        <rect key={x} x={x + 20} y="247" width="40" height="4" fill="#1a4a1a" rx="2" />
      ))}
      {/* Car body */}
      <g transform="translate(155, 185)">
        <rect x="0" y="22" width="110" height="38" fill="#162916" rx="6" />
        <path d="M20 22 L30 4 L80 4 L90 22Z" fill="#1a3a1a" />
        <path d="M28 8 L33 22 L78 22 L82 8Z" fill="#22c55e" opacity="0.15" />
        {/* Windows */}
        <rect x="30" y="8" width="22" height="13" fill="#4ade80" opacity="0.2" rx="2" />
        <rect x="57" y="8" width="22" height="13" fill="#4ade80" opacity="0.2" rx="2" />
        {/* Wheels */}
        <circle cx="22" cy="60" r="12" fill="#0a0f0a" />
        <circle cx="22" cy="60" r="6" fill="#162916" />
        <circle cx="22" cy="60" r="3" fill="#4ade80" opacity="0.6" />
        <circle cx="88" cy="60" r="12" fill="#0a0f0a" />
        <circle cx="88" cy="60" r="6" fill="#162916" />
        <circle cx="88" cy="60" r="3" fill="#4ade80" opacity="0.6" />
        {/* Headlights */}
        <rect x="100" y="30" width="10" height="8" fill="#4ade80" opacity="0.8" rx="2" />
        <ellipse cx="110" cy="34" rx="15" ry="8" fill="#4ade80" opacity="0.06" />
      </g>
      {/* Route dots */}
      <circle cx="80" cy="185" r="5" fill="#22c55e" opacity="0.6" />
      <circle cx="110" cy="185" r="3" fill="#22c55e" opacity="0.3" />
      <circle cx="135" cy="185" r="3" fill="#22c55e" opacity="0.3" />
      <circle cx="320" cy="185" r="3" fill="#22c55e" opacity="0.3" />
      <circle cx="345" cy="185" r="3" fill="#22c55e" opacity="0.3" />
      <circle cx="370" cy="185" r="5" fill="#4ade80" opacity="0.8" />
      {/* GPS pin destination */}
      <path d="M370 148 C370 135 380 125 370 110 C360 125 370 135 370 148Z" fill="#22c55e" opacity="0.8" />
      <circle cx="370" cy="110" r="8" fill="#22c55e" opacity="0.9" />
      <circle cx="370" cy="110" r="3" fill="white" opacity="0.8" />
      {/* Notification card */}
      <rect x="260" y="20" width="145" height="70" rx="12" fill="#0f2e0f" stroke="#22c55e" strokeWidth="0.5" strokeOpacity="0.4" />
      <text x="275" y="42" fill="#4ade80" fontSize="9" fontFamily="sans-serif" fontWeight="700">RÉSERVATION</text>
      <text x="275" y="56" fill="#f0fdf4" fontSize="8" fontFamily="sans-serif" opacity="0.7">Jean K. → Aéroport Abidjan</text>
      <text x="275" y="69" fill="#22c55e" fontSize="9" fontFamily="sans-serif" fontWeight="600">9 200 XOF · VTC</text>
      <circle cx="385" cy="33" r="6" fill="#22c55e" />
      <text x="382" y="37" fill="white" fontSize="8" fontFamily="sans-serif">✓</text>
    </svg>
  );
}

function LocationIllustration() {
  return (
    <svg viewBox="0 0 420 320" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <defs>
        <linearGradient id="calGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f2e0f" />
          <stop offset="100%" stopColor="#071207" />
        </linearGradient>
      </defs>
      {/* Main calendar card */}
      <rect x="60" y="30" width="220" height="260" rx="16" fill="url(#calGrad)" stroke="#22c55e" strokeWidth="0.5" strokeOpacity="0.3" />
      <rect x="60" y="30" width="220" height="56" rx="16" fill="#162916" />
      <rect x="60" y="68" width="220" height="18" fill="#162916" />
      <text x="135" y="60" fill="#f0fdf4" fontSize="12" fontFamily="sans-serif" fontWeight="700" textAnchor="middle">Juin 2026</text>
      {/* Days header */}
      {["L","M","M","J","V","S","D"].map((d, i) => (
        <text key={i} x={82 + i * 28} y="104" fill="#4ade80" fontSize="8" fontFamily="sans-serif" fontWeight="600" textAnchor="middle" opacity="0.7">{d}</text>
      ))}
      {/* Calendar days */}
      {[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30].map((d, i) => {
        const col = i % 7;
        const row = Math.floor(i / 7);
        const x = 82 + col * 28;
        const y = 125 + row * 28;
        const isBooked = [3,4,5,10,11,17,18,24,25].includes(d);
        const isAvail = [1,2,6,7,8,9,12,13,14,15,16,19,20,21,22,23,26,27,28,29,30].includes(d);
        return (
          <g key={d}>
            {isBooked && <rect x={x - 10} y={y - 10} width="20" height="20" rx="6" fill="#22c55e" opacity="0.25" />}
            <text x={x} y={y + 4} fill={isBooked ? "#4ade80" : isAvail ? "#f0fdf4" : "#f0fdf4"} fontSize="9" fontFamily="sans-serif" textAnchor="middle" opacity={isBooked ? 1 : 0.6}>{d}</text>
          </g>
        );
      })}
      {/* Legend */}
      <rect x="80" y="270" width="10" height="10" rx="3" fill="#22c55e" opacity="0.3" />
      <text x="96" y="279" fill="#f0fdf4" fontSize="8" fontFamily="sans-serif" opacity="0.5">Réservé</text>
      <rect x="140" y="270" width="10" height="10" rx="3" fill="#0a200a" />
      <text x="156" y="279" fill="#f0fdf4" fontSize="8" fontFamily="sans-serif" opacity="0.5">Libre</text>
      {/* Vehicle card right */}
      <rect x="295" y="50" width="115" height="160" rx="14" fill="#0a1a0a" stroke="#22c55e" strokeWidth="0.5" strokeOpacity="0.2" />
      <rect x="305" y="60" width="95" height="60" rx="8" fill="#162916" />
      {/* Simple car top view */}
      <rect x="325" y="68" width="55" height="30" rx="6" fill="#1a3a1a" />
      <rect x="330" y="72" width="18" height="12" rx="3" fill="#4ade80" opacity="0.2" />
      <rect x="352" y="72" width="18" height="12" rx="3" fill="#4ade80" opacity="0.2" />
      <circle cx="325" cy="98" r="5" fill="#0a0f0a" />
      <circle cx="380" cy="98" r="5" fill="#0a0f0a" />
      <text x="352" y="143" fill="#4ade80" fontSize="9" fontFamily="sans-serif" fontWeight="700" textAnchor="middle">Berline</text>
      <text x="352" y="156" fill="#f0fdf4" fontSize="8" fontFamily="sans-serif" textAnchor="middle" opacity="0.6">85 000 XOF/j</text>
      <text x="352" y="170" fill="#22c55e" fontSize="8" fontFamily="sans-serif" textAnchor="middle" fontWeight="600">Disponible</text>
      {/* Caution badge */}
      <rect x="295" y="220" width="115" height="50" rx="10" fill="#162916" stroke="#22c55e" strokeWidth="0.5" strokeOpacity="0.3" />
      <text x="352" y="240" fill="#f0fdf4" fontSize="8" fontFamily="sans-serif" textAnchor="middle" opacity="0.7">Caution bloquée</text>
      <text x="352" y="255" fill="#22c55e" fontSize="10" fontFamily="sans-serif" textAnchor="middle" fontWeight="700">150 000 XOF</text>
    </svg>
  );
}

function DeliveryIllustration() {
  return (
    <svg viewBox="0 0 420 320" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <defs>
        <linearGradient id="mapGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#050a05" />
          <stop offset="100%" stopColor="#0a1a0a" />
        </linearGradient>
      </defs>
      {/* Map background */}
      <rect x="20" y="20" width="380" height="280" rx="16" fill="url(#mapGrad)" stroke="#22c55e" strokeWidth="0.5" strokeOpacity="0.15" />
      {/* Map grid lines */}
      {[70, 120, 170, 220, 270].map(y => (
        <line key={y} x1="20" y1={y} x2="400" y2={y} stroke="#22c55e" strokeOpacity="0.04" strokeWidth="1" />
      ))}
      {[80, 140, 200, 260, 320, 380].map(x => (
        <line key={x} x1={x} y1="20" x2={x} y2="300" stroke="#22c55e" strokeOpacity="0.04" strokeWidth="1" />
      ))}
      {/* Route line */}
      <path d="M80 240 C80 200 120 180 160 160 C200 140 240 130 280 110 C310 95 330 80 355 65" stroke="#22c55e" strokeWidth="2.5" strokeDasharray="8 4" opacity="0.6" strokeLinecap="round" />
      {/* Start pin */}
      <circle cx="80" cy="240" r="16" fill="#162916" stroke="#22c55e" strokeWidth="1.5" strokeOpacity="0.6" />
      <text x="80" y="244" fill="#4ade80" fontSize="11" textAnchor="middle">📦</text>
      {/* End pin */}
      <circle cx="355" cy="65" r="16" fill="#22c55e" opacity="0.9" />
      <text x="355" y="69" fill="white" fontSize="11" textAnchor="middle">🏠</text>
      {/* Moto on route */}
      <circle cx="220" cy="130" r="20" fill="#162916" stroke="#22c55e" strokeWidth="1" strokeOpacity="0.5" />
      <text x="220" y="134" fill="#4ade80" fontSize="14" textAnchor="middle">🏍️</text>
      {/* Tracking card */}
      <rect x="30" y="30" width="160" height="100" rx="12" fill="#0f2e0f" stroke="#22c55e" strokeWidth="0.5" strokeOpacity="0.3" />
      <text x="45" y="52" fill="#4ade80" fontSize="8" fontFamily="sans-serif" fontWeight="700">SUIVI EN TEMPS RÉEL</text>
      <text x="45" y="68" fill="#f0fdf4" fontSize="9" fontFamily="sans-serif" opacity="0.8">TBD-LIV-A3F8K2M</text>
      {/* Status steps */}
      {[
        { label: "Collecté", done: true, y: 82 },
        { label: "En transit", done: true, y: 96 },
        { label: "Livré", done: false, y: 110 },
      ].map(s => (
        <g key={s.label}>
          <circle cx="48" cy={s.y - 3} r="4" fill={s.done ? "#22c55e" : "#162916"} stroke={s.done ? "#22c55e" : "#4ade80"} strokeOpacity="0.4" strokeWidth="1" />
          <text x="58" y={s.y} fill={s.done ? "#f0fdf4" : "#4ade80"} fontSize="8" fontFamily="sans-serif" opacity={s.done ? 0.8 : 0.45}>{s.label}</text>
        </g>
      ))}
      {/* Photo proof card */}
      <rect x="245" y="190" width="145" height="100" rx="12" fill="#0f2e0f" stroke="#22c55e" strokeWidth="0.5" strokeOpacity="0.3" />
      <text x="260" y="210" fill="#4ade80" fontSize="8" fontFamily="sans-serif" fontWeight="700">PREUVE LIVRAISON</text>
      <rect x="260" y="218" width="55" height="40" rx="6" fill="#162916" />
      <text x="288" y="242" fill="#22c55e" fontSize="16" textAnchor="middle">📷</text>
      <rect x="323" y="218" width="55" height="40" rx="6" fill="#162916" />
      <text x="350" y="242" fill="#22c55e" fontSize="16" textAnchor="middle">✍️</text>
      <text x="260" y="274" fill="#f0fdf4" fontSize="7.5" fontFamily="sans-serif" opacity="0.6">Photo · Signature</text>
      <text x="260" y="284" fill="#22c55e" fontSize="8" fontFamily="sans-serif" fontWeight="600">Livré à 14:32 ✓</text>
    </svg>
  );
}

// ─── Data ─────────────────────────────────────────────────────────────────────

function getModules(t: (key: TKey) => string) {
  return [
    {
      id: "vtc",
      label: t("mk_mod_vtc_label"),
      title: t("mk_mod_vtc_title"),
      desc: t("mk_mod_vtc_desc"),
      features: [t("mk_mod_vtc_f1"), t("mk_mod_vtc_f2"), t("mk_mod_vtc_f3"), t("mk_mod_vtc_f4")],
      Illustration: VtcIllustration,
      accent: "#22c55e",
    },
    {
      id: "location",
      label: t("mk_mod_loc_label"),
      title: t("mk_mod_loc_title"),
      desc: t("mk_mod_loc_desc"),
      features: [t("mk_mod_loc_f1"), t("mk_mod_loc_f2"), t("mk_mod_loc_f3"), t("mk_mod_loc_f4")],
      Illustration: LocationIllustration,
      accent: "#34d399",
    },
    {
      id: "livraison",
      label: t("mk_mod_liv_label"),
      title: t("mk_mod_liv_title"),
      desc: t("mk_mod_liv_desc"),
      features: [t("mk_mod_liv_f1"), t("mk_mod_liv_f2"), t("mk_mod_liv_f3"), t("mk_mod_liv_f4")],
      Illustration: DeliveryIllustration,
      accent: "#2dd4bf",
    },
  ];
}

function getBenefits(t: (key: TKey) => string) {
  return [
    { icon: Zap,           label: t("mk_ben1") },
    { icon: Globe,         label: t("mk_ben2") },
    { icon: Shield,        label: t("mk_ben3") },
    { icon: BarChart3,     label: t("mk_ben4") },
    { icon: Users,         label: t("mk_ben5") },
    { icon: Smartphone,    label: t("mk_ben6") },
    { icon: Bell,          label: t("mk_ben7") },
    { icon: CreditCard,    label: t("mk_ben8") },
    { icon: FileText,      label: t("mk_ben9") },
    { icon: Headphones,    label: t("mk_ben10") },
    { icon: Clock,         label: t("mk_ben11") },
    { icon: MessageSquare, label: t("mk_ben12") },
  ];
}

function getHowItWorks(t: (key: TKey) => string) {
  return [
    { n: "01", title: t("mk_how_s1_title"), desc: t("mk_how_s1_desc"), icon: Users },
    { n: "02", title: t("mk_how_s2_title"), desc: t("mk_how_s2_desc"), icon: Car },
    { n: "03", title: t("mk_how_s3_title"), desc: t("mk_how_s3_desc"), icon: Bell },
  ];
}

function getFaqItems(t: (key: TKey) => string) {
  return [
    { q: t("mk_faq_q1"), a: t("mk_faq_a1") },
    { q: t("mk_faq_q2"), a: t("mk_faq_a2") },
    { q: t("mk_faq_q3"), a: t("mk_faq_a3") },
    { q: t("mk_faq_q4"), a: t("mk_faq_a4") },
    { q: t("mk_faq_q5"), a: t("mk_faq_a5") },
    { q: t("mk_faq_q6"), a: t("mk_faq_a6") },
  ];
}

// ─── FAQ Item ─────────────────────────────────────────────────────────────────

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-white/5">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between py-5 text-left gap-6 group"
      >
        <span className="font-semibold text-white/80 text-sm sm:text-base group-hover:text-white transition-colors">{q}</span>
        <ChevronDown size={16} className={`text-green-600 flex-shrink-0 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="pb-5">
          <p className="text-sm text-white/60 leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function LandingPage() {
  const { t, lang, setLang } = useLang();
  const MODULES = getModules(t);
  const BENEFITS = getBenefits(t);
  const HOW_IT_WORKS = getHowItWorks(t);
  const FAQ_ITEMS = getFaqItems(t);
  const heroRef      = useRef<HTMLElement>(null);
  const heroTextRef  = useRef<HTMLDivElement>(null);
  const statsRef     = useRef<HTMLElement>(null);
  const modulesRef   = useRef<HTMLElement>(null);
  const stepsRef     = useRef<HTMLElement>(null);
  const benefitsRef  = useRef<HTMLElement>(null);
  const pricingRef   = useRef<HTMLElement>(null);
  const ctaRef       = useRef<HTMLElement>(null);
  const cursorRef    = useRef<HTMLDivElement>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  // ── Bouton retour en haut — apparaît après un peu de défilement ──────────
  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 600);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
  };

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Respecte prefers-reduced-motion : affiche directement le contenu final,
    // sans les animations d'entrée/scroll/parallaxe (le contenu reste visible par défaut,
    // aucune classe CSS ne le masque avant l'exécution de GSAP).
    if (prefersReducedMotion) {
      document.querySelectorAll<HTMLElement>(".stat-num").forEach(el => {
        const target = parseFloat(el.getAttribute("data-val") ?? "0");
        const suffix = el.getAttribute("data-suffix") ?? "";
        el.textContent = Math.round(target) + suffix;
      });
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    gsap.config({ autoSleep: 0 });     // Keep ticker alive even when tab is hidden
    gsap.ticker.lagSmoothing(0);       // Prevent lag catch-up on tab re-focus

    let ctx: ReturnType<typeof gsap.context> | undefined;

    // Small delay to let React Strict Mode's double-invoke settle before animating
    const timer = setTimeout(() => {
      ctx = gsap.context(() => {

      // ── Hero entrance ──────────────────────────────────────────────────
      gsap.fromTo(".hero-word",
        { y: 50, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.12, duration: 0.9, ease: "power3.out", delay: 0.15 }
      );
      gsap.fromTo(".hero-sub",
        { y: 25, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: "power2.out", delay: 0.75 }
      );
      gsap.fromTo(".hero-cta",
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7, ease: "power2.out", delay: 1.05, stagger: 0.1 }
      );
      gsap.fromTo(".hero-mockup",
        { x: 50, opacity: 0 },
        { x: 0, opacity: 1, duration: 1.1, ease: "power3.out", delay: 0.4 }
      );
      gsap.fromTo(".hero-badge",
        { scale: 0.8, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.7)", delay: 1.5 }
      );

      // ── Stats counter ──────────────────────────────────────────────────
      document.querySelectorAll(".stat-num").forEach(el => {
        const target = parseFloat(el.getAttribute("data-val") ?? "0");
        const suffix = el.getAttribute("data-suffix") ?? "";
        const obj = { val: 0 };
        ScrollTrigger.create({
          trigger: el,
          start: "top 85%",
          once: true,
          onEnter: () => {
            gsap.to(obj, {
              val: target, duration: 2, ease: "power2.out",
              onUpdate: () => { el.textContent = Math.round(obj.val) + suffix; },
            });
          },
        });
      });

      // ── Reveal on scroll ──────────────────────────────────────────────
      gsap.utils.toArray<Element>(".reveal").forEach(el => {
        gsap.fromTo(el,
          { y: 45, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.8, ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 82%", once: true }
          }
        );
      });

      // ── Stagger groups ────────────────────────────────────────────────
      gsap.utils.toArray<Element>(".stagger-group").forEach(group => {
        const items = group.querySelectorAll(".stagger-item");
        gsap.fromTo(items,
          { y: 35, opacity: 0 },
          { y: 0, opacity: 1, stagger: 0.08, duration: 0.65, ease: "power2.out",
            scrollTrigger: { trigger: group, start: "top 80%", once: true }
          }
        );
      });

      // ── Module illustrations ──────────────────────────────────────────
      gsap.utils.toArray<Element>(".module-illus").forEach(el => {
        gsap.fromTo(el,
          { x: 45, opacity: 0 },
          { x: 0, opacity: 1, duration: 1, ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 75%", once: true }
          }
        );
      });

      // ── CTA section ──────────────────────────────────────────────────
      gsap.fromTo(".cta-title",
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, ease: "power2.out",
          scrollTrigger: { trigger: ".cta-title", start: "top 80%", once: true }
        }
      );

      });

    }, 100);

    // ── Mouse parallax (outside timeout — no strict mode conflict) ─────
    const xTo = gsap.quickTo(".hero-mockup", "x", { duration: 0.7, ease: "power2.out" });
    const yTo = gsap.quickTo(".hero-mockup", "y", { duration: 0.7, ease: "power2.out" });
    const cursorEl = cursorRef.current;

    const handleMouseMove = (e: MouseEvent) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      xTo((e.clientX - cx) / cx * 14);
      yTo((e.clientY - cy) / cy * 9);
      if (cursorEl) {
        gsap.to(cursorEl, { x: e.clientX - 10, y: e.clientY - 10, duration: 0.12, ease: "none" });
      }
    };

    const hero = heroRef.current;
    hero?.addEventListener("mousemove", handleMouseMove);

    return () => {
      clearTimeout(timer);
      ctx?.revert();
      hero?.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  // Magnetic button effect — désactivé si prefers-reduced-motion
  const handleMagnet = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) * 0.25;
    const y = (e.clientY - rect.top - rect.height / 2) * 0.25;
    gsap.to(e.currentTarget, { x, y, duration: 0.3, ease: "power2.out" });
  };
  const handleMagnetLeave = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.to(e.currentTarget, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1, 0.5)" });
  };

  return (
    <div className="bg-[#050a05] text-white overflow-x-hidden">

      {/* Cursor glow */}
      <div ref={cursorRef} className="pointer-events-none fixed z-[9999] w-5 h-5 rounded-full bg-green-500/20 mix-blend-screen blur-sm hidden lg:block" style={{ top: 0, left: 0 }} />

      {/* Retour en haut */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label={t("mk_back_to_top_aria")}
        className={`fixed bottom-6 right-4 sm:right-6 z-40 w-11 h-11 rounded-full bg-green-500 hover:bg-green-400 text-white shadow-xl shadow-green-500/30 flex items-center justify-center transition-all duration-300 cursor-pointer ${
          showBackToTop ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 translate-y-3 pointer-events-none"
        }`}
      >
        <ArrowUp size={18} />
      </button>

      {/* ── Nav ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-[#050a05]/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-green-600 flex items-center justify-center shadow-lg shadow-green-600/40">
              <span className="text-white font-bold text-sm">T</span>
            </div>
            <span className="font-bold text-white text-lg tracking-tight">Tobi Drive</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-white/55">
            {[["#modules", t("mk_nav_modules")], ["#comment", t("mk_nav_how")], ["#tarifs", t("mk_nav_pricing")], ["#faq", t("mk_nav_faq")]].map(([href, label]) => (
              <a key={href} href={href} className="hover:text-white transition-colors duration-200">{label}</a>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setLang(lang === "fr" ? "en" : lang === "en" ? "es" : "fr")}
              className="hidden sm:flex items-center gap-1 text-xs font-semibold text-white/50 hover:text-white border border-white/10 hover:border-white/25 rounded-full px-2.5 py-1 transition-colors"
              title={lang === "fr" ? "Switch to English" : lang === "en" ? "Cambiar a español" : "Passer en français"}
            >
              <Globe size={11} /> {lang.toUpperCase()}
            </button>
            <Link href="/sign-in" className="hidden sm:block text-sm font-medium text-white/55 hover:text-white transition-colors px-3 py-1.5">
              {t("mk_nav_signin")}
            </Link>
            <Link
              href="/sign-up"
              className="text-sm font-semibold bg-green-600 hover:bg-green-500 text-white px-5 py-2 rounded-full transition-all duration-200 shadow-lg shadow-green-600/30 hover:shadow-green-500/40"
              onMouseMove={handleMagnet}
              onMouseLeave={handleMagnetLeave}
            >
              {t("mk_nav_signup")}
            </Link>
          </div>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section ref={heroRef} className="relative min-h-screen flex flex-col justify-center overflow-hidden pt-16">
        {/* Background grid */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: "radial-gradient(circle, #4ade80 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
          <div className="absolute top-1/4 right-0 w-[600px] h-[600px] bg-green-600/8 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-emerald-400/5 rounded-full blur-[100px]" />
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center min-h-[calc(100vh-64px)] py-20">

            {/* Left */}
            <div className="space-y-8 relative z-10">
              <div className="hero-word inline-flex items-center gap-2 bg-green-600/10 border border-green-600/20 rounded-full px-4 py-1.5 text-xs text-green-500 font-semibold tracking-wide uppercase">
                <Zap size={11} className="text-green-500" />
                {t("mk_hero_badge")}
              </div>

              <div className="overflow-hidden">
                <h1 className="text-5xl sm:text-6xl xl:text-7xl font-black leading-[0.95] tracking-tighter">
                  <span className="hero-word block overflow-hidden"><span className="block">{t("mk_hero_line1")}</span></span>
                  <span className="hero-word block overflow-hidden"><span className="block text-green-500">{t("mk_hero_line2")}</span></span>
                  <span className="hero-word block overflow-hidden"><span className="block">{t("mk_hero_line3")}</span></span>
                  <span className="hero-word block overflow-hidden"><span className="block text-green-500">{t("mk_hero_line4")}</span></span>
                </h1>
              </div>

              <p className="hero-sub text-base sm:text-lg text-white/60 leading-relaxed max-w-md">
                {t("mk_hero_sub")}
              </p>

              <div className="hero-cta flex flex-col sm:flex-row gap-3">
                <Link
                  href="/sign-up"
                  className="inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white font-bold px-8 py-4 rounded-full transition-all duration-200 text-base shadow-2xl shadow-green-600/30 hover:shadow-green-500/40 hover:scale-[1.02]"
                  onMouseMove={handleMagnet}
                  onMouseLeave={handleMagnetLeave}
                >
                  {t("mk_hero_cta_primary")} <ArrowRight size={16} />
                </Link>
                <a href="#modules" className="inline-flex items-center justify-center gap-2 border border-white/10 hover:border-white/25 text-white/50 hover:text-white font-medium px-8 py-4 rounded-full transition-all duration-200 text-base">
                  {t("mk_hero_cta_secondary")}
                </a>
              </div>

              <div className="hero-cta flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-white/40 font-medium">
                {[t("mk_hero_trust1"), t("mk_hero_trust2"), t("mk_hero_trust3")].map(tr => (
                  <span key={tr}>{tr}</span>
                ))}
              </div>
            </div>

            {/* Right — mockup */}
            <div className="hero-mockup relative hidden lg:block">
              {/* Glow behind mockup */}
              <div className="absolute -inset-8 bg-green-600/5 rounded-3xl blur-2xl" />
              <div className="relative bg-[#0a140a] border border-white/8 rounded-3xl p-5 shadow-2xl">
                {/* Fake browser bar */}
                <div className="flex items-center gap-2 mb-4 pb-4 border-b border-white/5">
                  <div className="flex gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-red-500/40" /><div className="w-2.5 h-2.5 rounded-full bg-yellow-500/40" /><div className="w-2.5 h-2.5 rounded-full bg-green-600/40" /></div>
                  <div className="flex-1 bg-white/5 rounded-lg px-3 py-1 text-[11px] text-white/25 text-center">dashboard.{APP_DOMAIN}</div>
                </div>
                {/* KPI row */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  {[
                    { label: t("mk_mock_kpi_bookings"), val: "147", color: "text-green-500" },
                    { label: t("mk_mock_kpi_revenue"), val: "1.2M XOF", color: "text-emerald-400" },
                    { label: t("mk_mock_kpi_completion"), val: "96%", color: "text-teal-400" },
                  ].map(k => (
                    <div key={k.label} className="bg-white/3 border border-white/5 rounded-xl p-3">
                      <p className={`text-lg font-bold ${k.color}`}>{k.val}</p>
                      <p className="text-[10px] text-white/30 mt-0.5">{k.label}</p>
                    </div>
                  ))}
                </div>
                {/* Booking list */}
                <div className="space-y-2">
                  {[
                    { ref: "TBD-VTC-A3F8K2M", client: "Jean Kouassi", status: t("status_confirmed"), color: "text-green-500 bg-green-500/10" },
                    { ref: "TBD-LIV-B7C1D9E", client: "Aminata Diallo", status: t("liv_status_in_transit"), color: "text-blue-400 bg-blue-400/10" },
                    { ref: "TBD-VTC-Z4P2Q6R", client: "Ismaël Touré", status: t("status_pending"), color: "text-amber-400 bg-amber-400/10" },
                  ].map(b => (
                    <div key={b.ref} className="flex items-center justify-between bg-white/3 border border-white/5 rounded-xl px-3 py-2.5">
                      <div>
                        <p className="text-xs font-mono text-white/40">{b.ref}</p>
                        <p className="text-xs font-semibold text-white/80 mt-0.5">{b.client}</p>
                      </div>
                      <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full ${b.color}`}>{b.status}</span>
                    </div>
                  ))}
                </div>
              </div>
              {/* Notification badge */}
              <div className="hero-badge absolute -top-4 -right-4 bg-green-600 text-white text-xs font-bold px-3 py-2 rounded-2xl shadow-lg shadow-green-600/40 flex items-center gap-1.5">
                <Bell size={11} /> {t("mk_mock_notif_badge")}
              </div>
              <div className="absolute -bottom-4 -left-4 bg-[#0a140a] border border-white/10 rounded-2xl px-4 py-2.5 shadow-xl">
                <p className="text-[10px] text-white/30">{t("mk_mock_widget_active")}</p>
                <p className="text-xs font-semibold text-green-500 mt-0.5">{t("mk_mock_sites_connected")}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll indicator — masqué sur mobile pour éviter le chevauchement avec le contenu du hero */}
        <div className="hidden sm:flex absolute bottom-8 left-1/2 -translate-x-1/2 flex-col items-center gap-2 text-white/30">
          <span className="text-xs font-medium tracking-widest uppercase">{t("mk_hero_scroll")}</span>
          <div className="w-px h-12 bg-gradient-to-b from-white/30 to-transparent animate-pulse" />
        </div>
      </section>

      {/* ── STATS ── */}
      <section ref={statsRef} className="relative min-h-screen flex items-center border-t border-white/5">
        <div className="absolute inset-0 pointer-events-none bg-[#070d07]" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-24 w-full relative">
          <div className="text-center mb-20 reveal">
            <span className="text-xs font-bold text-green-600 uppercase tracking-[0.25em]">{t("mk_stats_label")}</span>
            <h2 className="text-4xl sm:text-5xl font-black mt-4 tracking-tight">{t("mk_stats_title_l1")}<br />{t("mk_stats_title_l2")}</h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/5">
            {[
              { val: 220, suffix: "+", label: t("mk_stat1_label"), sub: t("mk_stat1_sub") },
              { val: 3, suffix: "", label: t("mk_stat2_label"), sub: t("mk_stat2_sub") },
              { val: 4, suffix: "", label: t("mk_stat3_label"), sub: t("mk_stat3_sub") },
              { val: 10, suffix: " min", label: t("mk_stat4_label"), sub: t("mk_stat4_sub") },
            ].map((s, i) => (
              <div key={i} className="bg-[#070d07] p-10 text-center group hover:bg-[#0a140a] transition-colors">
                <p className="stat-num text-5xl sm:text-6xl font-black text-green-500 mb-3 tabular-nums" data-val={s.val} data-suffix={s.suffix}>0{s.suffix}</p>
                <p className="text-base font-bold text-white/80 mb-1">{s.label}</p>
                <p className="text-xs text-white/45">{s.sub}</p>
              </div>
            ))}
          </div>
          {/* Trust strip */}
          <div className="mt-16 reveal">
            <div className="flex flex-wrap justify-center gap-x-10 gap-y-4 text-sm text-white/40 font-medium">
              {[t("mk_trust1"), t("mk_trust2"), t("mk_trust3"), t("mk_trust4")].map(tr => (
                <span key={tr} className="hover:text-white/50 transition-colors">{tr}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── MODULES ── */}
      <section ref={modulesRef} id="modules" className="border-t border-white/5">
        {MODULES.map((mod, i) => (
          <div key={mod.id} className="relative min-h-screen flex items-center border-b border-white/5" style={{ background: i % 2 === 0 ? "#050a05" : "#070d07" }}>
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: "radial-gradient(circle, #4ade80 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
            </div>
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-24 w-full">
              <div className={`grid grid-cols-1 lg:grid-cols-2 gap-16 items-center ${i % 2 === 1 ? "lg:flex-row-reverse" : ""}`} style={{ direction: i % 2 === 1 ? "rtl" : "ltr" }}>
                <div style={{ direction: "ltr" }}>
                  <div className="reveal space-y-7">
                    <span className="text-xs font-bold uppercase tracking-[0.25em]" style={{ color: mod.accent }}>{mod.label}</span>
                    <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">{mod.title}</h2>
                    <p className="text-base text-white/60 leading-relaxed max-w-lg">{mod.desc}</p>
                    <ul className="space-y-3 stagger-group">
                      {mod.features.map(f => (
                        <li key={f} className="stagger-item flex items-center gap-3 text-sm text-white/70">
                          <div className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center" style={{ background: `${mod.accent}20` }}>
                            <CheckCircle2 size={12} style={{ color: mod.accent }} />
                          </div>
                          {f}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="/sign-up"
                      className="inline-flex items-center gap-2 font-semibold text-sm px-6 py-3 rounded-full border transition-all duration-200 hover:scale-[1.02]"
                      style={{ color: mod.accent, borderColor: `${mod.accent}30`, background: `${mod.accent}08` } as React.CSSProperties}
                    >
                      {t("mk_mod_activate_btn")} <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
                <div className="module-illus" style={{ direction: "ltr" }}>
                  <div className="relative">
                    <div className="absolute -inset-4 rounded-3xl blur-2xl" style={{ background: `${mod.accent}06` }} />
                    <div className="relative bg-[#0a140a] border border-white/8 rounded-3xl p-6 shadow-2xl aspect-[4/3]">
                      <mod.Illustration />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* ── HOW IT WORKS ── */}
      <section ref={stepsRef} id="comment" className="relative min-h-screen flex items-center border-t border-white/5 bg-[#070d07]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-24 w-full">
          <div className="text-center mb-20 reveal">
            <span className="text-xs font-bold text-green-600 uppercase tracking-[0.25em]">{t("mk_how_label")}</span>
            <h2 className="text-4xl sm:text-5xl font-black mt-4 tracking-tight">{t("mk_how_title")}</h2>
          </div>
          <div className="relative">
            {/* Connector line */}
            <div className="hidden md:block absolute top-16 left-[calc(16.66%+2rem)] right-[calc(16.66%+2rem)] h-px bg-gradient-to-r from-transparent via-green-600/30 to-transparent" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12 stagger-group">
              {HOW_IT_WORKS.map(s => (
                <div key={s.n} className="stagger-item text-center space-y-5">
                  <div className="relative inline-flex">
                    <div className="absolute inset-0 rounded-2xl bg-green-600/20 blur-xl" />
                    <div className="relative w-16 h-16 rounded-2xl bg-green-600 flex items-center justify-center shadow-xl shadow-green-600/30 mx-auto">
                      <span className="text-white font-black text-xl">{s.n}</span>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-xl mb-2">{s.title}</h3>
                    <p className="text-sm text-white/55 leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-16 text-center reveal">
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white font-bold px-9 py-4 rounded-full transition-all duration-200 text-base shadow-2xl shadow-green-600/30 hover:scale-[1.02]"
              onMouseMove={handleMagnet}
              onMouseLeave={handleMagnetLeave}
            >
              {t("mk_how_cta")} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── BENEFITS ── */}
      <section ref={benefitsRef} className="relative border-t border-white/5 bg-[#050a05] py-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14 reveal">
            <span className="text-xs font-bold text-green-600 uppercase tracking-[0.25em]">{t("mk_benefits_label")}</span>
            <h2 className="text-3xl sm:text-4xl font-black mt-4 tracking-tight">{t("mk_benefits_title")}</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 stagger-group">
            {BENEFITS.map(b => (
              <div key={b.label} className="stagger-item flex items-center gap-3 bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 hover:border-green-600/20 transition-all duration-200 rounded-xl px-4 py-3 group cursor-default">
                <b.icon size={14} className="text-green-600 flex-shrink-0 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium text-white/55 group-hover:text-white/80 leading-tight transition-colors">{b.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section ref={pricingRef} id="tarifs" className="relative border-t border-white/5 bg-[#070d07] py-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14 reveal">
            <span className="text-xs font-bold text-green-600 uppercase tracking-[0.25em]">{t("mk_pricing_label")}</span>
            <h2 className="text-3xl sm:text-4xl font-black mt-4 tracking-tight">{t("mk_pricing_title")}</h2>
            <p className="text-white/50 mt-3 max-w-xl mx-auto text-sm sm:text-base">{t("mk_pricing_sub")}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger-group">
            {[
              { icon: Car, title: t("mk_price_vtc_title"), color: "#22c55e", bg: "#22c55e15", border: "#22c55e25", features: [t("mk_price_vtc_f1"), t("mk_price_vtc_f2"), t("mk_price_vtc_f3"), t("mk_price_vtc_f4")] },
              { icon: MapPin, title: t("mk_price_loc_title"), color: "#34d399", bg: "#34d39915", border: "#34d39925", features: [t("mk_price_loc_f1"), t("mk_price_loc_f2"), t("mk_price_loc_f3"), t("mk_price_loc_f4")] },
              { icon: Package, title: t("mk_price_liv_title"), color: "#2dd4bf", bg: "#2dd4bf15", border: "#2dd4bf25", features: [t("mk_price_liv_f1"), t("mk_price_liv_f2"), t("mk_price_liv_f3"), t("mk_price_liv_f4")] },
              { icon: null, title: t("mk_price_bundle_title"), color: "#4ade80", bg: "transparent", border: "transparent", best: true, features: [t("mk_price_bundle_f1"), t("mk_price_bundle_f2"), t("mk_price_bundle_f3"), t("mk_price_bundle_f4")] },
            ].map((p, i) => (
              <div key={p.title} className={`stagger-item relative flex flex-col p-6 rounded-2xl border transition-all duration-200 hover:-translate-y-1 ${p.best ? "bg-green-600" : "bg-white/[0.025] hover:bg-white/[0.05]"}`} style={{ borderColor: p.best ? "transparent" : p.border }}>
                {p.best && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#050a05] text-green-500 text-[10px] font-bold px-3 py-1 rounded-full border border-green-600/30 whitespace-nowrap">
                    {t("mk_price_best_value")}
                  </div>
                )}
                <div className="mb-5">
                  <div className="w-11 h-11 rounded-2xl flex items-center justify-center mb-4" style={{ background: p.best ? "rgba(255,255,255,0.2)" : p.bg }}>
                    {p.icon ? <p.icon size={20} style={{ color: p.best ? "white" : p.color }} /> : <span className="text-xl">✦</span>}
                  </div>
                  <p className={`font-bold text-lg ${p.best ? "text-white" : "text-white/80"}`}>{p.title}</p>
                </div>
                <ul className="space-y-2.5 flex-1 mb-6">
                  {p.features.map(f => (
                    <li key={f} className={`flex items-start gap-2 text-xs ${p.best ? "text-white/80" : "text-white/60"}`}>
                      <CheckCircle2 size={12} className="flex-shrink-0 mt-0.5" style={{ color: p.best ? "white" : p.color }} />{f}
                    </li>
                  ))}
                </ul>
                <Link href="/sign-up" className={`block text-center text-sm font-bold py-2.5 rounded-full transition-all duration-200 ${p.best ? "bg-white text-green-600 hover:bg-green-50" : "border hover:opacity-80"}`} style={p.best ? {} : { borderColor: p.border, color: p.color }}>
                  {t("mk_price_start_btn")}
                </Link>
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-white/35 mt-8">{t("mk_price_footer")}</p>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="relative border-t border-white/5 bg-[#050a05] py-24 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-14 reveal">
            <span className="text-xs font-bold text-green-600 uppercase tracking-[0.25em]">{t("mk_faq_label")}</span>
            <h2 className="text-3xl sm:text-4xl font-black mt-4 tracking-tight">{t("mk_faq_title")}</h2>
          </div>
          <div className="reveal">
            {FAQ_ITEMS.map(item => <FaqItem key={item.q} q={item.q} a={item.a} />)}
          </div>
          <div className="text-center mt-12 reveal">
            <p className="text-white/40 text-sm">{t("mk_faq_other_q")} <a href={`mailto:${SUPPORT_EMAIL}`} className="text-green-600 hover:text-green-500 font-medium transition-colors">{t("mk_faq_contact")}</a></p>
          </div>
        </div>
      </section>

      {/* ── CTA FINAL ── */}
      <section ref={ctaRef} className="relative min-h-screen flex items-center border-t border-white/5 bg-[#070d07] overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-green-600/6 rounded-full blur-[120px]" />
          <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: "radial-gradient(circle, #4ade80 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
        </div>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 w-full text-center relative">
          <div className="cta-title space-y-6">
            <div className="inline-flex items-center gap-2 bg-green-600/10 border border-green-600/20 rounded-full px-4 py-1.5 text-xs text-green-500 font-semibold tracking-wide uppercase">
              <Zap size={11} /> {t("mk_cta_badge")}
            </div>
            <h2 className="text-4xl sm:text-6xl lg:text-7xl font-black leading-tight tracking-tighter">
              {t("mk_cta_title_l1")}<br />
              <span className="text-green-500">{t("mk_cta_title_l2")}</span>
            </h2>
            <p className="text-white/50 text-base sm:text-lg max-w-xl mx-auto leading-relaxed">
              {t("mk_cta_sub")}
            </p>
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white font-black px-10 py-5 rounded-full transition-all duration-200 text-lg shadow-2xl shadow-green-600/30 hover:shadow-green-500/40 hover:scale-[1.02]"
              onMouseMove={handleMagnet}
              onMouseLeave={handleMagnetLeave}
            >
              {t("mk_cta_btn")} <ArrowRight size={18} />
            </Link>
            <p className="text-xs text-white/35">{t("mk_cta_footer")}</p>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-[#030703] border-t border-white/5 px-4 sm:px-6 py-10">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-8">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-green-600 flex items-center justify-center">
                <span className="text-white font-bold text-xs">T</span>
              </div>
              <span className="font-bold text-white text-base">Tobi Drive</span>
            </div>
            <p className="text-xs text-white/35 max-w-xs">{t("mk_footer_tagline")}</p>
          </div>
          <div className="border-t border-white/5 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/35">
            <p>{t("mk_footer_copyright")}</p>
            <div className="flex gap-5">
              {[t("mk_footer_terms"), t("mk_footer_privacy"), t("mk_footer_legal")].map(l => <Link key={l} href="#" className="hover:text-white/60 transition-colors">{l}</Link>)}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-white/60 transition-colors">{t("mk_footer_contact")}</a>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
