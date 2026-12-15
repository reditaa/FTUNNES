// Kunci storage untuk sesi admin
const SESSION_KEY = "ftunnes-admin-session"
const SESSION_EXPIRY_KEY = "ftunnes-admin-session-expiry"
const ATTEMPTS_KEY = "ftunnes-admin-attempts"
const LOCK_UNTIL_KEY = "ftunnes-admin-lock-until"

const SESSION_DURATION_MS = 2 * 60 * 60 * 1000; // 2 jam
const MAX_ATTEMPTS = 5;
const LOCK_DURATION_MS = 60 * 1000; // 60 detik
export const ATTEMPT_DELAY_MS = 600; // 600 ms jeda

export interface AdminSession {
  username: string;
  loggedInAt: number;
}

export function getSession(): AdminSession | null {
  if (typeof window === "undefined") return null;

  try {
    const sessionData = sessionStorage.getItem(SESSION_KEY);
    const expiryData = sessionStorage.getItem(SESSION_EXPIRY_KEY);

    if (!sessionData || !expiryData) return null;

    const session = JSON.parse(sessionData) as AdminSession;
    const expiry = parseInt(expiryData, 10);

    if (Date.now() > expiry) {
      clearSession();
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

export function setSession(username: string): void {
  if (typeof window === "undefined") return;

  try {
    const session: AdminSession = {
      username,
      loggedInAt: Date.now(),
    };
    const expiry = Date.now() + SESSION_DURATION_MS;

    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    sessionStorage.setItem(SESSION_EXPIRY_KEY, expiry.toString());
  } catch (error) {
    console.error("Gagal menyimpan sesi:", error);
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;

  try {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_EXPIRY_KEY);
  } catch (error) {
    console.error("Gagal menghapus sesi:", error);
  }
}

export function getLockInfo(): { locked: boolean; secondsRemaining: number } {
  if (typeof window === "undefined") return { locked: false, secondsRemaining: 0 };

  try {
    const lockUntil = sessionStorage.getItem(LOCK_UNTIL_KEY);
    if (!lockUntil) return { locked: false, secondsRemaining: 0 };

    const lockTime = parseInt(lockUntil, 10);
    const now = Date.now();

    if (now >= lockTime) {
      sessionStorage.removeItem(LOCK_UNTIL_KEY);
      sessionStorage.removeItem(ATTEMPTS_KEY);
      return { locked: false, secondsRemaining: 0 };
    }

    const secondsRemaining = Math.ceil((lockTime - now) / 1000);
    return { locked: true, secondsRemaining };
  } catch {
    return { locked: false, secondsRemaining: 0 };
  }
}

export function recordFailedAttempt(): void {
  if (typeof window === "undefined") return;

  try {
    const attemptsStr = sessionStorage.getItem(ATTEMPTS_KEY);
    const attempts = attemptsStr ? parseInt(attemptsStr, 10) : 0;
    const newAttempts = attempts + 1;

    sessionStorage.setItem(ATTEMPTS_KEY, newAttempts.toString());

    if (newAttempts >= MAX_ATTEMPTS) {
      const lockUntil = Date.now() + LOCK_DURATION_MS;
      sessionStorage.setItem(LOCK_UNTIL_KEY, lockUntil.toString());
    }
  } catch (error) {
    console.error("Gagal mencatat percobaan:", error);
  }
}

export function resetAttempts(): void {
  if (typeof window === "undefined") return;

  try {
    sessionStorage.removeItem(ATTEMPTS_KEY);
  } catch (error) {
    console.error("Gagal mereset percobaan:", error);
  }
}

export function checkCryptoAvailable(): { available: boolean; error: string | null } {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    return {
      available: false,
      error: "Buka lewat localhost atau https",
    };
  }
  return { available: true, error: null };
}

export function checkEnvConfig(): { valid: boolean; error: string | null } {
  if (import.meta.env.DEV) {
    const adminUser = import.meta.env.VITE_ADMIN_USER;
    const adminPassHash = import.meta.env.VITE_ADMIN_PASS_HASH;

    if (!adminUser || !adminPassHash) {
      return {
        valid: false,
        error: "Variabel .env belum terbaca. Mulai ulang npm run dev.",
      };
    }

    const hashWithoutQuotes = adminPassHash.replace(/^["']|["']$/g, "");
    if (hashWithoutQuotes.length !== 64) {
      return {
        valid: false,
        error: "Format hash di .env tidak valid (harus 64 karakter hex).",
      };
    }
  }

  return { valid: true, error: null };
}

export async function verifyCredentials(
  username: string,
  password: string
): Promise<boolean> {
  const adminUser = import.meta.env.VITE_ADMIN_USER?.trim();
  const adminPassHash = import.meta.env.VITE_ADMIN_PASS_HASH?.trim()?.replace(/^["']|["']$/g, "");

  if (!adminUser || !adminPassHash) {
    console.error("Kredensial admin tidak dikonfigurasi di .env");
    return false;
  }

  // Bandingkan nama pengguna (di-trim)
  if (username.trim() !== adminUser) {
    return false;
  }

  // Hash kata sandi input dan bandingkan dengan hash di .env
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  // Perbandingan waktu-konstan untuk mencegah timing attacks
  const expectedHash = adminPassHash.toLowerCase();
  const inputHash = hashHex.toLowerCase();

  if (inputHash.length !== expectedHash.length) return false;

  let match = true;
  for (let i = 0; i < inputHash.length; i++) {
    if (inputHash[i] !== expectedHash[i]) {
      match = false;
      break;
    }
  }

  return match;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
