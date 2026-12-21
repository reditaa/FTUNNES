"use client";

import React from "react";
import { Eye, EyeOff, Lock, User } from "lucide-react";

interface FormFieldProps {
  type: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  icon: React.ReactNode;
  showToggle?: boolean;
  onToggle?: () => void;
  showPassword?: boolean;
  autoComplete?: string;
  id?: string;
  ariaLabel?: string;
}

const AnimatedFormField: React.FC<FormFieldProps> = ({
  type,
  label,
  placeholder,
  value,
  onChange,
  icon,
  showToggle,
  onToggle,
  showPassword,
  autoComplete,
  id,
  ariaLabel,
}) => {
  return (
    <div className="relative group">
      <label
        htmlFor={id}
        className="block text-sm text-white mb-1.5 font-medium"
        style={{ textShadow: "0 1px 8px rgba(0,30,40,0.45)" }}
      >
        {label}
      </label>
      <div
        className="input-container relative overflow-hidden rounded-xl border border-white/35 transition-all duration-300 ease-in-out"
        style={{
          backgroundColor: "rgba(6,30,45,0.45)",
          height: "48px",
        }}
      >
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-white/85 transition-colors duration-200 group-focus-within:text-[#FFC107]">
          {icon}
        </div>

        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          aria-label={ariaLabel}
          className="w-full bg-transparent pl-10 pr-12 text-white placeholder:text-white/65 focus:outline-none text-base"
          placeholder={placeholder}
          style={{
            height: "48px",
            WebkitTextFillColor: "#fff",
            caretColor: "#fff",
            color: "#fff",
          }}
        />

        {showToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/85 hover:text-white transition-colors"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      <style>{`
        .input-container:focus-within {
          border-color: #FFC107;
          box-shadow: 0 0 0 2px #FFC107;
          background-color: rgba(6,30,45,0.55);
        }
        input {
          color: #fff !important;
        }
        input:focus {
          color: #fff !important;
        }
        input:active {
          color: #fff !important;
        }
        input::selection {
          background: rgba(255, 193, 7, 0.3);
          color: #fff !important;
        }
        input:-webkit-autofill,
        input:-webkit-autofill:hover,
        input:-webkit-autofill:focus,
        input:-webkit-autofill:active {
          -webkit-text-fill-color: #fff !important;
          caret-color: #fff !important;
          -webkit-box-shadow: 0 0 0 1000px rgba(6,30,45,0.85) inset !important;
          transition: background-color 9999s ease-out 0s;
        }
      `}</style>
    </div>
  );
};

interface AdminLoginFormProps {
  username: string;
  password: string;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isSubmitting: boolean;
  error: string | null;
  isLocked: boolean;
  lockSeconds: number;
  showPassword: boolean;
  onTogglePassword: () => void;
}

export const AdminLoginForm: React.FC<AdminLoginFormProps> = ({
  username,
  password,
  onUsernameChange,
  onPasswordChange,
  onSubmit,
  isSubmitting,
  error,
  isLocked,
  lockSeconds,
  showPassword,
  onTogglePassword,
}) => {
  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-4">
      {/* Kolam sebagai latar */}
      <div className="fixed inset-0 z-0">
        <LazyFloatPool height="100dvh" resolution={256} touch="draw" castSrc="/image/kolam-tokoh.webp" />
      </div>

      {/* Kartu login */}
      <div className="relative z-10 w-full max-w-md">
        <div
          className="relative p-8"
          style={{
            maxWidth: "min(92vw, 420px)",
            margin: "0 auto",
            background: "linear-gradient(135deg, rgba(255,255,255,0.22), rgba(255,255,255,0.08))",
            backdropFilter: "blur(18px) saturate(160%)",
            WebkitBackdropFilter: "blur(18px) saturate(160%)",
            border: "1px solid rgba(255,255,255,0.35)",
            borderRadius: "24px",
            boxShadow: "0 20px 50px rgba(0,40,60,0.35), inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -1px 0 rgba(255,255,255,0.12)",
          }}
        >
        <style>{`
          @supports not (backdrop-filter: blur(18px)) {
            .relative.p-8 {
              background: rgba(10,40,55,0.75);
            }
          }
        `}</style>
          {/* Lapisan gelap tipis untuk kontras */}
          <div
            className="absolute inset-0 rounded-[24px]"
            style={{
              backgroundColor: "rgba(6,30,40,0.18)",
              pointerEvents: "none",
            }}
          />
          {/* Kilau tipis di tepi atas */}
          <div
            className="absolute top-0 left-0 right-0 h-1 rounded-t-[24px]"
            style={{
              background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)",
              pointerEvents: "none",
            }}
          />

          <div className="relative text-center mb-8">
            <img
              src="/images/Logo_UNNES_Horizontal_putih_transparan.png"
              alt="Logo Universitas Negeri Semarang"
              className="h-auto mx-auto mb-6"
              style={{ maxWidth: "200px", width: "100%" }}
            />
            <h1
              className="text-3xl font-bold text-white mb-2"
              style={{ textShadow: "0 1px 8px rgba(0,30,40,0.45)" }}
            >
              Masuk Admin
            </h1>
            <p
              className="text-white/85"
              style={{ textShadow: "0 1px 8px rgba(0,30,40,0.45)" }}
            >
              Khusus pengelola Virtual Tour FT UNNES
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-6">
            <AnimatedFormField
              type="text"
              label="Nama pengguna"
              placeholder="Masukkan nama pengguna"
              value={username}
              onChange={(e) => onUsernameChange(e.target.value)}
              icon={<User size={18} />}
              id="username"
              ariaLabel="Nama pengguna"
              autoComplete="username"
            />

            <AnimatedFormField
              type={showPassword ? "text" : "password"}
              label="Kata sandi"
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              icon={<Lock size={18} />}
              showToggle
              onToggle={onTogglePassword}
              showPassword={showPassword}
              id="password"
              ariaLabel="Kata sandi"
              autoComplete="current-password"
            />

            {!isLocked && error && (
              <div className="text-orange-400 text-sm bg-black/60 border border-orange-400/50 rounded-lg px-4 py-2 font-bold" style={{ textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}>
                {error}
              </div>
            )}

            {isLocked && (
              <div className="text-yellow-300 text-sm bg-black/60 border border-yellow-400/50 rounded-lg px-4 py-2 text-center font-medium" style={{ textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}>
                Terlalu banyak percobaan. Coba lagi dalam {lockSeconds} detik.
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isLocked}
              className="w-full relative group bg-[#FFC107] text-[#0b1f3f] py-3 px-4 rounded-lg font-medium transition-all duration-300 ease-in-out hover:bg-[#FFD54F] focus:outline-none focus:ring-2 focus:ring-[#FFC107] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden text-base"
              style={{
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              }}
            >
              <span
                className={`transition-opacity duration-200 ${
                  isSubmitting ? "opacity-0" : "opacity-100"
                }`}
              >
                {isLocked
                  ? `Coba lagi dalam ${lockSeconds} detik`
                  : isSubmitting
                    ? "Memproses..."
                    : "Masuk"}
              </span>

              {isSubmitting && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-[#0b1f3f]/30 border-t-[#0b1f3f] rounded-full animate-spin" />
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

// Import LazyFloatPool
import LazyFloatPool from "./lazy-float-pool";
