# TOBI DRIVE — Référence Complète du Projet

> Fichier de référence centralisé pour Claude et l'équipe de développement.
> Toutes les décisions de conception, fonctionnalités, architecture et stack sont documentées ici.
> **Toujours consulter ce fichier avant de commencer une nouvelle session de développement.**

---

## 1. IDENTITÉ DU PROJET

| Champ | Valeur |
|---|---|
| **Nom de la plateforme** | Tobi Drive |
| **Type** | SaaS multi-tenant de gestion de flotte |
| **Marché cible** | Mondial — focus Afrique de l'Ouest (Côte d'Ivoire) |
| **Langue principale** | Français (MVP) — Anglais en V2 |
| **Devise par défaut** | Selon la localisation / choix de l'opérateur |
| **Statut** | MVP en développement actif — Phase 1 quasi complète, début Phase 2 |

### Tagline
> "Gérez votre flotte, publiez vos services, partout dans le monde."

---

## 2. STACK TECHNIQUE

| Couche | Technologie | Justification |
|---|---|---|
| Framework | **Next.js 15** + TypeScript | SSR marketing, App Router, API routes intégrées |
| UI | **shadcn/ui** + Tailwind CSS | Accessible, personnalisable |
| Widget embeddable | **React + Vite** (build standalone) | Bundle léger, iframe/JS snippet |
| Base de données | **PostgreSQL via Supabase** | Multi-tenant, RLS, Realtime, auth intégré |
| ORM | **Prisma** | Type-safe, migrations |
| Auth | **Clerk** | Multi-tenant, 2FA natif, organisations |
| Cartes | **Google Maps API** | Meilleure couverture mondiale + Afrique |
| Géocodage | **Google Places API** | Autocomplete précis partout |
| Itinéraire | **Google Directions API** | Distance + durée + trafic temps réel |
| Paiement abonnements | **Stripe Billing** | Plans, essai gratuit, webhooks |
| Paiement courses | **Stripe + Stripe Connect** | Marketplace |
| Mobile Money | **CinetPay / Fedapay** | Orange Money, MTN, Wave (Afrique) |
| Emails | **Resend** + React Email | Transactionnel, templates React |
| SMS | **Twilio** | International + Afrique |
| WhatsApp | **Twilio WhatsApp API** | Notifications WhatsApp Business |
| Notifications push | **FCM (Firebase)** | App mobile native |
| i18n | **next-intl** | Internationalisation Next.js |
| Hébergement | **Vercel** | Next.js natif, CDN mondial |
| Storage | **Supabase Storage** | Photos colis, logos |
| Monitoring | **Sentry** | Erreurs frontend + backend |
| Analytics produit | **PostHog** | Funnels, session recording, feature flags |
| CI/CD | **GitHub Actions** | Tests + déploiement automatique |
| CDN / Sécurité | **Cloudflare** | DDoS, cache, domaine custom |

### Variables d'environnement clés
```env
APP_NAME="Tobi Drive"
APP_URL="tobidrive.com"
APP_TAGLINE="Gérez votre flotte, publiez vos services, partout dans le monde."

# Facultatif : secret des codes d'accès et sessions chauffeur (à défaut, CLERK_SECRET_KEY).
# Le changer renouvelle tous les codes chauffeur.
DRIVER_AUTH_SECRET=""
# Facultatif : clé Google Maps côté serveur (Directions API, restreinte par IP et non par site),
# pour vérifier la distance d'une course payée en ligne.
GOOGLE_MAPS_SERVER_KEY=""
```

---

## 3. ARCHITECTURE SAAS MULTI-TENANT

### Modèle
- Isolation par `tenant_id` dans toutes les tables
- Row Level Security (RLS) via Supabase
- JWT contient `tenant_id` + `role`
- Chaque opérateur a un `token` unique pour son widget

### Composants
```
Site marketing (Next.js SSG)
    ↓ inscription
API REST (Next.js API Routes)
    ↓
Dashboard Opérateur (Next.js SPA)
    ↓
Widget embeddable (React + Vite standalone)
    ↓
Webhooks Stripe (abonnements + paiements)
    ↓
Service Email/SMS/WhatsApp
    ↓
Admin Panel (Super Admin)
```

### Repo — Monorepo (Turborepo)
```
apps/
  web/          → Next.js 15 (marketing + dashboard + API)
  widget/       → React + Vite (formulaires embeddables)
  mobile/       → React Native + Expo (Phase 2)
packages/
  ui/           → Composants shadcn/ui partagés
  db/           → Prisma schema + migrations
  types/        → Types TypeScript partagés
  config/       → ESLint, Tailwind config
```

---

