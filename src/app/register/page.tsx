"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { signUp } from "@/app/actions/auth";
import KialnaLogo from "@/components/KialnaLogo";
import {
  Mail,
  Lock,
  User as UserIcon,
  Phone,
  MapPin,
  ArrowRight,
  AlertCircle,
  Loader2,
} from "lucide-react";

export default function RegisterPage() {
  const [role, setRole] = useState<"buyer" | "seller">("buyer");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setError("");
    startTransition(async () => {
      const res = await signUp({
        name,
        email,
        password,
        role,
        phone,
        address,
      });

      if (res.success) {
        window.location.href = "/";
      } else {
        setError(res.error || "Registration failed.");
      }
    });
  };

  return (
    <div className="min-h-screen bg-bg-primary font-sans grid grid-cols-1 lg:grid-cols-12">
      {/* Left editorial photography panel */}
      <aside className="hidden lg:flex lg:col-span-5 relative bg-ink text-white flex-col justify-between p-10 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/craft-ceramics.jpg"
          alt="Handmade Vietnamese celadon ceramics and lacquer bowl"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#072130]/92 via-[#072130]/35 to-[#072130]/60"
        />

        <Link href="/" className="relative z-10 inline-flex items-center gap-3 w-fit">
          <KialnaLogo size={40} theme="dark" />
          <span className="font-display text-2xl font-extrabold tracking-[-0.03em] text-white">
            Kialna
          </span>
        </Link>

        <div className="relative z-10 flex flex-col gap-3 max-w-sm">
          <h2 className="type-heading text-white">
            Join buyers and makers across Vietnam and the U.S.
          </h2>
          <p className="type-body text-white/80">
            Open a buyer account to shop directly or register your Vietnamese workshop for Saigon Hub air export.
          </p>
        </div>
      </aside>

      {/* Right clean form canvas */}
      <main className="lg:col-span-7 flex flex-col justify-center items-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md flex flex-col gap-7">
          <div className="flex flex-col gap-2">
            <Link href="/" className="lg:hidden inline-flex items-center gap-2.5 mb-2 w-fit">
              <KialnaLogo size={34} />
              <span className="font-display text-xl font-extrabold tracking-[-0.03em] text-ink">
                Kialna
              </span>
            </Link>
            <h1 className="type-heading text-ink">Create your account</h1>
            <p className="type-body text-text-secondary">
              Choose whether you are shopping globally or selling from Vietnam.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2.5 px-4 py-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 type-sm font-medium"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Connected segmented role selector */}
          <div className="flex flex-col gap-2">
            <span className="type-sm font-semibold text-ink">Account type</span>
            <div
              role="radiogroup"
              aria-label="Account type"
              className="grid grid-cols-2 bg-surface-soft p-1 rounded-full border border-border-light"
            >
              <button
                type="button"
                role="radio"
                aria-checked={role === "buyer"}
                onClick={() => setRole("buyer")}
                className={`py-2.5 px-4 rounded-full type-sm font-semibold transition-[background-color,color,box-shadow] duration-200 cursor-pointer ${
                  role === "buyer"
                    ? "bg-ink text-white shadow-[0_2px_8px_rgba(7,33,48,0.16)]"
                    : "text-text-secondary hover:text-ink"
                }`}
              >
                Buy products
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={role === "seller"}
                onClick={() => setRole("seller")}
                className={`py-2.5 px-4 rounded-full type-sm font-semibold transition-[background-color,color,box-shadow] duration-200 cursor-pointer ${
                  role === "seller"
                    ? "bg-ink text-white shadow-[0_2px_8px_rgba(7,33,48,0.16)]"
                    : "text-text-secondary hover:text-ink"
                }`}
              >
                Sell from Vietnam
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-name" className="type-sm font-semibold text-ink">
                Full name <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Linh Nguyen or Sarah Jenkins"
                  className="input-primary w-full pl-11"
                  disabled={isPending}
                  required
                />
                <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-email" className="type-sm font-semibold text-ink">
                Email address <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="input-primary w-full pl-11"
                  disabled={isPending}
                  required
                />
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-password" className="type-sm font-semibold text-ink">
                Password <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="input-primary w-full pl-11"
                  disabled={isPending}
                  required
                />
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-phone" className="type-sm font-semibold text-ink">
                Phone number <span className="text-text-secondary font-normal">(optional)</span>
              </label>
              <div className="relative">
                <input
                  id="reg-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={role === "seller" ? "0901234567" : "+1 (555) 000-0000"}
                  className="input-primary w-full pl-11"
                  disabled={isPending}
                />
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-address" className="type-sm font-semibold text-ink">
                {role === "seller" ? "Workshop or pickup address" : "Shipping destination address"}{" "}
                <span className="text-text-secondary font-normal">(optional)</span>
              </label>
              <div className="relative">
                <input
                  id="reg-address"
                  type="text"
                  autoComplete="street-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={
                    role === "seller"
                      ? "123 Le Loi, District 1, Ho Chi Minh City"
                      : "123 Main St, Austin, TX, USA"
                  }
                  className="input-primary w-full pl-11"
                  disabled={isPending}
                />
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="btn-primary w-full mt-2"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Complete registration</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="type-sm text-text-secondary">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-brand-primary hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
