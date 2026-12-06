"use client";

import { useState, useTransition } from "react";
import {
  getMarketplaceUserDetails,
  setMarketplaceUserStatus,
  deleteMarketplaceUser,
} from "@/app/actions/admin";
import {
  translateCategory,
  translateOrderStatus,
  translateProductName,
  type Language,
} from "./LanguageSwitcher";
import { formatProductBasePrice, formatProductWeight } from "@/lib/weight";
import ConfirmDialog from "./ConfirmDialog";
import {
  Users,
  ShoppingBag,
  User,
  Search,
  Eye,
  Ban,
  CheckCircle2,
  Trash2,
  Mail,
  Phone,
  MapPin,
  Landmark,
  Package,
  RefreshCw,
  AlertCircle,
  X,
  Calendar,
  Scale,
  DollarSign,
} from "lucide-react";

export interface MarketplaceUserSummary {
  id: string;
  role: "seller" | "buyer";
  status: string;
  name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  logo?: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankAccountName?: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  productCount: number;
  activeProductCount: number;
  salesItemCount: number;
  totalSalesVND: number;
  orderCount: number;
  totalSpentUSD: number;
}

interface UserManagementTabProps {
  users: MarketplaceUserSummary[];
  onUsersChange: (nextUsers: MarketplaceUserSummary[]) => void;
  onDataMutated?: () => void;
  lang: Language;
}