## 4. MODÈLES DE DONNÉES PRINCIPAUX

```prisma
model Tenant {
  id              String   @id @default(cuid())
  email           String   @unique
  nom             String
  type            AccountType  // PARTICULAR | COMPANY
  mode            OperationMode[]  // VTC | LOCATION | DELIVERY
  stripe_customer_id String?
  plan            PlanType  // STARTER | PRO | ENTERPRISE
  statut          AccountStatus // PENDING | ACTIVE | SUSPENDED
  widget_token    String   @unique @default(cuid())
  created_at      DateTime @default(now())
  
  vehicles        Vehicle[]
  drivers         Driver[]
  bookings        Booking[]
  packages        DeliveryOrder[]
  rentals         RentalOrder[]
  supervisors     Supervisor[]
  settings        Settings?
  subscription    Subscription?
}

model Vehicle {
  id              String   @id @default(cuid())
  tenant_id       String
  nom             String
  type            VehicleType  // BERLINE | VAN | LIMOUSINE | MOTO | TRICYCLE | CAMIONNETTE
  passagers       Int?
  bagages         Int?
  quantite        Int
  tarif_base      Float
  tarif_km        Float?
  tarif_minute    Float?
  tarif_passager  Float?
  tarif_minimum   Float?
  prix_jour       Float?      // pour Location
  prix_semaine    Float?      // pour Location
  caution         Float?      // pour Location
  km_inclus       Int?        // pour Location
  photos          String[]
  actif           Boolean @default(true)
  module          OperationMode  // VTC | LOCATION | DELIVERY
  tenant          Tenant @relation(...)
}

model Driver {
  id              String   @id @default(cuid())
  tenant_id       String
  prenom          String
  nom             String
  telephone       String
  email           String?
  photo           String?
  numero_licence  String?
  type            DriverType  // CHAUFFEUR | LIVREUR
  statut          DriverStatus // DISPONIBLE | EN_COURSE | INDISPONIBLE | SUSPENDU
  note_moyenne    Float?
  tenant          Tenant @relation(...)
  bookings        Booking[]
}

model Booking {
  id              String   @id @default(cuid())
  tenant_id       String
  vehicle_id      String
  driver_id       String?
  // Client
  client_prenom   String
  client_nom      String
  client_email    String
  client_telephone String
  client_entreprise String?
  client_notes    String?
  client_vol_train String?
  // Trajet
  depart_adresse  String
  depart_lat      Float
  depart_lng      Float
  arrivee_adresse String
  arrivee_lat     Float
  arrivee_lng     Float
  distance_km     Float
  duree_minutes   Int
  // Tarif
  tarif_total     Float
  devise          String  @default("XOF")
  paiement_mode   PaymentMode  // ONLINE | DRIVER
  paiement_statut PaymentStatus
  code_promo      String?
  remise          Float?
  // Options
  passagers       Int
  bagages         Int
  siege_auto      Json?   // { type: "bebe"|"rehausseur", quantite: 1 }
  pmr             Json?   // { fauteuil: bool, aide: bool, siege_adapte: bool }
  options         Json?
  // Statut
  statut          BookingStatus // PENDING | CONFIRMED | IN_PROGRESS | COMPLETED | CANCELLED
  type_trajet     TripType  // ONE_WAY | ROUND_TRIP
  date_aller      DateTime
  date_retour     DateTime?
  // Meta
  numero_vol      String?
  created_at      DateTime @default(now())
  tenant          Tenant @relation(...)
}

model DeliveryOrder {
  id              String   @id @default(cuid())
  tenant_id       String
  vehicle_id      String
  driver_id       String?
  // Commanditaire
  cmd_prenom      String
  cmd_nom         String
  cmd_telephone   String
  cmd_email       String
  // Expéditeur
  exp_prenom      String
  exp_nom         String
  exp_telephone   String
  exp_adresse     String
  exp_lat         Float
  exp_lng         Float
  exp_instructions String?
  // Destinataire
  dest_prenom     String
  dest_nom        String
  dest_telephone  String
  dest_adresse    String
  dest_lat        Float
  dest_lng        Float
  dest_instructions String?
  // Colis
  description     String
  poids_kg        Float?
  taille          PackageSize?  // SMALL | MEDIUM | LARGE | OVERSIZED
  fragile         Boolean @default(false)
  valeur_declaree Float?
  photos_colis    String[]   // photos prises à la commande
  // Livraison
  date_collecte   DateTime
  type_livraison  DeliveryType  // STANDARD | EXPRESS
  // Preuves
  photo_collecte  String?    // photo livreur à la collecte
  photo_livraison String?    // photo livreur à la livraison
  signature       String?    // signature destinataire (base64)
  // Tarif
  tarif_total     Float
  devise          String
  paiement_mode   PaymentMode
  // Statut
  statut          DeliveryStatus // PENDING | ASSIGNED | COLLECTING | COLLECTED | IN_TRANSIT | DELIVERED | FAILED | RETURNED
  nb_tentatives   Int @default(0)
  created_at      DateTime @default(now())
  tenant          Tenant @relation(...)
}

model RentalOrder {
  id              String   @id @default(cuid())
  tenant_id       String
  vehicle_id      String
  // Conducteur
  conducteur_prenom String
  conducteur_nom  String
  conducteur_telephone String
  conducteur_email String?
  conducteur_permis String
  // Dates
  pickup_datetime DateTime
  return_datetime DateTime
  pickup_adresse  String
  pickup_lat      Float
  pickup_lng      Float
  return_adresse  String
  return_lat      Float
  return_lng      Float
  meme_lieu_retour Boolean @default(true)
  // Tarif
  duree_jours     Int      // calculé automatiquement
  tarif_total     Float
  caution         Float?
  caution_statut  CautionStatus  // PENDING | BLOCKED | RELEASED
  devise          String
  paiement_mode   PaymentMode
  // Statut
  statut          RentalStatus  // PENDING | CONFIRMED | ACTIVE | COMPLETED | CANCELLED
  created_at      DateTime @default(now())
  tenant          Tenant @relation(...)
}

model Settings {
  id              String   @id @default(cuid())
  tenant_id       String   @unique
  url_site        String?
  titre           String?
  logo_url        String?
  favicon_url     String?
  // Charte graphique
  couleur_principale String?
  couleur_bouton  String?
  couleur_icones  String?
  couleur_texte   String?
  couleur_fond    String?
  police          String?  // Google Fonts family
  police_custom_url String? // URL police propriétaire (add-on)
  // Widget
  afficher_carte  Boolean @default(true)
  google_maps_key String?  // clé API propre à l'opérateur
  widget_largeur  Int @default(500)
  widget_hauteur  Int @default(948)
  // Paramètres
  timezone        String  @default("Africa/Abidjan")
  devise          String  @default("XOF")
  pays_restriction String?
  delai_reservation_minutes Int @default(30)
  distance_min_km Float?
  distance_max_km Float?
  zone_acceptation Json?   // coordonnées polygone
  frais_approche  Json?   // { actif, ville, prix_km, distance_min }
  arrondir_tarifs Boolean @default(false)
  // Messages
  msg_mode_vacances String?
  msg_vehicule_reserve String?
  // Paiements
  paiement_chauffeur Boolean @default(true)
  paiement_en_ligne  Boolean @default(false)
  stripe_account_id  String?
  // Options
  mode_vacances   Boolean @default(false)
  remove_branding Boolean @default(false)  // add-on payant
  // Notifications
  notif_email     Boolean @default(true)
  notif_sms       Boolean @default(true)
  notif_whatsapp  Boolean @default(true)
  tenant          Tenant @relation(...)
}

model Subscription {
  id              String   @id @default(cuid())
  tenant_id       String   @unique
  stripe_sub_id   String?
  plan            PlanType
  statut          SubStatus  // TRIALING | ACTIVE | PAST_DUE | CANCELLED
  trial_ends_at   DateTime?
  current_period_end DateTime?
  tenant          Tenant @relation(...)
}

model ModeChangeRequest {
  id              String   @id @default(cuid())
  tenant_id       String
  mode_actuel     OperationMode[]
  mode_demande    OperationMode[]
  message         String?
  statut          RequestStatus  // PENDING | APPROVED | REJECTED
  admin_message   String?
  created_at      DateTime @default(now())
  resolved_at     DateTime?
}
```

