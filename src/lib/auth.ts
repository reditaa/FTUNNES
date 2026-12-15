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

export async function verifyCredentials(
  username: string,
  password: string
): Promise<boolean> {
  try {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ username, password }),
    });

    if (response.ok) {
      return true;
    }

    return false;
  } catch (error) {
    console.error("Error login API:", error);
    return false;
  }
}

export async function checkSession(): Promise<boolean> {
  try {
    const response = await fetch("/api/admin/saya", {
      credentials: "include",
    });

    return response.ok;
  } catch (error) {
    console.error("Error cek sesi API:", error);
    return false;
  }
}

export async function logout(): Promise<void> {
  try {
    await fetch("/api/admin/logout", {
      method: "POST",
      credentials: "include",
    });
  } catch (error) {
    console.error("Error logout API:", error);
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function recordVisit(sceneId: string, mode: "jalan" | "tour"): Promise<void> {
  try {
    await fetch("/api/kunjungan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ scene_id: sceneId, mode }),
    });
  } catch {
    // Gagal diam-diam, tidak mengganggu user experience
  }
}
