import { useState, useEffect } from "react";
import { AdminLoginForm } from "@/components/ui/sign-in-flo";
import {
  getSession,
  setSession,
  verifyCredentials,
  recordFailedAttempt,
  resetAttempts,
  getLockInfo,
  sleep,
  ATTEMPT_DELAY_MS,
  checkCryptoAvailable,
  checkEnvConfig,
} from "@/lib/auth";
import { useNavigate } from "react-router-dom";

export function AdminLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [lockSeconds, setLockSeconds] = useState(0);
  const [cryptoError, setCryptoError] = useState<string | null>(null);
  const [envError, setEnvError] = useState<string | null>(null);

  // Cek sesi saat mount - jika sudah masuk, arahkan ke dashboard
  useEffect(() => {
    const session = getSession();
    if (session) {
      navigate("/admin", { replace: true });
    }
  }, [navigate]);

  // Cek ketersediaan crypto dan konfigurasi .env
  useEffect(() => {
    const cryptoCheck = checkCryptoAvailable();
    if (!cryptoCheck.available) {
      setCryptoError(cryptoCheck.error);
      return;
    }

    const envCheck = checkEnvConfig();
    if (!envCheck.valid) {
      setEnvError(envCheck.error);
    }
  }, []);

  // Cek status kunci setiap detik
  useEffect(() => {
    const interval = setInterval(() => {
      const lockInfo = getLockInfo();
      setIsLocked(lockInfo.locked);
      setLockSeconds(lockInfo.secondsRemaining);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const togglePassword = () => {
    setShowPassword(!showPassword);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isLocked) return;

    const lockInfo = getLockInfo();
    if (lockInfo.locked) {
      setIsLocked(true);
      setLockSeconds(lockInfo.secondsRemaining);
      return;
    }

    setIsSubmitting(true);

    try {
      // Cek apakah sudah dikunci
      const currentLockInfo = getLockInfo();
      if (currentLockInfo.locked) {
        setIsLocked(true);
        setLockSeconds(currentLockInfo.secondsRemaining);
        setIsSubmitting(false);
        return;
      }

      // Verifikasi kredensial
      const isValid = await verifyCredentials(username, password);

      if (isValid) {
        resetAttempts();
        setSession(username);
        navigate("/admin");
      } else {
        recordFailedAttempt();
        const newLockInfo = getLockInfo();
        setIsLocked(newLockInfo.locked);
        setLockSeconds(newLockInfo.secondsRemaining);
        setError("Nama pengguna atau kata sandi salah");

        // Jeda antar percobaan
        await sleep(ATTEMPT_DELAY_MS);
      }
    } catch (err) {
      console.error("Error saat login:", err);
      setError("Terjadi kesalahan saat masuk");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <title>Masuk Admin - Virtual Tour FT UNNES</title>
      <meta name="robots" content="noindex, nofollow" />
      <AdminLoginForm
        username={username}
        password={password}
        onUsernameChange={setUsername}
        onPasswordChange={setPassword}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        error={error}
        isLocked={isLocked}
        lockSeconds={lockSeconds}
        showPassword={showPassword}
        onTogglePassword={togglePassword}
        cryptoError={cryptoError}
        envError={envError}
      />
    </>
  );
}