---

## 5. RÔLES ET PERMISSIONS

### Les 4 Rôles

| Rôle | Description | Compte |
|---|---|---|
| **SUPER_ADMIN** | Toi — gère toute la plateforme | Unique |
| **OPERATOR** | L'abonné qui a créé le compte | 1 par tenant |
| **SUPERVISOR** | Gestionnaire opérationnel | Entreprise uniquement |
| **DRIVER** | Chauffeur ou Livreur sur le terrain | Tous les comptes |

### Matrice des Permissions

| Action | SUPER_ADMIN | OPERATOR | SUPERVISOR | DRIVER |
|---|---|---|---|---|
| Gérer tous les abonnés | ✅ | ❌ | ❌ | ❌ |
| Suspendre/réactiver un opérateur | ✅ | ❌ | ❌ | ❌ |
| Suspendre/réactiver superviseur | ✅ | ✅ | ❌ | ❌ |
| Suspendre/réactiver chauffeur | ✅ | ✅ | ❌ | ❌ |
| Créer un superviseur | ✅ | ✅ | ❌ | ❌ |
| Gérer véhicules | ✅ | ✅ | ✅ | ❌ |
| Gérer chauffeurs/livreurs | ✅ | ✅ | ✅ | ❌ |
| Voir toutes les réservations | ✅ | ✅ | ✅ | ❌ |
| Affecter une course | ✅ | ✅ | ✅ | ❌ |
| Voir ses courses assignées | ❌ | ❌ | ❌ | ✅ |
| Changer statut d'une course | ✅ | ✅ | ✅ | ✅ |
| Configurer widget | ✅ | ✅ | ❌ | ❌ |
| Modifier tarifs/forfaits | ✅ | ✅ | ❌ | ❌ |
| Rapports avancés | ✅ | ✅ (Enterprise) | ❌ | ❌ |
| Facturation/abonnement | ✅ | ✅ | ❌ | ❌ |
| Carte mondiale activité | ✅ | ❌ | ❌ | ❌ |
| Approuver changement de mode | ✅ | ❌ | ❌ | ❌ |

