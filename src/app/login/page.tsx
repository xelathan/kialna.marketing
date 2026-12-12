"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { signIn, switchRole } from "@/app/actions/auth";
import KialnaLogo from "@/components/KialnaLogo";
import { Lock, Mail, ArrowRight, AlertCircle, Loader2 } from "lucide-react";

const DEMO_ROLES: {
  role: "buyer" | "seller" | "admin" | "site_admin";
  label: string;
  subtitle: string;
}[] = [
  { role: "buyer", label: "Buyer", subtitle: "Global store" },
  { role: "seller", label: "Seller", subtitle: "VN studio" },
  { role: "admin", label: "Hub Admin", subtitle: "Saigon Hub" },
  { role: "site_admin", label: "Site Admin", subtitle: "Superuser" },
];

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const [isDemoPending, setIsDemoPending] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email.");
      return;
    }

    setError("");
    startTransition(async () => {
      const res = await signIn({ email, password });
      if (res.success) {
        window.location.href = "/";
      } else {
        setError(res.error || "Login failed.");
      }
    });
  };

  const handleDemoLogin = (role: "seller" | "buyer" | "admin" | "site_admin") => {
    setIsDemoPending(role);
    setError("");
    startTransition(async () => {
      const res = await switchRole(role);
      if (res.success) {
        window.location.href = "/";
      } else {
        setError(res.error || "Demo login failed.");
      }
      setIsDemoPending(null);
    });
  };

  return (
    <div className="min-h-screen bg-bg-primary font-sans grid grid-cols-1 lg:grid-cols-12">
      {/* Left editorial photography panel */}
      <aside className="hidden lg:flex lg:col-span-5 relative bg-ink text-white flex-col justify-between p-10 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-kialna.jpg"
          alt="Vietnamese phin coffee dripper and celadon ceramic teapot"
          className="absolute inset-0 w-full h-full object-cover object-right"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#072130]/92 via-[#072130]/45 to-[#072130]/60"
        />

        <Link href="/" className="relative z-10 inline-flex items-center gap-3 w-fit">
          <KialnaLogo size={40} theme="dark" />
          <span className="font-display text-2xl font-extrabold tracking-[-0.03em] text-white">
            Kialna
          </span>
        </Link>

        <div className="relative z-10 flex flex-col gap-3 max-w-sm">
          <h2 className="type-heading text-white">
            Direct from Vietnamese workshops to your doorstep
          </h2>
          <p className="type-body text-white/80">
            Transparent VND to USD pricing and protective Saigon Hub export inspection on every order.
          </p>
        </div>
      </aside>

      {/* Right clean form canvas */}
      <main className="lg:col-span-7 flex flex-col justify-center items-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md flex flex-col gap-8">
          <div className="flex flex-col gap-2">
            <Link href="/" className="lg:hidden inline-flex items-center gap-2.5 mb-2 w-fit">
              <KialnaLogo size={34} />
              <span className="font-display text-xl font-extrabold tracking-[-0.03em] text-ink">
                Kialna
              </span>
            </Link>
            <h1 className="type-heading text-ink">Sign in to Kialna</h1>
            <p className="type-body text-text-secondary">
              Access your buyer orders, seller studio, or Saigon Hub console.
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

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-email" className="type-sm font-semibold text-ink">
                Email address
              </label>
              <div className="relative">
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-primary w-full pl-11"
                  disabled={isPending}
                  required
                />
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-baseline gap-2">
                <label htmlFor="login-password" className="type-sm font-semibold text-ink">
                  Password
                </label>
                <span className="type-sm text-text-secondary">
                  Demo: <strong className="text-ink font-semibold">password123</strong>
                </span>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-primary w-full pl-11"
                  disabled={isPending}
                />
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="btn-primary w-full mt-1"
            >
              {isPending && !isDemoPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Connected one-click demo strip */}
          <div className="border-t border-border-light pt-6 flex flex-col gap-3">
            <p className="type-sm font-semibold text-ink">
              Or launch a sandbox workspace
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 bg-white border border-border-light rounded-2xl overflow-hidden divide-x divide-y sm:divide-y-0 divide-border-light">
              {DEMO_ROLES.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => handleDemoLogin(item.role)}
                  disabled={isPending}
                  className="px-3 py-3.5 text-left hover:bg-surface-soft transition-colors duration-150 cursor-pointer flex flex-col gap-0.5 disabled:opacity-60"
                >
                  <span className="type-sm font-semibold text-ink">
                    {isDemoPending === item.role ? "Loading..." : item.label}
                  </span>
                  <span className="type-sm text-text-secondary">
                    {item.subtitle}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <p className="type-sm text-text-secondary">
            New to Kialna?{" "}
            <Link
              href="/register"
              className="font-semibold text-brand-primary hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
