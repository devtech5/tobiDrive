import { createHmac, timingSafeEqual } from "crypto";
import type { Driver } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "./prisma";

// Authentification de l'espace chauffeur : numéro de téléphone + code d'accès personnel.
// Le code est dérivé d'un secret serveur (rien à stocker en base) : l'opérateur le lit dans
// son tableau de bord et le transmet au chauffeur. Changer le numéro du chauffeur, ou le
// secret, invalide l'ancien code et les sessions ouvertes.

export const DRIVER_COOKIE = "driver_session";
export const DRIVER_SESSION_SECONDS = 30 * 24 * 3600;

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // base32 Crockford : ni I, ni L, ni O, ni U
const CODE_LENGTH = 8;

type DriverIdentity = Pick<Driver, "id" | "telephone">;

function hmac(purpose: string, ...parts: string[]): Buffer {
  const secret = process.env.DRIVER_AUTH_SECRET || process.env.CLERK_SECRET_KEY;
  if (!secret) throw new Error("DRIVER_AUTH_SECRET (ou CLERK_SECRET_KEY) manquant");
  return createHmac("sha256", secret).update(JSON.stringify(["tobidrive-driver", purpose, ...parts])).digest();
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

function rawAccessCode(driver: DriverIdentity): string {
  const bytes = hmac("code", driver.id, driver.telephone);
  return Array.from(bytes.subarray(0, CODE_LENGTH), b => ALPHABET[b & 31]).join("");
}

// Code affiché à l'opérateur, ex. « 7K2M-Q9XD »
export function driverAccessCode(driver: DriverIdentity): string {
  const code = rawAccessCode(driver);
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

export function isValidAccessCode(driver: DriverIdentity, input: string): boolean {
  const normalized = input
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .replace(/[IL]/g, "1")
    .replace(/O/g, "0");
  return safeEqual(normalized, rawAccessCode(driver));
}

function sign(driver: DriverIdentity, expires: string): string {
  return hmac("session", driver.id, driver.telephone, expires).toString("base64url");
}

export function createDriverSession(driver: DriverIdentity, now = Date.now()): string {
  const expires = String(now + DRIVER_SESSION_SECONDS * 1000);
  return `${driver.id}.${expires}.${sign(driver, expires)}`;
}

export function isValidDriverSession(driver: DriverIdentity, token: string, now = Date.now()): boolean {
  const [id, expires, signature, ...rest] = token.split(".");
  if (rest.length > 0 || !expires || !signature || id !== driver.id) return false;
  return safeEqual(signature, sign(driver, expires)) && Number(expires) > now;
}

// Chauffeur connecté d'après le cookie signé, relu en base à chaque requête :
// une suspension ou une suppression prend effet immédiatement.
export async function requireDriver(req: NextRequest) {
  const token = req.cookies.get(DRIVER_COOKIE)?.value;
  const id = token?.split(".")[0];
  const driver = token && id
    ? await prisma.driver.findFirst({ where: { id, statut: { not: "SUSPENDU" } } })
    : null;
  if (!token || !driver || !isValidDriverSession(driver, token)) {
    return { driver: null, error: NextResponse.json({ error: "Non autorisé" }, { status: 401 }) };
  }
  return { driver, error: null };
}