### Différences Particulier vs Entreprise

| Fonctionnalité | Particulier | Entreprise |
|---|---|---|
| Véhicules | Max 10 | Illimité |
| Chauffeurs/Livreurs | Max 10 | Illimité |
| Superviseurs | 0 | Illimité |
| Comptes utilisateurs | 1 | Illimité |
| Widgets intégrables | 1 site | Illimité |
| Codes promo actifs | Max 5 | Illimité |
| Sous-traitance | Max 5/mois | Illimité |
| Rapports | Basique (mensuel) | Avancé (toutes périodes) |
| Facturation PDF auto | ❌ | ✅ |
| Facturation B2B groupée | ❌ | ✅ |
| API publique | ❌ | ✅ |
| Support | Standard 48h | Prioritaire 24h |

---

## 6. MODULES DE LA PLATEFORME

### 6.1 Module VTC (Véhicule avec Chauffeur)

**Widget embeddable** : ✅ OUI
**Lien standalone** : ✅ OUI

#### Formulaire de réservation (Widget)
```
ÉTAPE 1 — TRAJET
- Adresse de départ (Google Places autocomplete)
- Adresse d'arrivée (Google Places autocomplete)
- Carte Google Maps interactive
- Date et heure aller
- Type : ○ Aller simple ○ Aller-retour
  - Si aller-retour : Date et heure retour
- Sélection du véhicule
- Nombre de passagers (compteur)
- Nombre de bagages (compteur)
- Siège auto : type (bébé 0-13kg / rehausseur 15-36kg) + quantité
- Accessibilité PMR : fauteuil roulant / siège adapté / aide montée-descente
- Options extras (configurées par l'opérateur)
- Code promo

ÉTAPE 2 — ESTIMATION
- Distance + durée calculées (Google Directions API)
- Tarif calculé : forfait > tarif km > majorations > options
- Bouton "Réserver"

ÉTAPE 3 — INFORMATIONS CLIENT
- Prénom / Nom
- Nom de l'entreprise (optionnel)
- Email
- Téléphone
- Notes / instructions
- Numéro de vol ou de train (optionnel)
- Code promo (si non appliqué)
- Récapitulatif trajet visible
- Bouton "Confirmer la réservation"

ÉTAPE 4 — CONFIRMATION
- Page de succès
- Email + SMS + WhatsApp au client
- Notification In-app + Email + SMS + WhatsApp à l'opérateur
```

#### Calcul tarifaire (ordre de priorité)
1. Forfait correspondant (trajet A→B à prix fixe)
2. Tarif kilométrique (base + €/km + majorations actives)
3. Options extras
4. Frais d'approche (si configuré)
5. Code promo (réduction finale)

#### Fonctionnalités Dashboard VTC
- Gestion véhicules (CRUD) : nom, type, passagers, bagages, quantité, tarifs
- Gestion chauffeurs (CRUD) : profil, photo, téléphone, licence, statut, type véhicule
- Forfaits : prix fixe par trajet et véhicule, zones sur carte, sens
- Majorations : plages horaires, jours, multiplicateur ou montant fixe
- Options extras : CRUD, ordre d'affichage
- Codes promo : CRUD, type (% ou fixe), max utilisations
- Paramètres : URL, titre, timezone, restriction pays, délai, distances, zones, frais approche
- Sous-traitance : partage d'une réservation en 1 clic
- Mode vacances
- Planning / calendrier visuel
- Export CSV réservations

---

### 6.2 Module Location (Location de Véhicules)