export default function UserManagementTab({
  users,
  onUsersChange,
  onDataMutated,
  lang,
}: UserManagementTabProps) {
  const isVi = lang === "vi";
  const [isPending, startTransition] = useTransition();

  const [roleFilter, setRoleFilter] = useState<"all" | "seller" | "buyer">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [actioningUserId, setActioningUserId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    type: "suspend" | "unsuspend" | "delete";
    user: MarketplaceUserSummary;
  } | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});

  // View Details Modal State
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);
  const [viewingDetails, setViewingDetails] = useState<any | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const sellersCount = users.filter((u) => u.role === "seller").length;
  const buyersCount = users.filter((u) => u.role === "buyer").length;
  const suspendedCount = users.filter(
    (u) => u.status === "suspended" || u.status === "disabled"
  ).length;

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== "all" && u.role !== roleFilter) return false;
    const isSuspended = u.status === "suspended" || u.status === "disabled";
    if (statusFilter === "active" && isSuspended) return false;
    if (statusFilter === "suspended" && !isSuspended) return false;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.phone && u.phone.toLowerCase().includes(q)) ||
      (u.address && u.address.toLowerCase().includes(q))
    );
  });

  const handleOpenView = async (targetUser: MarketplaceUserSummary) => {
    setViewingUserId(targetUser.id);
    setViewingDetails(null);
    setDetailsError("");
    setIsLoadingDetails(true);
    try {
      const res = await getMarketplaceUserDetails(targetUser.id);
      if (res.success && res.user) {
        setViewingDetails(res.user);
      } else {
        setDetailsError(
          res.error ||
            (isVi ? "Không thể tải chi tiết tài khoản." : "Failed to load account details.")
        );
      }
    } catch (err: any) {
      setDetailsError(err.message || "Failed to load account details.");
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const executeToggleSuspend = (targetUser: MarketplaceUserSummary) => {
    const isSuspended = targetUser.status === "suspended" || targetUser.status === "disabled";
    const nextStatus: "active" | "suspended" = isSuspended ? "active" : "suspended";

    setFeedback(null);
    setActioningUserId(targetUser.id);
    startTransition(async () => {
      const res = await setMarketplaceUserStatus(targetUser.id, nextStatus);
      if (res.success) {
        onUsersChange(
          users.map((u) => (u.id === targetUser.id ? { ...u, status: nextStatus } : u))
        );
        if (viewingDetails && viewingDetails.id === targetUser.id) {
          setViewingDetails({ ...viewingDetails, status: nextStatus });
        }
        setFeedback({
          type: "success",
          text:
            nextStatus === "suspended"
              ? isVi
                ? `Đã tạm khóa tài khoản ${targetUser.name}.`
                : `Suspended ${targetUser.name}'s account.`
              : isVi
              ? `Đã kích hoạt lại tài khoản ${targetUser.name}.`
              : `Reactivated ${targetUser.name}'s account.`,
        });
        onDataMutated?.();
      } else {
        setFeedback({
          type: "error",
          text:
            res.error ||
            (isVi
              ? "Không thể cập nhật trạng thái tài khoản."
              : "Failed to update account status."),
        });
      }
      setPendingAction(null);
      setActioningUserId(null);
    });
  };

  const executeDeleteUser = (targetUser: MarketplaceUserSummary) => {
    setFeedback(null);
    setActioningUserId(targetUser.id);
    startTransition(async () => {
      const res = await deleteMarketplaceUser(targetUser.id);
      if (res.success) {
        onUsersChange(users.filter((u) => u.id !== targetUser.id));
        if (viewingUserId === targetUser.id) {
          setViewingUserId(null);
          setViewingDetails(null);
        }
        setFeedback({
          type: "success",
          text: isVi
            ? `Đã xóa vĩnh viễn tài khoản ${targetUser.name}.`
            : `Permanently deleted ${targetUser.name}'s account.`,
        });
        onDataMutated?.();
      } else {
        setFeedback({
          type: "error",
          text:
            res.error ||
            (isVi ? "Không thể xóa tài khoản." : "Failed to delete user account."),
        });
      }
      setPendingAction(null);
      setActioningUserId(null);
    });
  };

  const requestSuspendToggle = (targetUser: MarketplaceUserSummary) => {
    const isSuspended = targetUser.status === "suspended" || targetUser.status === "disabled";
    setPendingAction({
      type: isSuspended ? "unsuspend" : "suspend",
      user: targetUser,
    });
  };

  const requestDeleteUser = (targetUser: MarketplaceUserSummary) => {
    setPendingAction({
      type: "delete",
      user: targetUser,
    });
  };

  const formatDate = (d: string | Date) => {
    try {
      return new Date(d).toLocaleDateString(isVi ? "vi-VN" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "";
    }
  };

  return (
    <div className="flex flex-col gap-5 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="bg-surface-soft/70 border border-border-light rounded-[24px] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="h-4.5 w-4.5 text-[#164e63]" />
            <h2 className="text-base sm:text-lg font-bold text-ink">
              {isVi
                ? "Quản lý Người bán & Người mua"
                : "Sellers & Buyers Management"}
            </h2>
          </div>
          <p className="text-xs text-text-secondary mt-1">
            {isVi
              ? "Xem chi tiết hồ sơ, sản phẩm và đơn hàng; tạm khóa (đình chỉ) hoặc xóa vĩnh viễn tài khoản người bán và người mua."
              : "Inspect seller and buyer profiles, listings, and order history; suspend or permanently delete accounts."}
          </p>
        </div>

        {/* Summary Chips */}
        <div className="flex flex-wrap gap-2">
          <span className="px-3 py-1.5 rounded-full bg-white border border-border-light text-xs font-bold text-ink">
            {isVi ? `Tổng: ${users.length}` : `Total: ${users.length}`}
          </span>
          <span className="px-3 py-1.5 rounded-full bg-sky-50 border border-sky-200 text-xs font-bold text-sky-800">
            {isVi ? `Người bán: ${sellersCount}` : `Sellers: ${sellersCount}`}
          </span>
          <span className="px-3 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-xs font-bold text-teal-800">
            {isVi ? `Người mua: ${buyersCount}` : `Buyers: ${buyersCount}`}
          </span>
          {suspendedCount > 0 && (
            <span className="px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
              {isVi ? `Đang tạm khóa: ${suspendedCount}` : `Suspended: ${suspendedCount}`}
            </span>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-xs font-semibold border ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-full hover:bg-black/5 cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-md">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isVi
                ? "Tìm theo tên, email, số điện thoại..."
                : "Search by name, email, phone, or address..."
            }
            className="search-pill w-full pl-11 text-xs focus:bg-white transition-all outline-none"
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Role Filter Pills */}
          <div className="inline-flex items-center bg-surface-soft p-1 rounded-full border border-border-light gap-0.5">
            {(["all", "seller", "buyer"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  roleFilter === r
                    ? "bg-[#164e63] text-white shadow-xs"
                    : "text-text-secondary hover:text-ink"
                }`}
              >
                {r === "all"
                  ? isVi
                    ? `Tất cả (${users.length})`
                    : `All (${users.length})`
                  : r === "seller"
                  ? isVi
                    ? `Người bán (${sellersCount})`
                    : `Sellers (${sellersCount})`
                  : isVi
                  ? `Người mua (${buyersCount})`
                  : `Buyers (${buyersCount})`}
              </button>
            ))}
          </div>

          {/* Status Filter Pills */}
          <div className="inline-flex items-center bg-surface-soft p-1 rounded-full border border-border-light gap-0.5">
            {(["all", "active", "suspended"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === st
                    ? "bg-ink text-white shadow-xs"
                    : "text-text-secondary hover:text-ink"
                }`}
              >
                {st === "all"
                  ? isVi
                    ? "Mọi trạng thái"
                    : "Any Status"
                  : st === "active"
                  ? isVi
                    ? "Hoạt động"
                    : "Active"
                  : isVi
                  ? "Tạm khóa"
                  : "Suspended"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Users Cards Grid */}
      {filteredUsers.length === 0 ? (
        <div className="p-12 text-center flex flex-col items-center gap-3 bg-white border-2 border-dashed border-border-light rounded-[32px]">
          <div className="h-12 w-12 rounded-full bg-surface-soft flex items-center justify-center text-text-secondary">
            <Users className="h-6 w-6 opacity-60" />
          </div>
          <h3 className="text-base font-bold text-ink">
            {isVi ? "Không tìm thấy tài khoản phù hợp" : "No Matching Accounts Found"}
          </h3>
          <p className="text-xs text-text-secondary max-w-sm">
            {isVi
              ? "Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc vai trò / trạng thái."
              : "Try adjusting your search query or role/status filters."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredUsers.map((u) => {
            const isSeller = u.role === "seller";
            const isSuspended = u.status === "suspended" || u.status === "disabled";
            const isBusy = actioningUserId === u.id && isPending;
            const showLogo = Boolean(u.logo) && !brokenLogos[u.id];

            return (
              <div
                key={u.id}
                className={`card-product rounded-[24px] p-5 sm:p-6 flex flex-col justify-between gap-4 border transition-all ${
                  isSuspended
                    ? "bg-amber-50/30 border-amber-200/90"
                    : "bg-white border-border-light shadow-sm"
                }`}
              >
                {/* Top Identity Row */}
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden border ${
                      isSeller
                        ? "bg-sky-50 text-sky-700 border-sky-200"
                        : "bg-teal-50 text-teal-700 border-teal-200"
                    }`}
                  >
                    {showLogo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={u.logo!}
                        alt={u.name}
                        className="h-full w-full object-cover"
                        onError={() =>
                          setBrokenLogos((prev) => ({ ...prev, [u.id]: true }))
                        }
                      />
                    ) : isSeller ? (
                      <ShoppingBag className="h-5 w-5" />
                    ) : (
                      <User className="h-5 w-5" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-sm sm:text-base font-bold text-ink truncate">
                        {u.name}
                      </h3>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wide ${
                          isSeller
                            ? "bg-sky-50 text-sky-800 border-sky-200"
                            : "bg-teal-50 text-teal-800 border-teal-200"
                        }`}
                      >
                        {isSeller
                          ? isVi
                            ? "Người bán"
                            : "Seller"
                          : isVi
                          ? "Người mua"
                          : "Buyer"}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          isSuspended
                            ? "bg-amber-100 text-amber-900 border-amber-300"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {isSuspended
                          ? isVi
                            ? "Đã tạm khóa"
                            : "Suspended"
                          : isVi
                          ? "Hoạt động"
                          : "Active"}
                      </span>
                    </div>

                    <div className="text-xs text-text-secondary mt-1.5 space-y-1">
                      <div className="flex items-center gap-1.5 truncate">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-text-secondary" />
                        <span className="font-medium text-ink truncate">{u.email}</span>
                      </div>
                      {u.phone && (
                        <div className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-text-secondary" />
                          <span>{u.phone}</span>
                        </div>
                      )}
                      {u.address && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-text-secondary" />
                          <span className="truncate">{u.address}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Activity Stats Strip */}
                <div className="grid grid-cols-2 gap-2.5 bg-surface-soft/80 border border-border-light rounded-2xl p-3 text-xs">
                  {isSeller ? (
                    <>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                          {isVi ? "Sản phẩm" : "Listings"}
                        </div>
                        <div className="font-bold text-ink mt-0.5">
                          {u.productCount}{" "}
                          <span className="text-[10px] font-medium text-text-secondary">
                            ({u.activeProductCount} {isVi ? "đang bán" : "active"})
                          </span>
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                          {isVi ? "Doanh số" : "Gross Sales"}
                        </div>
                        <div className="font-bold text-brand-primary mt-0.5">
                          ${(u.totalSalesVND / 25000).toFixed(2)} USD{" "}
                          <span className="text-[10px] font-medium text-text-secondary">
                            ({u.salesItemCount} {isVi ? "sp" : "items"})
                          </span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                          {isVi ? "Đơn đã đặt" : "Orders Placed"}
                        </div>
                        <div className="font-bold text-ink mt-0.5">{u.orderCount}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                          {isVi ? "Tổng chi tiêu" : "Total Spent"}
                        </div>
                        <div className="font-bold text-brand-primary mt-0.5">
                          ${u.totalSpentUSD.toFixed(2)} USD
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Actions Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-light">
                  <span className="text-[10px] text-text-secondary flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {isVi ? "Tham gia:" : "Joined:"} {formatDate(u.createdAt)}
                  </span>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleOpenView(u)}
                      disabled={isBusy}
                      className="px-3 py-1.5 rounded-full bg-surface-soft hover:bg-sky-50 text-ink hover:text-[#164e63] border border-border-light text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>{isVi ? "Xem" : "View"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => requestSuspendToggle(u)}
                      disabled={isBusy}
                      className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                        isSuspended
                          ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200"
                          : "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200"
                      }`}
                    >
                      {isBusy ? (
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      ) : isSuspended ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Ban className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {isSuspended
                          ? isVi
                            ? "Mở khóa"
                            : "Unsuspend"
                          : isVi
                          ? "Tạm khóa"
                          : "Suspend"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => requestDeleteUser(u)}
                      disabled={isBusy}
                      className="px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{isVi ? "Xóa" : "Delete"}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* View User Details Modal */}
      {viewingUserId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[4px] flex items-end md:items-center justify-center p-0 md:p-6 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-2xl rounded-t-[32px] md:rounded-[32px] max-h-[88vh] overflow-hidden flex flex-col shadow-2xl border border-border-light">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-border-light flex items-center justify-between gap-3 bg-surface-soft/50">
              <div className="flex items-center gap-2.5 min-w-0">
                {viewingDetails?.role === "seller" ? (
                  <ShoppingBag className="h-5 w-5 text-sky-700 shrink-0" />
                ) : (
                  <User className="h-5 w-5 text-teal-700 shrink-0" />
                )}
                <h3 className="text-base font-bold text-ink truncate">
                  {viewingDetails
                    ? viewingDetails.name
                    : isVi
                    ? "Chi tiết Tài khoản"
                    : "Account Details"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setViewingUserId(null);
                  setViewingDetails(null);
                }}
                className="p-2 rounded-full bg-white hover:bg-surface-soft border border-border-light text-ink cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-5">
              {isLoadingDetails ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-text-secondary text-xs">
                  <RefreshCw className="h-6 w-6 animate-spin text-brand-primary" />
                  <span>{isVi ? "Đang tải thông tin..." : "Loading account details..."}</span>
                </div>
              ) : detailsError ? (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{detailsError}</span>
                </div>
              ) : viewingDetails ? (
                <>
                  {/* Profile Info Summary */}
                  <div className="bg-surface-soft/60 border border-border-light rounded-2xl p-4 flex flex-col gap-2.5 text-xs">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase ${
                          viewingDetails.role === "seller"
                            ? "bg-sky-50 text-sky-800 border-sky-200"
                            : "bg-teal-50 text-teal-800 border-teal-200"
                        }`}
                      >
                        {viewingDetails.role === "seller"
                          ? isVi
                            ? "Người bán"
                            : "Seller"
                          : isVi
                          ? "Người mua"
                          : "Buyer"}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          viewingDetails.status === "suspended" ||
                          viewingDetails.status === "disabled"
                            ? "bg-amber-100 text-amber-900 border-amber-300"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {viewingDetails.status === "suspended" ||
                        viewingDetails.status === "disabled"
                          ? isVi
                            ? "Đã tạm khóa"
                            : "Suspended"
                          : isVi
                          ? "Hoạt động"
                          : "Active"}
                      </span>
                      <span className="text-[11px] text-text-secondary ml-auto">
                        {isVi ? "Tham gia:" : "Joined:"} {formatDate(viewingDetails.createdAt)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-text-secondary shrink-0" />
                        <span className="font-semibold text-ink break-all">
                          {viewingDetails.email}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-text-secondary shrink-0" />
                        <span className="text-ink">
                          {viewingDetails.phone || (isVi ? "Chưa cập nhật" : "Not provided")}
                        </span>
                      </div>
                      <div className="sm:col-span-2 flex items-start gap-2">
                        <MapPin className="h-3.5 w-3.5 text-text-secondary shrink-0 mt-0.5" />
                        <span className="text-ink">
                          {viewingDetails.address || (isVi ? "Chưa cập nhật" : "Not provided")}
                        </span>
                      </div>
                    </div>

                    {viewingDetails.role === "seller" && viewingDetails.bankAccountNumber && (
                      <div className="mt-1 pt-2.5 border-t border-border-light flex items-center gap-2 text-emerald-900">
                        <Landmark className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span className="font-semibold">
                          {viewingDetails.bankName || "VN Bank"} •{" "}
                          {viewingDetails.bankAccountNumber} (
                          {viewingDetails.bankAccountName || viewingDetails.name})
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Seller Listings Section */}
                  {viewingDetails.role === "seller" && (
                    <div className="flex flex-col gap-2.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                        <Package className="h-3.5 w-3.5 text-brand-primary" />
                        {isVi
                          ? `Sản phẩm đã đăng (${viewingDetails.products.length})`
                          : `Product Listings (${viewingDetails.products.length})`}
                      </h4>
                      {viewingDetails.products.length === 0 ? (
                        <p className="text-xs text-text-secondary italic">
                          {isVi ? "Chưa có sản phẩm nào." : "No products listed yet."}
                        </p>
                      ) : (
                        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                          {viewingDetails.products.map((p: any) => {
                            let thumb = "/file.svg";
                            try {
                              const arr = JSON.parse(p.images);
                              if (Array.isArray(arr) && arr[0]) thumb = arr[0];
                            } catch {}
                            return (
                              <div
                                key={p.id}
                                className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-border-light text-xs"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={thumb}
                                  alt={p.name}
                                  className="h-11 w-11 rounded-xl object-cover bg-surface-soft border border-border-light shrink-0"
                                  onError={(e) => {
                                    e.currentTarget.src = "/file.svg";
                                  }}
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="font-bold text-ink truncate">
                                    {translateProductName(p.name, lang)}
                                  </div>
                                  <div className="text-[10px] text-text-secondary flex items-center gap-2 flex-wrap mt-0.5">
                                    <span>{translateCategory(p.category, lang)}</span>
                                    <span>•</span>
                                    <span className="inline-flex items-center gap-0.5">
                                      <Scale className="h-2.5 w-2.5" />
                                      {formatProductWeight(p.weight || 0.5, p.weightUnit)}
                                    </span>
                                    <span>•</span>
                                    <span>
                                      {isVi ? "Kho:" : "Stock:"} {p.inventory}
                                    </span>
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="font-bold text-brand-primary">
                                    {formatProductBasePrice(p.basePrice, p.priceCurrency)}
                                  </div>
                                  <span
                                    className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                                      p.status === "active"
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        : "bg-surface-soft text-text-secondary border-border-light"
                                    }`}
                                  >
                                    {p.status}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Orders History Section */}
                  <div className="flex flex-col gap-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                      <DollarSign className="h-3.5 w-3.5 text-brand-primary" />
                      {viewingDetails.role === "seller"
                        ? isVi
                          ? `Đơn hàng liên quan (${viewingDetails.sellerOrders.length})`
                          : `Seller Orders (${viewingDetails.sellerOrders.length})`
                        : isVi
                        ? `Lịch sử đơn mua (${viewingDetails.buyerOrders.length})`
                        : `Order History (${viewingDetails.buyerOrders.length})`}
                    </h4>

                    {viewingDetails.role === "seller" ? (
                      viewingDetails.sellerOrders.length === 0 ? (
                        <p className="text-xs text-text-secondary italic">
                          {isVi ? "Chưa có đơn hàng nào." : "No orders for this seller yet."}
                        </p>
                      ) : (
                        <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                          {viewingDetails.sellerOrders.map((o: any) => (
                            <div
                              key={o.id}
                              className="p-3 rounded-2xl bg-surface-soft/50 border border-border-light flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-mono text-[10px] text-text-secondary">
                                  #{o.id.slice(0, 8).toUpperCase()} • {formatDate(o.createdAt)}
                                </div>
                                <div className="font-semibold text-ink truncate">
                                  {o.buyerName} ({o.itemCount} {isVi ? "sp" : "items"})
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="font-bold text-ink">
                                  ${(o.sellerTotalVND / 25000).toFixed(2)} USD
                                </div>
                                <span className="text-[10px] text-text-secondary">
                                  {translateOrderStatus(o.status, lang)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )
                    ) : viewingDetails.buyerOrders.length === 0 ? (
                      <p className="text-xs text-text-secondary italic">
                        {isVi ? "Chưa đặt đơn hàng nào." : "No orders placed yet."}
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                        {viewingDetails.buyerOrders.map((o: any) => (
                          <div
                            key={o.id}
                            className="p-3 rounded-2xl bg-surface-soft/50 border border-border-light flex flex-col gap-1 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] text-text-secondary">
                                #{o.id.slice(0, 8).toUpperCase()} • {formatDate(o.createdAt)}
                              </span>
                              <span className="font-bold text-brand-primary">
                                ${Number(o.totalPaid || 0).toFixed(2)} USD
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-ink truncate">
                                {o.items
                                  .map((i: any) => `${i.productName} ×${i.quantity}`)
                                  .join(", ")}
                              </span>
                              <span className="text-[10px] font-semibold text-text-secondary shrink-0">
                                {translateOrderStatus(o.status, lang)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>

            {/* Modal Footer Quick Actions */}
            {viewingDetails && (
              <div className="px-6 py-4 border-t border-border-light bg-surface-soft/40 flex flex-wrap items-center justify-between gap-2">
                {(() => {
                  const summaryUser = users.find((u) => u.id === viewingDetails.id);
                  if (!summaryUser) return null;
                  const isSuspended =
                    summaryUser.status === "suspended" || summaryUser.status === "disabled";
                  const isBusy = actioningUserId === summaryUser.id && isPending;

                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => requestSuspendToggle(summaryUser)}
                        disabled={isBusy}
                        className={`px-4 py-2 rounded-full border text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                          isSuspended
                            ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200"
                            : "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200"
                        }`}
                      >
                        {isSuspended ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Ban className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isSuspended
                            ? isVi
                              ? "Mở khóa tài khoản"
                              : "Unsuspend Account"
                            : isVi
                            ? "Tạm khóa tài khoản"
                            : "Suspend Account"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => requestDeleteUser(summaryUser)}
                        disabled={isBusy}
                        className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{isVi ? "Xóa tài khoản" : "Delete Account"}</span>
                      </button>
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Suspend, Unsuspend, and Delete */}
      <ConfirmDialog
        open={Boolean(pendingAction)}
        variant={
          pendingAction?.type === "delete"
            ? "danger"
            : pendingAction?.type === "suspend"
            ? "warning"
            : "success"
        }
        title={
          pendingAction?.type === "delete"
            ? isVi
              ? `Xóa tài khoản "${pendingAction.user.name}"?`
              : `Delete "${pendingAction.user.name}"?`
            : pendingAction?.type === "suspend"
            ? isVi
              ? `Tạm khóa tài khoản "${pendingAction.user.name}"?`
              : `Suspend "${pendingAction.user.name}"?`
            : pendingAction
            ? isVi
              ? `Mở khóa tài khoản "${pendingAction.user.name}"?`
              : `Unsuspend "${pendingAction.user.name}"?`
            : ""
        }
        description={
          pendingAction?.type === "delete"
            ? pendingAction.user.role === "seller"
              ? isVi
                ? `Tài khoản người bán (${pendingAction.user.email}) cùng toàn bộ ${pendingAction.user.productCount} sản phẩm và các mục đơn hàng liên quan sẽ bị xóa vĩnh viễn.`
                : `This seller account (${pendingAction.user.email}), all ${pendingAction.user.productCount} of their listings, and associated order items will be permanently removed.`
              : isVi
              ? `Tài khoản người mua (${pendingAction.user.email}) cùng ${pendingAction.user.orderCount} đơn hàng liên quan sẽ bị xóa vĩnh viễn.`
              : `This buyer account (${pendingAction.user.email}) and their ${pendingAction.user.orderCount} associated order(s) will be permanently removed.`
            : pendingAction?.type === "suspend"
            ? pendingAction.user.role === "seller"
              ? isVi
                ? `Người bán (${pendingAction.user.email}) sẽ bị đăng xuất ngay lập tức, không thể đăng nhập và toàn bộ sản phẩm của họ sẽ tạm ẩn khỏi sàn cho đến khi được mở khóa.`
                : `This seller (${pendingAction.user.email}) will be signed out immediately, blocked from signing in, and all of their listings will be hidden from buyers until unsuspended.`
              : isVi
              ? `Người mua (${pendingAction.user.email}) sẽ bị đăng xuất ngay lập tức và không thể đăng nhập hay đặt hàng cho đến khi được mở khóa.`
              : `This buyer (${pendingAction.user.email}) will be signed out immediately and blocked from signing in or placing orders until unsuspended.`
            : pendingAction
            ? isVi
              ? `Tài khoản (${pendingAction.user.email}) sẽ được khôi phục quyền truy cập và hoạt động bình thường trở lại.`
              : `Account (${pendingAction.user.email}) will regain access and become active again.`
            : ""
        }
        confirmLabel={
          pendingAction?.type === "delete"
            ? isVi
              ? "Xác nhận xóa"
              : "Yes, Delete"
            : pendingAction?.type === "suspend"
            ? isVi
              ? "Xác nhận tạm khóa"
              : "Yes, Suspend"
            : isVi
            ? "Xác nhận mở khóa"
            : "Yes, Unsuspend"
        }
        cancelLabel={isVi ? "Hủy" : "Cancel"}
        warningNote={
          isVi
            ? "Hành động này là vĩnh viễn và không thể hoàn tác."
            : "This action is permanent and cannot be undone."
        }
        isLoading={isPending}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          if (!pendingAction) return;
          if (pendingAction.type === "delete") {
            executeDeleteUser(pendingAction.user);
          } else {
            executeToggleSuspend(pendingAction.user);
          }
        }}
      />
    </div>
  );
}
