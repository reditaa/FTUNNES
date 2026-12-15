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
        className="block text-sm text-white/80 mb-1.5 font-medium"
      >
        {label}
      </label>
      <div
        className="relative overflow-hidden rounded-lg border border-white/20 bg-white/10 transition-all duration-300 ease-in-out"
      >
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60 transition-colors duration-200 group-focus-within:text-[#FFC107]">
          {icon}
        </div>

        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          aria-label={ariaLabel}
          className="w-full bg-transparent pl-10 pr-12 py-3 text-white placeholder:text-white/40 focus:outline-none text-base"
          placeholder={placeholder}
          style={{
            "-webkit-box-shadow": "inset 0 0 0 50px rgba(255, 255, 255, 0.1)",
            "-webkit-text-fill-color": "white",
          } as React.CSSProperties}
        />

        {showToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white transition-colors"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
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
  cryptoError: string | null;
  envError: string | null;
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
  cryptoError,
  envError,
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
          className="bg-[rgba(8,20,30,0.82)] backdrop-blur-md border border-white/20 rounded-2xl p-8 shadow-2xl"
          style={{ maxWidth: "min(92vw, 420px)", margin: "0 auto" }}
        >
          <div className="text-center mb-8">
            <img
              src="/images/Logo_UNNES_Horizontal_putih_transparan.png"
              alt="Logo Universitas Negeri Semarang"
              className="h-auto mx-auto mb-6"
              style={{ maxWidth: "200px", width: "100%" }}
            />
            <h1 className="text-3xl font-bold text-white mb-2">
              Masuk Admin
            </h1>
            <p className="text-white/70">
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

            {cryptoError && (
              <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-2">
                {cryptoError}
              </div>
            )}

            {envError && (
              <div className="text-yellow-400 text-sm bg-yellow-500/10 border border-yellow-500/30 rounded-lg px-4 py-2">
                {envError}
              </div>
            )}

            {!isLocked && error && (
              <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-2">
                {error}
              </div>
            )}

            {isLocked && (
              <div className="text-yellow-400 text-sm bg-yellow-500/10 border border-yellow-500/30 rounded-lg px-4 py-2 text-center">
                Terlalu banyak percobaan. Coba lagi dalam {lockSeconds} detik.
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isLocked}
              className="w-full relative group bg-[#FFC107] text-[#0b1f3f] py-3 px-4 rounded-lg font-medium transition-all duration-300 ease-in-out hover:bg-[#FFD54F] focus:outline-none focus:ring-2 focus:ring-[#FFC107] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden text-base"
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