**Widget embeddable** : ✅ OUI
**Lien standalone** : ✅ OUI

#### Formulaire de location (Widget)
```
ÉTAPE 1 — VÉHICULE ET DATES
- Sélection du véhicule (avec photos, capacité, prix/jour)
- Date + Heure de prise en charge (2 champs séparés → 1 TIMESTAMP en DB)
- Lieu de prise en charge (Google Places)
- Date + Heure de restitution (2 champs séparés → 1 TIMESTAMP en DB)
- ☐ Restitution au même lieu
- Lieu de restitution si différent (Google Places)
- Durée calculée automatiquement

ÉTAPE 2 — CONDUCTEUR
- Prénom / Nom
- Téléphone
- Email
- Numéro de permis de conduire

ÉTAPE 3 — CONFIRMATION
- Récapitulatif (véhicule, dates, durée, tarif, caution)
- Paiement en ligne (Stripe) — caution bloquée, libérée au retour
- Confirmation + contrat PDF auto-généré
```

#### Fonctionnalités Dashboard Location
- Calendrier de disponibilité par véhicule
- Tarifs : prix/jour, prix/semaine, prix/mois, km inclus, supplément km
- Gestion des cautions (Stripe — bloquer/libérer)
- Génération contrat de location PDF
- État des lieux départ et retour (photos)
- Blocage manuel créneaux (maintenance, congés)

---

### 6.3 Module Livraison

**Widget embeddable** : ✅ OUI
**Lien standalone** : ✅ OUI

#### Formulaire de commande de livraison (Widget)
```
ÉTAPE 1 — TYPE DE VÉHICULE
- 🏍️ Moto 2 roues
- 🛺 Moto 3 roues / Tricycle
- 🚐 Camionnette
- 🚗 Voiture

ÉTAPE 2 — EXPÉDITEUR
- Prénom / Nom
- Téléphone
- Adresse de collecte (Google Places)
- Instructions de collecte

ÉTAPE 3 — DESTINATAIRE
- Prénom / Nom
- Téléphone
- Adresse de livraison (Google Places)
- Instructions de livraison

ÉTAPE 4 — COLIS
📷 PHOTOS DU COLIS (jusqu'à 3 photos — caméra ou galerie)
- Description du colis
- Poids en kg (optionnel)
- Taille : ○ Petit ○ Moyen ○ Grand ○ Hors gabarit (optionnel)
- ☐ Fragile
- Date et heure de collecte
- Type : ○ Standard ○ Express

ÉTAPE 5 — COMMANDITAIRE
- ☐ Je suis l'expéditeur (auto-remplit depuis ÉTAPE 2)
- Prénom / Nom (si différent de l'expéditeur)
- Téléphone
- Email (pour confirmation)
- Bouton "Estimer le tarif"
```

> **Cas tiers** : Le commanditaire peut commander une livraison depuis une adresse où il n'est pas
> physiquement présent. L'expéditeur (au point A) et le destinataire (au point B) peuvent être
> des personnes complètement différentes du commanditaire.

#### Statuts d'une livraison
```
PENDING → ASSIGNED → COLLECTING → COLLECTED → IN_TRANSIT → DELIVERED
                                                          ↘ FAILED → (retry) → RETURNED
```

#### Preuves de livraison
- Photo du colis à la commande (expéditeur)
- Photo du colis à la collecte (livreur)
- Photo du colis livré (livreur)
- Signature électronique du destinataire (canvas mobile)
- Tout horodaté et géolocalisé

#### Fonctionnalités Dashboard Livraison
- Gestion des livreurs (CRUD) : profil, type de moto, zone, statut
- Affectation livreur à une commande
- Suivi GPS temps réel (Supabase Realtime)
- Optimisation de tournée multi-stops
- Historique des livraisons par livreur
- Statistiques : livraisons réussies/échouées, délais moyens

---

## 7. LANDING PAGES PUBLIQUES

### 7.1 Landing Page de Tobi Drive (Site Marketing)

| Section | Contenu |
|---|---|
| Hero | Accroche + CTA "Essai gratuit 14 jours" |
| Démo live | Widget VTC fonctionnel testable en direct |
| Fonctionnalités | Présentation des 3 modules |
| Comment ça marche | 3 étapes : Inscription → Config → Publication |
| Tarification | Plans Particulier et Entreprise |
| Témoignages | Avis opérateurs |
| FAQ | Questions fréquentes |
| Blog / SEO | Articles pour trafic organique |
| Footer | CGV, Politique confidentialité, Mentions légales |

### 7.2 Landing Page Automatique par Opérateur

