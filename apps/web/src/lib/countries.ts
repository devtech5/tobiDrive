export interface Country {
  code: string;
  name: string;
  flag: string;
  dialCode: string;
  phoneFormat: string;  // placeholder without dial code
  currency: string;
  currencyLabel: string;
  timezone: string;
}

export const COUNTRIES: Country[] = [
  // ── Afrique de l'Ouest (CEDEAO) ──────────────────────────────────────────
  { code: "CI", name: "Côte d'Ivoire",   flag: "🇨🇮", dialCode: "+225", phoneFormat: "07 00 00 00 00",  currency: "XOF", currencyLabel: "XOF — Franc CFA",       timezone: "Africa/Abidjan" },
  { code: "SN", name: "Sénégal",         flag: "🇸🇳", dialCode: "+221", phoneFormat: "77 000 00 00",    currency: "XOF", currencyLabel: "XOF — Franc CFA",       timezone: "Africa/Dakar" },
  { code: "ML", name: "Mali",            flag: "🇲🇱", dialCode: "+223", phoneFormat: "70 00 00 00",     currency: "XOF", currencyLabel: "XOF — Franc CFA",       timezone: "Africa/Bamako" },
  { code: "BF", name: "Burkina Faso",    flag: "🇧🇫", dialCode: "+226", phoneFormat: "70 00 00 00",     currency: "XOF", currencyLabel: "XOF — Franc CFA",       timezone: "Africa/Ouagadougou" },
  { code: "NE", name: "Niger",           flag: "🇳🇪", dialCode: "+227", phoneFormat: "90 00 00 00",     currency: "XOF", currencyLabel: "XOF — Franc CFA",       timezone: "Africa/Niamey" },
  { code: "TG", name: "Togo",            flag: "🇹🇬", dialCode: "+228", phoneFormat: "90 00 00 00",     currency: "XOF", currencyLabel: "XOF — Franc CFA",       timezone: "Africa/Lome" },
  { code: "BJ", name: "Bénin",           flag: "🇧🇯", dialCode: "+229", phoneFormat: "96 00 00 00",     currency: "XOF", currencyLabel: "XOF — Franc CFA",       timezone: "Africa/Porto-Novo" },
  { code: "GN", name: "Guinée",          flag: "🇬🇳", dialCode: "+224", phoneFormat: "620 00 00 00",    currency: "GNF", currencyLabel: "GNF — Franc Guinéen",   timezone: "Africa/Conakry" },
  { code: "GW", name: "Guinée-Bissau",   flag: "🇬🇼", dialCode: "+245", phoneFormat: "955 000 000",     currency: "XOF", currencyLabel: "XOF — Franc CFA",       timezone: "Africa/Bissau" },
  { code: "MR", name: "Mauritanie",      flag: "🇲🇷", dialCode: "+222", phoneFormat: "20 00 00 00",     currency: "MRU", currencyLabel: "MRU — Ouguiya",          timezone: "Africa/Nouakchott" },
  { code: "GH", name: "Ghana",           flag: "🇬🇭", dialCode: "+233", phoneFormat: "024 000 0000",    currency: "GHS", currencyLabel: "GHS — Cedi ghanéen",    timezone: "Africa/Accra" },
  { code: "NG", name: "Nigeria",         flag: "🇳🇬", dialCode: "+234", phoneFormat: "0801 000 0000",   currency: "NGN", currencyLabel: "NGN — Naira nigérian",  timezone: "Africa/Lagos" },
  { code: "LR", name: "Libéria",         flag: "🇱🇷", dialCode: "+231", phoneFormat: "077 000 0000",    currency: "LRD", currencyLabel: "LRD — Dollar libérien", timezone: "Africa/Monrovia" },
  { code: "SL", name: "Sierra Leone",    flag: "🇸🇱", dialCode: "+232", phoneFormat: "076 000 000",     currency: "SLL", currencyLabel: "SLL — Leone",            timezone: "Africa/Freetown" },
  { code: "GM", name: "Gambie",          flag: "🇬🇲", dialCode: "+220", phoneFormat: "760 0000",        currency: "GMD", currencyLabel: "GMD — Dalasi",           timezone: "Africa/Banjul" },
  { code: "CV", name: "Cap-Vert",        flag: "🇨🇻", dialCode: "+238", phoneFormat: "991 00 00",       currency: "CVE", currencyLabel: "CVE — Escudo cap-verdien", timezone: "Atlantic/Cape_Verde" },

  // ── Afrique Centrale ─────────────────────────────────────────────────────
  { code: "CM", name: "Cameroun",        flag: "🇨🇲", dialCode: "+237", phoneFormat: "6 00 00 00 00",   currency: "XAF", currencyLabel: "XAF — Franc CFA",       timezone: "Africa/Douala" },
  { code: "GA", name: "Gabon",           flag: "🇬🇦", dialCode: "+241", phoneFormat: "06 00 00 00",     currency: "XAF", currencyLabel: "XAF — Franc CFA",       timezone: "Africa/Libreville" },
  { code: "CG", name: "Congo-Brazzaville", flag: "🇨🇬", dialCode: "+242", phoneFormat: "06 000 0000",   currency: "XAF", currencyLabel: "XAF — Franc CFA",       timezone: "Africa/Brazzaville" },
  { code: "CD", name: "RD Congo",        flag: "🇨🇩", dialCode: "+243", phoneFormat: "0970 000 000",    currency: "CDF", currencyLabel: "CDF — Franc congolais", timezone: "Africa/Kinshasa" },
  { code: "CF", name: "Centrafrique",    flag: "🇨🇫", dialCode: "+236", phoneFormat: "70 00 00 00",     currency: "XAF", currencyLabel: "XAF — Franc CFA",       timezone: "Africa/Bangui" },
  { code: "TD", name: "Tchad",           flag: "🇹🇩", dialCode: "+235", phoneFormat: "66 00 00 00",     currency: "XAF", currencyLabel: "XAF — Franc CFA",       timezone: "Africa/Ndjamena" },
  { code: "GQ", name: "Guinée Équatoriale", flag: "🇬🇶", dialCode: "+240", phoneFormat: "222 000 000", currency: "XAF", currencyLabel: "XAF — Franc CFA",       timezone: "Africa/Malabo" },

  // ── Afrique de l'Est ─────────────────────────────────────────────────────
  { code: "KE", name: "Kenya",           flag: "🇰🇪", dialCode: "+254", phoneFormat: "0712 000 000",    currency: "KES", currencyLabel: "KES — Shilling kényan", timezone: "Africa/Nairobi" },
  { code: "TZ", name: "Tanzanie",        flag: "🇹🇿", dialCode: "+255", phoneFormat: "0712 000 000",    currency: "TZS", currencyLabel: "TZS — Shilling tanzanien", timezone: "Africa/Dar_es_Salaam" },
  { code: "ET", name: "Éthiopie",        flag: "🇪🇹", dialCode: "+251", phoneFormat: "091 100 0000",    currency: "ETB", currencyLabel: "ETB — Birr éthiopien",  timezone: "Africa/Addis_Ababa" },
  { code: "RW", name: "Rwanda",          flag: "🇷🇼", dialCode: "+250", phoneFormat: "078 000 0000",    currency: "RWF", currencyLabel: "RWF — Franc rwandais",  timezone: "Africa/Kigali" },
  { code: "UG", name: "Ouganda",         flag: "🇺🇬", dialCode: "+256", phoneFormat: "070 000 0000",    currency: "UGX", currencyLabel: "UGX — Shilling ougandais", timezone: "Africa/Kampala" },

  // ── Afrique du Sud & Océan Indien ────────────────────────────────────────
  { code: "ZA", name: "Afrique du Sud",  flag: "🇿🇦", dialCode: "+27",  phoneFormat: "071 000 0000",    currency: "ZAR", currencyLabel: "ZAR — Rand sud-africain", timezone: "Africa/Johannesburg" },
  { code: "MG", name: "Madagascar",      flag: "🇲🇬", dialCode: "+261", phoneFormat: "032 00 000 00",   currency: "MGA", currencyLabel: "MGA — Ariary malgache", timezone: "Indian/Antananarivo" },
  { code: "MU", name: "Maurice",         flag: "🇲🇺", dialCode: "+230", phoneFormat: "5000 0000",       currency: "MUR", currencyLabel: "MUR — Roupie mauricienne", timezone: "Indian/Mauritius" },

  // ── Afrique du Nord ──────────────────────────────────────────────────────
  { code: "MA", name: "Maroc",           flag: "🇲🇦", dialCode: "+212", phoneFormat: "06 00 00 00 00",  currency: "MAD", currencyLabel: "MAD — Dirham marocain", timezone: "Africa/Casablanca" },
  { code: "DZ", name: "Algérie",         flag: "🇩🇿", dialCode: "+213", phoneFormat: "06 00 00 00 00",  currency: "DZD", currencyLabel: "DZD — Dinar algérien",  timezone: "Africa/Algiers" },
  { code: "TN", name: "Tunisie",         flag: "🇹🇳", dialCode: "+216", phoneFormat: "20 000 000",      currency: "TND", currencyLabel: "TND — Dinar tunisien",  timezone: "Africa/Tunis" },
  { code: "EG", name: "Égypte",          flag: "🇪🇬", dialCode: "+20",  phoneFormat: "010 0000 0000",   currency: "EGP", currencyLabel: "EGP — Livre égyptienne", timezone: "Africa/Cairo" },

  // ── Europe ───────────────────────────────────────────────────────────────
  { code: "FR", name: "France",          flag: "🇫🇷", dialCode: "+33",  phoneFormat: "06 00 00 00 00",  currency: "EUR", currencyLabel: "EUR — Euro",             timezone: "Europe/Paris" },
  { code: "BE", name: "Belgique",        flag: "🇧🇪", dialCode: "+32",  phoneFormat: "0470 00 00 00",   currency: "EUR", currencyLabel: "EUR — Euro",             timezone: "Europe/Brussels" },
  { code: "CH", name: "Suisse",          flag: "🇨🇭", dialCode: "+41",  phoneFormat: "076 000 00 00",   currency: "CHF", currencyLabel: "CHF — Franc suisse",     timezone: "Europe/Zurich" },
  { code: "LU", name: "Luxembourg",      flag: "🇱🇺", dialCode: "+352", phoneFormat: "621 000 000",     currency: "EUR", currencyLabel: "EUR — Euro",             timezone: "Europe/Luxembourg" },
  { code: "DE", name: "Allemagne",       flag: "🇩🇪", dialCode: "+49",  phoneFormat: "0151 000 00000",  currency: "EUR", currencyLabel: "EUR — Euro",             timezone: "Europe/Berlin" },
  { code: "ES", name: "Espagne",         flag: "🇪🇸", dialCode: "+34",  phoneFormat: "612 00 00 00",    currency: "EUR", currencyLabel: "EUR — Euro",             timezone: "Europe/Madrid" },
  { code: "IT", name: "Italie",          flag: "🇮🇹", dialCode: "+39",  phoneFormat: "333 000 0000",    currency: "EUR", currencyLabel: "EUR — Euro",             timezone: "Europe/Rome" },
  { code: "PT", name: "Portugal",        flag: "🇵🇹", dialCode: "+351", phoneFormat: "912 000 000",     currency: "EUR", currencyLabel: "EUR — Euro",             timezone: "Europe/Lisbon" },
  { code: "NL", name: "Pays-Bas",        flag: "🇳🇱", dialCode: "+31",  phoneFormat: "06 00000000",     currency: "EUR", currencyLabel: "EUR — Euro",             timezone: "Europe/Amsterdam" },
  { code: "GB", name: "Royaume-Uni",     flag: "🇬🇧", dialCode: "+44",  phoneFormat: "07700 000000",    currency: "GBP", currencyLabel: "GBP — Livre sterling",   timezone: "Europe/London" },

  // ── Amériques ────────────────────────────────────────────────────────────
  { code: "US", name: "États-Unis",      flag: "🇺🇸", dialCode: "+1",   phoneFormat: "(555) 000-0000",  currency: "USD", currencyLabel: "USD — Dollar américain", timezone: "America/New_York" },
  { code: "CA", name: "Canada",          flag: "🇨🇦", dialCode: "+1",   phoneFormat: "(555) 000-0000",  currency: "CAD", currencyLabel: "CAD — Dollar canadien",  timezone: "America/Toronto" },

  // ── Moyen-Orient ─────────────────────────────────────────────────────────
  { code: "AE", name: "Émirats Arabes Unis", flag: "🇦🇪", dialCode: "+971", phoneFormat: "050 000 0000", currency: "AED", currencyLabel: "AED — Dirham des EAU", timezone: "Asia/Dubai" },
];

export const COUNTRY_MAP: Record<string, Country> = Object.fromEntries(
  COUNTRIES.map(c => [c.code, c])
);

export function getCountry(code: string): Country {
  return COUNTRY_MAP[code] ?? COUNTRY_MAP["CI"];
}
