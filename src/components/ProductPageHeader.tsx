"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { usePortalLanguage } from "./LanguageSwitcher";

interface ProductPageHeaderProps {
  mode: "new" | "edit";
}

export default function ProductPageHeader({ mode }: ProductPageHeaderProps) {
  const { lang } = usePortalLanguage("seller");
  const isVi = lang === "vi";

  const title =
    mode === "edit"
      ? isVi
        ? "Chỉnh Sửa Sản Phẩm"
        : "Edit Product"
      : isVi
      ? "Đăng Sản Phẩm Mới"
      : "Add New Listing";

  const subtitle =
    mode === "edit"
      ? isVi
        ? "Cập nhật thông tin sản phẩm"
        : "Update your product listing details"
      : isVi
      ? "Tạo sản phẩm Việt Nam mới để bán toàn cầu"
      : "Create a new Vietnamese product listing";

  return (
    <header className="sticky top-0 z-30 bg-white/80 dark:bg-zinc-900/90 backdrop-blur-md border-b border-border-light dark:border-zinc-800 px-4 sm:px-6 lg:px-8 py-3.5">
      <div className="max-w-5xl mx-auto flex items-center gap-3">
        <Link
          href="/"
          className="p-2 text-text-secondary dark:text-slate-300 hover:text-text-primary dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors shrink-0"
          aria-label={isVi ? "Quay lại bảng điều khiển" : "Go back to dashboard"}
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-base sm:text-lg font-bold text-text-primary dark:text-white">{title}</h1>
          <p className="text-xs text-text-secondary dark:text-slate-300">{subtitle}</p>
        </div>
      </div>
    </header>
  );
}
