"use client";

import { useState, useTransition, useMemo } from "react";
import Link from "next/link";
import { switchRole } from "@/app/actions/auth";
import KialnaLogo from "./KialnaLogo";
import RoleSwitcher from "./RoleSwitcher";
import LanguageToggle, { usePortalLanguage } from "./LanguageSwitcher";
import {
  ArrowLeft,
  Search,
  X,
  Users,
  ShoppingBag,
  User as UserIcon,
  Shield,
  Mail,
  Phone,
  MapPin,
  Calendar,
  ArrowRightLeft,
  CheckCircle2,
  RefreshCw,
  Ban,
  Package,
  ClipboardList,
} from "lucide-react";

export interface MemberRecord {
  id: string;
  role: "admin" | "seller" | "buyer";
  status: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  logo: string | null;
  createdAt: string;
  productCount: number;
  orderCount: number;
}

interface MembersDirectoryClientProps {
  members: MemberRecord[];
  currentUser: {
    id: string;
    role: string;
    name: string;
    email: string;
  } | null;
  initialRole: "all" | "admin" | "seller" | "buyer";
}

export default function MembersDirectoryClient({
  members,
  currentUser,
  initialRole,
}: MembersDirectoryClientProps) {
  const portalRole: "seller" | "buyer" | "admin" =
    currentUser?.role === "seller"
      ? "seller"
      : currentUser?.role === "admin" || currentUser?.role === "site_admin"
      ? "admin"
      : "buyer";
  const { lang, setLang } = usePortalLanguage(portalRole);
  const isVi = lang === "vi";

  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "seller" | "buyer">(initialRole);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});
  const [switchingUserId, setSwitchingUserId] = useState<string | null>(null);
  const [switchError, setSwitchError] = useState("");
  const [isPending, startTransition] = useTransition();

  const counts = useMemo(
    () => ({
      all: members.length,
      seller: members.filter((m) => m.role === "seller").length,
      buyer: members.filter((m) => m.role === "buyer").length,
      admin: members.filter((m) => m.role === "admin").length,
    }),
    [members]
  );

  const handleRoleTabClick = (nextRole: "all" | "admin" | "seller" | "buyer") => {
    setRoleFilter(nextRole);
    if (typeof window !== "undefined") {
      const nextUrl = nextRole === "all" ? "/members" : `/members?role=${nextRole}`;
      window.history.replaceState(null, "", nextUrl);
    }
  };

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (roleFilter !== "all" && m.role !== roleFilter) return false;
      const isInactive = m.status === "suspended" || m.status === "disabled";
      if (statusFilter === "active" && isInactive) return false;
      if (statusFilter === "inactive" && !isInactive) return false;

      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.phone && m.phone.toLowerCase().includes(q)) ||
        (m.address && m.address.toLowerCase().includes(q))
      );
    });
  }, [members, roleFilter, statusFilter, searchQuery]);

  const handleSwitchAccount = (member: MemberRecord) => {
    if (currentUser?.id === member.id) return;
    setSwitchError("");
    setSwitchingUserId(member.id);
    startTransition(async () => {
      const res = await switchRole(member.role, member.id);
      if (res.success) {
        window.location.href = "/";
      } else {
        setSwitchError(
          res.error || (isVi ? "Không thể chuyển sang tài khoản này." : "Failed to switch account.")
        );
        setSwitchingUserId(null);
      }
    });
  };

  const getRoleHeading = () => {
    switch (roleFilter) {
      case "seller":
        return isVi ? "Danh sách Người bán Việt Nam" : "Vietnamese Sellers";
      case "buyer":
        return isVi ? "Danh sách Người mua Quốc tế (Mỹ)" : "U.S. / Global Buyers";
      case "admin":
        return isVi ? "Danh sách Quản trị Admin Hub" : "Admin Hub Accounts";
      default:
        return isVi ? "Tất cả Thành viên Hệ thống" : "All Marketplace Members";
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(isVi ? "vi-VN" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "";
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F9FAFB] dark:bg-zinc-950 font-sans pb-24 text-text-primary">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-b border-border-light dark:border-zinc-800 px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="p-2 rounded-full bg-surface-soft dark:bg-zinc-800 hover:bg-sky-50 dark:hover:bg-zinc-700 text-ink dark:text-white hover:text-[#164e63] dark:hover:text-sky-300 border border-border-light dark:border-zinc-700 transition-colors shrink-0"
              title={isVi ? "Quay lại Bảng điều khiển" : "Back to Dashboard"}
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="shrink-0">
              <KialnaLogo size={34} />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-ink dark:text-white tracking-tight leading-tight truncate">
                {getRoleHeading()}
              </h1>
              <p className="text-[11px] text-text-secondary dark:text-slate-300 truncate mt-0.5">
                {isVi
                  ? "Tìm kiếm theo tên hoặc email và chuyển đổi nhanh giữa các tài khoản"
                  : "Search by name or email and switch directly to any member account"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle lang={lang} onChange={setLang} />
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold btn-secondary dark:bg-zinc-900 dark:text-white dark:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:border-zinc-500 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{isVi ? "Về trang chính" : "Dashboard"}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col gap-6">
        {/* Role Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleRoleTabClick("all")}
            className={`px-4 py-2 rounded-full text-xs font-bold border transition-all flex items-center gap-2 cursor-pointer ${
              roleFilter === "all"
                ? "bg-gradient-to-r from-[#0c3e5e] to-[#0369a1] text-white border-[#0c3e5e] shadow-sm"
                : "bg-white text-text-secondary border-border-light hover:border-[#0369a1] hover:text-ink"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>{isVi ? "Tất cả" : "All Members"}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                roleFilter === "all"
                  ? "bg-white/20 text-white"
                  : "bg-surface-soft text-ink"
              }`}
            >
              {counts.all}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleRoleTabClick("seller")}
            className={`px-4 py-2 rounded-full text-xs font-bold border transition-all flex items-center gap-2 cursor-pointer ${
              roleFilter === "seller"
                ? "bg-sky-700 text-white border-sky-700 shadow-sm"
                : "bg-white text-text-secondary border-border-light hover:border-sky-300 hover:text-sky-700"
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{isVi ? "Người bán Việt Nam" : "Vietnamese Sellers"}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                roleFilter === "seller"
                  ? "bg-white/20 text-white"
                  : "bg-sky-50 text-sky-700"
              }`}
            >
              {counts.seller}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleRoleTabClick("buyer")}
            className={`px-4 py-2 rounded-full text-xs font-bold border transition-all flex items-center gap-2 cursor-pointer ${
              roleFilter === "buyer"
                ? "bg-teal-700 text-white border-teal-700 shadow-sm"
                : "bg-white text-text-secondary border-border-light hover:border-teal-300 hover:text-teal-700"
            }`}
          >
            <UserIcon className="h-3.5 w-3.5" />
            <span>{isVi ? "Người mua Quốc tế (Mỹ)" : "U.S. / Global Buyers"}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                roleFilter === "buyer"
                  ? "bg-white/20 text-white"
                  : "bg-teal-50 text-teal-700"
              }`}
            >
              {counts.buyer}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleRoleTabClick("admin")}
            className={`px-4 py-2 rounded-full text-xs font-bold border transition-all flex items-center gap-2 cursor-pointer ${
              roleFilter === "admin"
                ? "bg-[#164e63] text-white border-[#164e63] shadow-sm"
                : "bg-white text-text-secondary border-border-light hover:border-cyan-300 hover:text-[#164e63]"
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span>{isVi ? "Admin Hub" : "Admin Hub"}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                roleFilter === "admin"
                  ? "bg-white/20 text-white"
                  : "bg-cyan-50 text-[#164e63]"
              }`}
            >
              {counts.admin}
            </span>
          </button>
        </div>

        {/* Search & Status Filter Bar */}
        <div className="bg-white border border-border-light rounded-[24px] p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isVi
                  ? "Tìm thành viên theo tên, email, số điện thoại hoặc địa chỉ..."
                  : "Filter members by name, email, phone, or address..."
              }
              className="input-primary w-full pl-10 pr-9 min-h-[42px] text-xs rounded-full"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-text-secondary hover:text-ink hover:bg-surface-soft cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 bg-surface-soft p-1 rounded-full border border-border-light self-start md:self-auto">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === "all"
                  ? "bg-white text-ink shadow-xs font-bold"
                  : "text-text-secondary hover:text-ink"
              }`}
            >
              {isVi ? "Mọi trạng thái" : "Any Status"}
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("active")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === "active"
                  ? "bg-emerald-600 text-white shadow-xs font-bold"
                  : "text-text-secondary hover:text-ink"
              }`}
            >
              {isVi ? "Đang hoạt động" : "Active"}
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("inactive")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === "inactive"
                  ? "bg-amber-600 text-white shadow-xs font-bold"
                  : "text-text-secondary hover:text-ink"
              }`}
            >
              {isVi ? "Tạm ngưng / Vô hiệu" : "Suspended / Disabled"}
            </button>
          </div>
        </div>

        {/* Result Count & Error Banner */}
        <div className="flex items-center justify-between text-xs text-text-secondary dark:text-slate-300 px-1">
          <span>
            {isVi
              ? `Hiển thị ${filteredMembers.length} thành viên`
              : `Showing ${filteredMembers.length} ${
                  filteredMembers.length === 1 ? "member" : "members"
                }`}
            {searchQuery.trim() ? (
              <>
                {" "}
                {isVi ? "cho từ khóa" : "matching"}{" "}
                <span className="font-bold text-ink dark:text-white">&ldquo;{searchQuery.trim()}&rdquo;</span>
              </>
            ) : null}
          </span>
          {(searchQuery || statusFilter !== "all" || roleFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
                handleRoleTabClick("all");
              }}
              className="text-brand-primary hover:underline font-semibold cursor-pointer"
            >
              {isVi ? "Đặt lại bộ lọc" : "Reset filters"}
            </button>
          )}
        </div>

        {switchError && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-4 py-3 rounded-2xl flex items-center justify-between gap-2">
            <span>{switchError}</span>
            <button
              type="button"
              onClick={() => setSwitchError("")}
              className="text-red-500 hover:text-red-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Members Grid */}
        {filteredMembers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMembers.map((member) => {
              const isCurrent = currentUser?.id === member.id;
              const isSuspended = member.status === "suspended";
              const isDisabled = member.status === "disabled";
              const isInactive = isSuspended || isDisabled;
              const isSwitchingThis = switchingUserId === member.id && isPending;
              const showLogo = Boolean(member.logo) && !brokenLogos[member.id];

              const roleMeta =
                member.role === "seller"
                  ? {
                      label: isVi ? "Người bán" : "Seller",
                      badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
                      iconBg: "bg-sky-50 text-sky-700",
                      Icon: ShoppingBag,
                    }
                  : member.role === "buyer"
                  ? {
                      label: isVi ? "Người mua" : "Buyer",
                      badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
                      iconBg: "bg-teal-50 text-teal-700",
                      Icon: UserIcon,
                    }
                  : {
                      label: "Admin Hub",
                      badgeClass: "bg-cyan-50 text-[#164e63] border-cyan-200",
                      iconBg: "bg-cyan-50 text-[#164e63]",
                      Icon: Shield,
                    };

              const RoleIcon = roleMeta.Icon;

              return (
                <div
                  key={member.id}
                  className={`bg-white border rounded-[24px] p-5 shadow-xs flex flex-col justify-between gap-4 transition-all ${
                    isCurrent
                      ? "border-brand-primary ring-2 ring-brand-primary/15"
                      : "border-border-light hover:border-sky-200 hover:shadow-sm"
                  }`}
                >
                  <div className="flex flex-col gap-3.5">
                    {/* Top Row: Avatar + Name + Badges */}
                    <div className="flex items-start gap-3">
                      {showLogo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={member.logo!}
                          alt={member.name}
                          onError={() =>
                            setBrokenLogos((prev) => ({ ...prev, [member.id]: true }))
                          }
                          className="h-11 w-11 rounded-2xl object-cover border border-border-light shrink-0"
                        />
                      ) : (
                        <div
                          className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 border border-border-light/60 ${roleMeta.iconBg}`}
                        >
                          <RoleIcon className="h-5 w-5" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h2 className="text-sm font-bold text-ink truncate">
                            {member.name}
                          </h2>
                          <span
                            className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${roleMeta.badgeClass}`}
                          >
                            {roleMeta.label}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              isInactive
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            {isSuspended
                              ? isVi
                                ? "Tạm ngưng"
                                : "Suspended"
                              : isDisabled
                              ? isVi
                                ? "Vô hiệu hóa"
                                : "Disabled"
                              : isVi
                              ? "Hoạt động"
                              : "Active"}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-text-secondary">
                          <Mail className="h-3.5 w-3.5 shrink-0 opacity-70" />
                          <span className="font-mono truncate">{member.email}</span>
                        </div>
                      </div>
                    </div>

                    {/* Contact & Activity Details */}
                    <div className="bg-surface-soft/70 rounded-2xl p-3 space-y-1.5 text-xs text-text-secondary">
                      {member.phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="h-3.5 w-3.5 shrink-0 opacity-70" />
                          <span className="truncate">{member.phone}</span>
                        </div>
                      )}
                      {member.address && (
                        <div className="flex items-start gap-2">
                          <MapPin className="h-3.5 w-3.5 shrink-0 opacity-70 mt-0.5" />
                          <span className="line-clamp-2">{member.address}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-1 border-t border-border-light/70 text-[11px]">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3 w-3 opacity-70" />
                          {isVi ? "Tham gia:" : "Joined:"} {formatDate(member.createdAt)}
                        </span>
                        {member.role === "seller" && (
                          <span className="font-bold text-ink flex items-center gap-1">
                            <Package className="h-3 w-3 text-sky-600" />
                            {member.productCount} {isVi ? "sản phẩm" : "listings"}
                          </span>
                        )}
                        {member.role === "buyer" && (
                          <span className="font-bold text-ink flex items-center gap-1">
                            <ClipboardList className="h-3 w-3 text-teal-600" />
                            {member.orderCount} {isVi ? "đơn hàng" : "orders"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action: Switch to Account */}
                  <div className="pt-1">
                    {isCurrent ? (
                      <div className="w-full py-2.5 px-4 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{isVi ? "Tài khoản đang sử dụng" : "Current Active Account"}</span>
                      </div>
                    ) : isInactive ? (
                      <div className="w-full py-2.5 px-4 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-center justify-center gap-1.5 opacity-80">
                        <Ban className="h-4 w-4" />
                        <span>
                          {isSuspended
                            ? isVi
                              ? "Tài khoản đang bị tạm ngưng"
                              : "Account Suspended"
                            : isVi
                            ? "Tài khoản đã bị vô hiệu hóa"
                            : "Account Disabled"}
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleSwitchAccount(member)}
                        className="w-full py-2.5 px-4 rounded-full btn-primary text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        {isSwitchingThis ? (
                          <>
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                            <span>{isVi ? "Đang chuyển tài khoản..." : "Switching..."}</span>
                          </>
                        ) : (
                          <>
                            <ArrowRightLeft className="h-3.5 w-3.5" />
                            <span>{isVi ? "Chuyển sang tài khoản này" : "Switch to Account"}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border-2 border-dashed border-border-light rounded-[28px] p-12 text-center flex flex-col items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-surface-soft flex items-center justify-center text-text-secondary">
              <Users className="h-6 w-6 opacity-60" />
            </div>
            <h3 className="text-base font-bold text-ink">
              {isVi ? "Không tìm thấy thành viên nào" : "No matching members found"}
            </h3>
            <p className="text-xs text-text-secondary max-w-sm">
              {isVi
                ? "Thử thay đổi từ khóa tìm kiếm (tên hoặc email) hoặc chọn lại bộ lọc vai trò."
                : "Try adjusting your name/email search filter or switching to a different role tab."}
            </p>
          </div>
        )}
      </main>

      {/* Bottom-right Quick Role Switcher */}
      <RoleSwitcher
        currentUser={currentUser}
        lang={lang}
        roleCounts={{
          admin: counts.admin,
          seller: counts.seller,
          buyer: counts.buyer,
        }}
      />
    </div>
  );
}
