"use client";

import { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { switchRole, signOut, getRoleCounts } from "@/app/actions/auth";
import {
  User,
  Shield,
  Crown,
  ShoppingBag,
  RefreshCw,
  LogOut,
  LogIn,
  UserPlus,
} from "lucide-react";
import { usePortalLanguage, type Language } from "./LanguageSwitcher";

interface RoleSwitcherProps {
  currentUser: {
    id: string;
    role: string;
    name: string;
    email: string;
  } | null;
  lang?: Language;
  roleCounts?: {
    admin?: number;
    seller?: number;
    buyer?: number;
  };
}

export default function RoleSwitcher({ currentUser, lang, roleCounts }: RoleSwitcherProps) {
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const [counts, setCounts] = useState<{ admin?: number; seller?: number; buyer?: number }>({
    admin: roleCounts?.admin,
    seller: roleCounts?.seller,
    buyer: roleCounts?.buyer,
  });

  useEffect(() => {
    if (
      roleCounts?.admin !== undefined ||
      roleCounts?.seller !== undefined ||
      roleCounts?.buyer !== undefined
    ) {
      setCounts({
        admin: roleCounts?.admin,
        seller: roleCounts?.seller,
        buyer: roleCounts?.buyer,
      });
    }
  }, [roleCounts?.admin, roleCounts?.seller, roleCounts?.buyer]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    getRoleCounts().then((res) => {
      if (!cancelled && res.success) {
        setCounts({
          admin: res.adminCount,
          seller: res.sellerCount,
          buyer: res.buyerCount,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const portalRole: "seller" | "buyer" | "admin" =
    currentUser?.role === "seller"
      ? "seller"
      : currentUser?.role === "admin" || currentUser?.role === "site_admin"
      ? "admin"
      : "buyer";
  const { lang: portalLang } = usePortalLanguage(portalRole);
  const isVi = (lang ?? portalLang) === "vi";

  const roles = [
    {
      name: "site_admin",
      label: isVi ? "Quản trị Hệ thống (Site Admin)" : "Site Admin (Superuser)",
      shortLabel: "SITE ADMIN",
      icon: Crown,
      color: "text-amber-700 bg-amber-50",
    },
    {
      name: "admin",
      label: isVi ? "Quản trị Admin Hub" : "Admin Hub",
      shortLabel: "ADMIN HUB",
      icon: Shield,
      color: "text-[#164e63] bg-cyan-50",
    },
    {
      name: "seller",
      label: isVi ? "Người bán Việt Nam" : "Vietnamese Seller",
      shortLabel: isVi ? "NGƯỜI BÁN" : "SELLER",
      icon: ShoppingBag,
      color: "text-sky-700 bg-sky-50",
    },
    {
      name: "buyer",
      label: isVi ? "Người mua Quốc tế (Mỹ)" : "U.S. / Global Buyer",
      shortLabel: isVi ? "NGƯỜI MUA" : "BUYER",
      icon: User,
      color: "text-teal-700 bg-teal-50",
    },
  ];

  const currentRoleObj = roles.find((r) => r.name === currentUser?.role);

  const handleRoleSwitch = async (roleName: string) => {
    if (currentUser?.role === roleName) return;

    startTransition(async () => {
      const result = await switchRole(roleName);
      if (result.success) {
        window.location.href = "/";
      } else {
        alert(result.error || "Failed to switch role");
      }
    });
  };

  const handleSignOut = async () => {
    startTransition(async () => {
      try {
        await signOut();
      } catch {
        await fetch("/api/auth/signout", { method: "POST" });
      } finally {
        window.location.href = "/login";
      }
    });
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50">
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2.5 bg-white/95 backdrop-blur-md border border-border-light shadow-lg rounded-full text-xs font-bold hover:bg-white transition-all cursor-pointer text-text-primary"
      >
        <div className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-primary opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-primary"></span>
        </div>
        <span>
          {currentUser
            ? `${currentRoleObj?.shortLabel || currentUser.role.toUpperCase()}: ${currentUser.name.split(" ")[0]}`
            : isVi
            ? "Đăng nhập / Đổi vai trò"
            : "Sign In / Switch"}
        </span>
        {isPending && <RefreshCw className="h-3 w-3 animate-spin text-text-secondary" />}
      </button>

      {/* Expanded Panel */}
      {isOpen && (
        <div className="absolute bottom-14 right-0 w-80 bg-white border border-border-light rounded-[28px] shadow-2xl p-5 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">
              {isVi ? "Chuyển đổi Vai trò Nhanh" : "Quick Role Switcher"}
            </h3>
            {currentUser && (
              <button
                onClick={handleSignOut}
                disabled={isPending}
                className="text-xs text-red-600 hover:text-red-700 font-semibold flex items-center gap-1 cursor-pointer"
                title={isVi ? "Đăng xuất" : "Sign Out"}
              >
                <LogOut className="h-3 w-3" />
                {isVi ? "Đăng xuất" : "Sign Out"}
              </button>
            )}
          </div>

          {/* Quick Demo Switch Options */}
          <div className="space-y-1.5 mb-4">
            {roles.map((r) => {
              const Icon = r.icon;
              const isActive = currentUser?.role === r.name;
              const roleCount =
                r.name === "admin"
                  ? counts.admin
                  : r.name === "seller"
                  ? counts.seller
                  : r.name === "buyer"
                  ? counts.buyer
                  : undefined;

              return (
                <div
                  key={r.name}
                  className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-[18px] transition-all border ${
                    isActive
                      ? "border-brand-primary bg-bg-surface-soft font-semibold"
                      : "border-transparent hover:bg-bg-surface-soft"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch(r.name)}
                    disabled={isPending}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer disabled:opacity-60"
                  >
                    <div className={`p-2 rounded-full shrink-0 ${r.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs text-text-primary font-bold truncate">{r.label}</div>
                      {isActive && (
                        <div className="text-[10px] text-text-secondary truncate max-w-[150px]">
                          {currentUser.name}
                        </div>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0 pr-0.5">
                    {roleCount !== undefined && (
                      <Link
                        href={`/members?role=${r.name}`}
                        onClick={() => setIsOpen(false)}
                        className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border transition-all hover:scale-105 hover:shadow-xs ${
                          r.name === "admin"
                            ? "bg-cyan-50 text-[#164e63] border-cyan-200 hover:bg-cyan-100"
                            : r.name === "seller"
                            ? "bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100"
                            : "bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100"
                        }`}
                        title={
                          r.name === "admin"
                            ? isVi
                              ? `Xem danh sách ${roleCount} Admin Hub`
                              : `View all ${roleCount} Admin Hub members`
                            : r.name === "seller"
                            ? isVi
                              ? `Xem danh sách ${roleCount} Người bán`
                              : `View all ${roleCount} Vietnamese Sellers`
                            : isVi
                            ? `Xem danh sách ${roleCount} Người mua`
                            : `View all ${roleCount} U.S. / Global Buyers`
                        }
                      >
                        {roleCount}
                      </Link>
                    )}
                    {isActive && (
                      <div className="h-2.5 w-2.5 rounded-full bg-brand-primary shrink-0"></div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Direct Auth Navigation */}
          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-border-light">
            <Link
              href="/login"
              className="btn-secondary rounded-full !min-h-[38px] !py-2 !px-3 text-xs font-bold text-center justify-center flex items-center gap-1.5"
              onClick={() => setIsOpen(false)}
            >
              <LogIn className="h-3.5 w-3.5" />
              {isVi ? "Đăng nhập" : "Sign In"}
            </Link>
            <Link
              href="/register"
              className="btn-primary rounded-full !min-h-[38px] !py-2 !px-3 text-xs font-bold text-center justify-center flex items-center gap-1.5"
              onClick={() => setIsOpen(false)}
            >
              <UserPlus className="h-3.5 w-3.5" />
              {isVi ? "Đăng ký" : "Register"}
            </Link>
          </div>

          {currentUser && (
            <div className="mt-3 pt-2.5 border-t border-border-light text-[10px] text-text-secondary">
              {isVi ? "Tài khoản đang dùng:" : "Active account:"}{" "}
              <span className="font-mono text-text-primary">{currentUser.email}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