Chaque opérateur reçoit automatiquement une page publique :
- URL : `tobidrive.com/pro/[slug-operateur]`
- Sous-domaine (add-on) : `[slug].tobidrive.com`
- Domaine custom (add-on premium) : `son-domaine.com`

**Contenu auto-généré depuis le dashboard :**
- Logo, nom, slogan, photo de couverture
- Liste des véhicules avec photos, capacités, tarifs
- Formulaire de réservation/commande intégré (selon module)
- Boutons contact (téléphone, WhatsApp, email)
- Carte de la zone de service
- Avis et notes clients
- Liens réseaux sociaux
- Disponibilités en temps réel

**Personnalisation :**
- Logo, couleurs, police (tous les plans)
- Photos des véhicules
- Slogan et description
- Véhicules à afficher ou masquer

**Add-ons payants :**
- Retirer logo "Powered by Tobi Drive"
- Sous-domaine personnalisé
- Domaine custom
- Police propriétaire uploadée
- Templates premium

---

## 8. CHARTE GRAPHIQUE PAR OPÉRATEUR

Éléments personnalisables (inclus dans tous les plans) :

| Élément | Description |
|---|---|
| Logo | Upload du logo |
| Couleur principale | Code HEX libre |
| Couleur boutons | Code HEX libre |
| Couleur icônes | Code HEX libre |
| Couleur texte | Code HEX libre |
| Couleur fond widget | Code HEX libre |
| Police | Sélection Google Fonts (Roboto, Poppins, Montserrat, Playfair Display, Inter...) |
| Titre du formulaire | Texte libre |

La charte graphique s'applique sur :
- Le widget de réservation (public)
- La landing page de l'opérateur (public)
- L'espace chauffeur/livreur (interne)

---

## 9. SÉCURITÉ

### 9.1 Authentification à Double Facteur (2FA)
- Géré par **Clerk** (natif)
- **Obligatoire** à l'inscription — impossible de finaliser sans
- Méthodes : SMS OTP / Email OTP / Authenticator (Google Authenticator, Authy)

### 9.2 Vérification de compte

