"use client";

import React, { useState, useEffect, useRef } from "react";
import { Eye, EyeOff, Lock, User } from "lucide-react";

interface FormFieldProps {
  type: string;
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
  const [isFocused, setIsFocused] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  return (
    <div className="relative group">
      <div
        className="relative overflow-hidden rounded-lg border border-white/20 bg-white/10 transition-all duration-300 ease-in-out"
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
      >
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60 transition-colors duration-200 group-focus-within:text-[#FFC107]">
          {icon}
        </div>

        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          autoComplete={autoComplete}
          aria-label={ariaLabel}
          className="w-full bg-transparent pl-10 pr-12 py-3 text-white placeholder:text-white/40 focus:outline-none"
          placeholder=""
        />

        <label
          htmlFor={id}
          className={`absolute left-10 transition-all duration-200 ease-in-out pointer-events-none ${
            isFocused || value
              ? "top-2 text-xs text-[#FFC107] font-medium"
              : "top-1/2 -translate-y-1/2 text-sm text-white/60"
          }`}
        >
          {placeholder}
        </label>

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

        {isHovering && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(200px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(255, 193, 7, 0.15) 0%, transparent 70%)`,
            }}
          />
        )}
      </div>
    </div>
  );
};

const FloatingParticles: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationIdRef = useRef<number | null>(null);
  const isVisibleRef = useRef(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const setCanvasSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    setCanvasSize();
    window.addEventListener("resize", setCanvasSize);

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    class Particle {
      x: number = 0;
      y: number = 0;
      size: number = 0;
      speedX: number = 0;
      speedY: number = 0;
      opacity: number = 0;

      constructor() {
        if (!canvas) return;
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2 + 1;
        this.speedX = (Math.random() - 0.5) * 0.5;
        this.speedY = (Math.random() - 0.5) * 0.5;
        this.opacity = Math.random() * 0.3;
      }

      update() {
        this.x += this.speedX;
        this.y += this.speedY;

        if (!canvas) return;
        if (this.x > canvas.width) this.x = 0;
        if (this.x < 0) this.x = canvas.width;
        if (this.y > canvas.height) this.y = 0;
        if (this.y < 0) this.y = canvas.height;
      }

      draw() {
        if (!ctx) return;
        ctx.fillStyle = `rgba(255, 193, 7, ${this.opacity})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const particles: Particle[] = [];
    const particleCount = 50;

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    const animate = () => {
      if (!isVisibleRef.current || prefersReducedMotion) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach((particle) => {
        particle.update();
        particle.draw();
      });

      animationIdRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("resize", setCanvasSize);
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, []);

  // Stop animation when tab is hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      isVisibleRef.current = !document.hidden;
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: 1 }}
    />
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
    <div className="min-h-screen bg-[#0b1f3f] flex items-center justify-center p-4 relative overflow-hidden">
      <FloatingParticles />

      <div className="relative z-10 w-full max-w-md">
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-8 shadow-2xl">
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
              placeholder="Nama pengguna"
              value={username}
              onChange={(e) => onUsernameChange(e.target.value)}
              icon={<User size={18} />}
              id="username"
              ariaLabel="Nama pengguna"
              autoComplete="username"
            />

            <AnimatedFormField
              type={showPassword ? "text" : "password"}
              placeholder="Kata sandi"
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

            {error && (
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
              className="w-full relative group bg-[#FFC107] text-[#0b1f3f] py-3 px-4 rounded-lg font-medium transition-all duration-300 ease-in-out hover:bg-[#FFD54F] focus:outline-none focus:ring-2 focus:ring-[#FFC107] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
            >
              <span
                className={`transition-opacity duration-200 ${
                  isSubmitting ? "opacity-0" : "opacity-100"
                }`}
              >
                {isLocked ? "Terkunci" : "Masuk"}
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