Aucun KYC documentaire (pas de CNI, pas de Smile ID/Stripe Identity, pas d'examen manuel).
La seule vérification est celle fournie nativement par **Clerk** : email vérifié + 2FA.
L'activation du compte (`PENDING → ACTIVE`) se déclenche automatiquement dès que
l'utilisateur confirme son adresse email via Clerk (`POST /api/me/activate`, idempotent).

### 9.3 États du compte
```
PENDING → ACTIVE → SUSPENDED
```
- En attente : email non encore vérifié — dashboard limité (onglet Paramètres uniquement)
- Actif : email vérifié via Clerk — accès complet
- Suspendu : accès bloqué (action manuelle du Super Admin)

---

## 10. SYSTÈME DE NOTIFICATIONS

Tous les canaux actifs simultanément :

| Canal | Outil |
|---|---|
| 🔔 In-app (temps réel) | Supabase Realtime → cloche dans le dashboard |
| 📧 Email | Resend + React Email |
| 📱 SMS | Twilio (international) |
| 💬 WhatsApp | Twilio WhatsApp API |

L'opérateur peut activer/désactiver chaque canal dans ses paramètres.

### Tableau des notifications par événement

| Événement | In-app | Email | SMS | WhatsApp |
|---|---|---|---|---|
| Nouvelle réservation/commande | ✅ | ✅ | ✅ | ✅ |
| Réservation confirmée | ✅ | ✅ | ✅ | ✅ |
| Réservation annulée | ✅ | ✅ | ✅ | ✅ |
| Course assignée (chauffeur) | ✅ | ❌ | ✅ | ✅ |
| Colis collecté | ✅ | ✅ | ✅ | ✅ |
| Colis livré + photo | ✅ | ✅ | ✅ | ✅ + Photo |
| Paiement reçu | ✅ | ✅ | ❌ | ❌ |
| Abonnement expirant (J-7) | ✅ | ✅ | ✅ | ✅ |
| Compte suspendu | ✅ | ✅ | ✅ | ✅ |

---

## 11. SUPER ADMIN DASHBOARD

### KPIs Business SaaS
- MRR / ARR
- Nb abonnés actifs (Particulier / Entreprise séparés)
- Nouveaux abonnés (jour / semaine / mois)
- Churn (annulations)
- Taux conversion essai → payant
- Revenu par plan

### Statistiques Produit
- Total réservations / commandes / locations
- Total véhicules enregistrés
- Total chauffeurs/livreurs
- Volume transactions
- Pays actifs (carte mondiale)

### Carte Mondiale d'Activité
- Vue Opérateurs : pins par abonné, colorés par plan
- Vue Heatmap : zones de forte densité de courses
- Vue Temps Réel : courses en cours animées
- Vue par Pays : coloration selon nb abonnés/courses
- Clic sur pin : détails opérateur, accès direct à son compte

### Gestion des Abonnés
- Liste complète avec filtres (plan, statut, date, pays)
- Voir/accéder à n'importe quel compte
- Suspendre / Réactiver (opérateur, superviseur, chauffeur)
- Modifier abonnement manuellement
- Notifier tous les abonnés

### Changements de Mode
- File d'attente des demandes de changement VTC/Location/Livraison
- Approuver ou rejeter avec message

### Rapports Super Admin
- Rapport mensuel automatique par email
- Export des données globales

---

## 12. RAPPORTS OPÉRATEUR ENTREPRISE

### Périodes disponibles
- Hebdomadaire, Mensuel, Trimestriel (T1-T4), Annuel
- Personnalisé (date début → date fin)

### Contenu du rapport
- Résumé : nb réservations, revenus, taux annulation
- Par véhicule : courses, revenus, km parcourus
- Par chauffeur : courses, revenus, note moyenne, ponctualité
- Par période : graphique jour/semaine
- Clients : uniques, récurrents, nouveaux
- Paiements : en ligne vs chauffeur, promos
- Zones : trajets fréquents, zones actives

### Formats export
- PDF (présentation / archives)
- Excel/CSV (analyse)
- Email automatique hebdomadaire/mensuel (optionnel)

---

## 13. ESPACE CHAUFFEUR / LIVREUR

Interface dédiée accessible sur mobile et web.

### Ce que le chauffeur/livreur voit
- Mes courses du jour (liste avec heure, client, trajet)
- Planning de la semaine
- Détail d'une course : client, téléphone, adresses, véhicule, notes, PMR/siège auto
- Boutons statut : "En route" → "Client pris en charge" → "Terminé"
- Lien de tracking à partager au client (GPS temps réel)
- Caméra : photos collecte + livraison
- Signature électronique destinataire
- Historique personnel
- Son profil

### Ce que le chauffeur/livreur NE voit PAS
- Tarifs et configurations
- Autres chauffeurs
- Données financières
- Paramètres du widget
- Réservations non assignées à lui

---

## 14. STRATÉGIE MOBILE

### Phase 1 — PWA (après livraison web)
- Next.js transformé en PWA
- Installation depuis le navigateur (sans App Store)
- Délai : +2 semaines après web
- Notifications push Android

### Phase 2 — Applications Natives (React Native + Expo)
| App | Utilisateurs | Fonctionnalités clés |
|---|---|---|
| App Opérateur | Particulier, Entreprise | Dashboard, réservations, rapports, notifs |
| App Chauffeur/Livreur | Chauffeurs, Livreurs | GPS background, courses, photos, signature |
| App Super Admin | Toi | Vue globale, gestion, carte mondiale |

---

## 15. ADD-ONS PAYANTS (REVENUS SUPPLÉMENTAIRES)

| Add-on | Description |
|---|---|
| Retirer logo "Powered by Tobi Drive" | White-label complet |
| Sous-domaine personnalisé | [slug].tobidrive.com |
| Domaine custom | son-propre-domaine.com |
| Police propriétaire uploadée | Font personnalisée de marque |
| Templates landing page premium | Designs avancés |

---

## 16. PLAN DE DÉVELOPPEMENT

> Cases mises à jour le 6 juillet 2026 d'après l'état réel du code (43 commits, 27 juin → 4 juillet).
> Le détail précis (couverture complète vs partielle) reste à vérifier en testant l'app une fois
> l'environnement local configuré — ces cases reflètent la présence de code/routes, pas des tests de bout en bout.

### Phase 1 — MVP VTC (Priorité — Mois 1-2)
- [x] Setup monorepo (Turborepo, Next.js 15, Supabase, Prisma, Clerk)
- [x] Schema Prisma complet (`packages/db/prisma/schema.prisma`, 666 lignes)
- [x] Authentification + 2FA (Clerk)
- [x] Onboarding inscription (Particulier / Entreprise)
- [x] Vérification de compte — Clerk uniquement (email vérifié + 2FA), aucun KYC documentaire
- [x] Dashboard opérateur — Gestion véhicules
- [x] Dashboard opérateur — Gestion chauffeurs
- [x] Dashboard opérateur — Paramètres module
- [x] Widget VTC v1 (formulaire complet + refonte UI le 04/07)
- [x] Système de réservation (sauvegarde + statuts)
- [x] Notifications (`lib/sms.ts`, `lib/email.ts`, `lib/notifications.tsx` — Twilio/Resend présents)
- [x] Espace chauffeur (courses assignées + statuts + GPS position)
- [x] Intégration Stripe abonnements (checkout, portal, webhooks)
- [x] Landing page Tobi Drive (marketing) — refonte 04/07
- [x] Landing page auto opérateur (`/pro/[slug]`)

### Phase 2 — Richesse fonctionnelle (Mois 3-4)
- [x] Forfaits (API + dashboard `forfaits`)
- [x] Majorations + mode vacances
- [x] Options extras + codes promo
- [~] Frais d'approche + distance min/max + région acceptation — présent dans Settings, à confirmer côté UI/logique tarifaire
- [ ] Export CSV réservations
- [x] Module Location (véhicules, réservations, calendrier — `dashboard/location/*`)
- [x] Module Livraison (commandes, livreurs, suivi — `dashboard/livraison/*`)
- [x] Facturation PDF automatique (Entreprise) — mentionné commit "phase 2"
- [ ] CRM clients basique (page `dashboard/clients` existe, contenu à vérifier)
- [x] Planning / calendrier visuel
- [x] Sous-traitance (`bookings/[id]/subcontract`)

### Phase 3 — Différenciation (Mois 5-6)
- [~] Rapports avancés (Entreprise) — page `dashboard/rapport` existe, fix récent sur cohérence revenus
- [x] Super Admin dashboard (tenants, modes, stats, carte — `api/admin/*`)
- [x] Tracking GPS temps réel (chauffeur → client, `api/chauffeur/position`, `api/track/[token]`)
- [ ] Mobile Money (CinetPay/Fedapay) — pas de trace dans le code ; AfribaPay et PayTech avaient été ajoutés comme passerelles génériques puis retirés (jamais branchées sur un vrai encaissement) ; seul Stripe est aujourd'hui pleinement fonctionnel (checkout par tenant, câblé sur les réservations VTC)
- [ ] Multi-langues (EN + ES)
- [x] Système de notation / avis (`bookings/[id]/review`)
- [x] Changement de mode (avec validation Super Admin — `api/admin/modes`, `api/me/modes`)
- [ ] PWA mobile

### Phase 4 — Croissance (Mois 7+)
- [ ] App native Opérateur (React Native/Expo)
- [ ] App native Chauffeur/Livreur
- [ ] Intégration numéro de vol (AviationStack API)
- [ ] API publique (Entreprise)
- [ ] Multi-stops (livraison)
- [ ] Réservations récurrentes
- [ ] Programme de parrainage

---

## 17. NUMÉROS DE RÉFÉRENCE

Format des numéros de référence générés par la plateforme :

| Module | Format | Exemple |
|---|---|---|
| **VTC** | `TBD-VTC-XXXXXXX` | `TBD-VTC-A3F8K2M` |
| **Livraison** | `TBD-LIV-XXXXXXX` | `TBD-LIV-B7C1D9E` |
| **Location** | `TBD-LOC-XXXXXXX` | `TBD-LOC-Z4P2Q6R` |

> `TBD` = Tobi Drive · `XXXXXXX` = 7 caractères alphanumériques aléatoires (majuscules)

---

## 18. DÉCISIONS EN ATTENTE

| Décision | Statut |
|---|---|
| Tarification des plans (prix FCFA/EUR) | ⏳ À définir plus tard |
| Prix des add-ons | ⏳ À définir plus tard |
| Domaine final (tobidrive.com ?) | ⏳ À vérifier disponibilité |
| Langues V2 (EN seul ou EN + ES) | ⏳ À confirmer |

---

## 19. COMMANDES UTILES

> ⚠️ **Piège connu** : `apps/web/vercel.json` surcharge la commande de build Vercel avec
> `"prisma generate && next build"` — **ça ne reconstruit PAS le widget**. Le contenu de
> `apps/web/public/widget/` (servi tel quel par Next) est un build statique commité manuellement.
> **Après toute modification de `apps/widget/src`, il faut reconstruire et commiter avant de déployer :**
> ```bash
> npm run build --workspace=@tobidrive/widget
> git add apps/web/public/widget
> ```
> Oublier cette étape = les opérateurs voient une version obsolète (voire cassée) du widget en production.

```bash
# Démarrer le projet en local
npm run dev

# Reconstruire le widget après une modif (voir piège ci-dessus)
npm run build --workspace=@tobidrive/widget

# Générer les types Prisma
npx prisma generate

# Appliquer les migrations
npx prisma migrate dev

# Ouvrir Prisma Studio
npx prisma studio

# Déployer sur Vercel
vercel deploy

# Tester les webhooks Stripe en local
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

---

*Dernière mise à jour : 6 Juillet 2026*
*Statut : MVP en développement actif — voir section 16 pour l'avancement réel par phase*
