"use client";

import { useState, useEffect, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Trash2,
  Plus,
  Image as ImageIcon,
  AlertCircle,
  DollarSign,
  Calculator,
  RefreshCw,
  Camera,
  UploadCloud,
  Loader2,
  Star,
  Link as LinkIcon,
  CheckCircle2,
  Scale,
  Video,
} from "lucide-react";
import LanguageToggle, { usePortalLanguage, translateCategory } from "./LanguageSwitcher";
import {
  WEIGHT_UNITS,
  WEIGHT_UNIT_ORDER,
  MAX_PARCEL_WEIGHT_KG,
  toKilograms,
  fromKilograms,
  formatKg,
  normalizeWeightUnit,
  parseWeightInput,
  type WeightUnit,
} from "@/lib/weight";

interface ProductFormProps {
  initialProduct?: {
    id: string;
    name: string;
    description: string | null;
    details?: string | null;
    category: string;
    basePrice: number;
    priceCurrency?: string | null;
    weight?: number;
    weightUnit?: string | null;
    inventory: number;
    images: string; // JSON array string
    video?: string | null;
    status: string;
  };
  shippingFee: number;
  packagingFee: number;
  onSave: (data: any) => Promise<{ success: boolean; error?: string }>;
}

interface UploadingState {
  id: string;
  fileName: string;
  previewUrl: string;
  status: "uploading" | "success" | "error";
  errorMessage?: string;
}

export default function ProductForm({
  initialProduct,
  shippingFee,
  packagingFee,
  onSave,
}: ProductFormProps) {
  const router = useRouter();
  const { lang, setLang } = usePortalLanguage("seller");
  const isVi = lang === "vi";
  const [isPending, startTransition] = useTransition();

  // File input refs
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // Media limits & exchange rate constants
  const MAX_PHOTOS = 6;
  const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
  const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB
  const VND_TO_USD_RATE = 25000;

  // Form State
  const initialCurrency: "USD" | "VND" =
    initialProduct?.priceCurrency === "VND" ? "VND" : "USD";
  const initialWeightUnit: WeightUnit = normalizeWeightUnit(initialProduct?.weightUnit);

  const [name, setName] = useState(initialProduct?.name || "");
  const [description, setDescription] = useState(initialProduct?.description || "");
  const [details, setDetails] = useState(initialProduct?.details || "");
  const [category, setCategory] = useState(initialProduct?.category || "Crafts & Decor");
  const [priceCurrency, setPriceCurrency] = useState<"USD" | "VND">(initialCurrency);
  const [basePriceStr, setBasePriceStr] = useState(
    initialProduct
      ? initialCurrency === "VND"
        ? String(Math.round(initialProduct.basePrice))
        : String(Number((initialProduct.basePrice / VND_TO_USD_RATE).toFixed(2)))
      : ""
  );
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(initialWeightUnit);
  const [weightStr, setWeightStr] = useState(
    initialProduct && initialProduct.weight
      ? String(fromKilograms(initialProduct.weight, initialWeightUnit))
      : "0.5"
  );
  const [inventoryStr, setInventoryStr] = useState(
    initialProduct ? String(initialProduct.inventory) : "0"
  );
  const [status, setStatus] = useState(initialProduct?.status || "active");

  // Media State (max 6 photos + max 1 video)
  const [images, setImages] = useState<string[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingState[]>([]);
  const [video, setVideo] = useState<string>(initialProduct?.video || "");
  const [uploadingVideo, setUploadingVideo] = useState<{
    fileName: string;
    status: "uploading" | "error";
    errorMessage?: string;
  } | null>(null);
  const [videoError, setVideoError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [imageError, setImageError] = useState("");

  // Validation States
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");

  // Categories list
  const categories = [
    "Beauty & Personal Care",
    "Crafts & Decor",
    "Coffee & Tea",
    "Specialty Foods",
    "Apparel & Textiles",
    "Kitchen & Home",
    "Wellness & Lifestyle",
    "General",
  ];

  // Parse initial images if editing (strip placeholder so newly added photos become the cover)
  useEffect(() => {
    if (initialProduct?.images) {
      try {
        const parsed = JSON.parse(initialProduct.images);
        if (Array.isArray(parsed)) {
          setImages(parsed.filter((url) => typeof url === "string" && url.trim() !== "" && url !== "/file.svg"));
        }
      } catch (e) {
        console.error("Failed to parse images:", e);
      }
    }
  }, [initialProduct]);

  // Real-time Fee Calculations (shippingFee is rate per kg; DB stores basePrice in VND)
  const parsedPriceInput = parseFloat(basePriceStr);
  const basePriceVND =
    !isNaN(parsedPriceInput) && parsedPriceInput > 0
      ? priceCurrency === "USD"
        ? Math.round(parsedPriceInput * VND_TO_USD_RATE)
        : Math.round(parsedPriceInput)
      : 0;

  const parsedWeightNum = parseFloat(weightStr);
  const weightKg =
    !isNaN(parsedWeightNum) && parsedWeightNum > 0
      ? toKilograms(parsedWeightNum, weightUnit)
      : 0.5;
  const displayWeightKg = formatKg(weightKg);
  const calculatedShippingFee = Math.round(shippingFee * weightKg);
  const totalVND = basePriceVND > 0 ? basePriceVND + calculatedShippingFee + packagingFee : 0;

  const handleWeightUnitChange = (nextUnit: WeightUnit) => {
    if (nextUnit === weightUnit) return;
    setWeightUnit(nextUnit);
    if (errors.weight) {
      const newErrors = { ...errors };
      delete newErrors.weight;
      setErrors(newErrors);
    }
  };

  const handlePriceCurrencyChange = (nextCurrency: "USD" | "VND") => {
    if (nextCurrency === priceCurrency) return;
    const currentVal = parseFloat(basePriceStr);
    if (!isNaN(currentVal) && currentVal >= 0 && basePriceStr.trim() !== "") {
      if (nextCurrency === "VND") {
        setBasePriceStr(String(Math.round(currentVal * VND_TO_USD_RATE)));
      } else {
        setBasePriceStr(String(Number((currentVal / VND_TO_USD_RATE).toFixed(2))));
      }
    }
    setPriceCurrency(nextCurrency);
    if (errors.basePrice) {
      const newErrors = { ...errors };
      delete newErrors.basePrice;
      setErrors(newErrors);
    }
  };

  // Validation Logic
  const validateField = (field: string, value: string) => {
    const newErrors = { ...errors };

    if (field === "name") {
      if (!value.trim()) {
        newErrors.name = isVi ? "Vui lòng nhập tên sản phẩm." : "Product name is required.";
      } else {
        delete newErrors.name;
      }
    }

    if (field === "category") {
      if (!value.trim()) {
        newErrors.category = isVi ? "Vui lòng chọn danh mục ngành hàng." : "Category is required.";
      } else {
        delete newErrors.category;
      }
    }

    if (field === "description") {
      if (!value.trim()) {
        newErrors.description = isVi ? "Vui lòng nhập mô tả sản phẩm." : "Description is required.";
      } else {
        delete newErrors.description;
      }
    }

    if (field === "basePrice") {
      const parsed = parseFloat(value);
      if (value.trim() === "" || isNaN(parsed)) {
        newErrors.basePrice = isVi
          ? `Vui lòng nhập giá gốc hợp lệ (${priceCurrency}).`
          : `Please enter a valid base price in ${priceCurrency}.`;
      } else if (parsed < 0) {
        newErrors.basePrice = isVi ? "Giá không thể âm." : "Price cannot be negative.";
      } else {
        delete newErrors.basePrice;
      }
    }

    if (field === "weight") {
      const trimmed = value.trim();
      // If user typed a value with unit (e.g. "140 ml"), extract and sync the unit selector
      const withUnit = parseWeightInput(trimmed);
      if (withUnit.valid) {
        const cleanNum = String(Number(withUnit.value.toFixed(WEIGHT_UNITS[withUnit.unit].maxDecimals)));
        setWeightUnit(withUnit.unit);
        setWeightStr(cleanNum);
        delete newErrors.weight;
      } else {
        const isNumeric = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(trimmed);
        const parsed = isNumeric ? parseFloat(trimmed) : NaN;
        if (!trimmed || !isNumeric || isNaN(parsed)) {
          newErrors.weight = isVi
            ? `Vui lòng nhập số khối lượng hợp lệ (${WEIGHT_UNITS[weightUnit].shortLabel}).`
            : `Please enter a valid weight value in ${WEIGHT_UNITS[weightUnit].shortLabel}.`;
        } else if (parsed <= 0) {
          newErrors.weight = isVi
            ? "Khối lượng phải lớn hơn 0."
            : "Weight must be greater than 0.";
        } else {
          // Max parcel weight (50 kg) is validated on form submit after unit selection is finalized
          delete newErrors.weight;
        }
      }
    }

    if (field === "inventory") {
      const parsed = parseInt(value, 10);
      if (value === "" || isNaN(parsed)) {
        newErrors.inventory = "Please enter quantity.";
      } else if (parsed < 0) {
        newErrors.inventory = "Inventory cannot be negative.";
      } else {
        delete newErrors.inventory;
      }
    }

    setErrors(newErrors);
  };

  const handleInputChange = (
    field: string,
    value: string,
    setter: (val: string) => void
  ) => {
    setter(value);
    if (errors[field]) {
      const newErrors = { ...errors };
      delete newErrors[field];
      setErrors(newErrors);
    }
  };

  // Image Upload Logic (max 6 photos)
  const activePhotoUploads = uploadingFiles.filter((f) => f.status === "uploading").length;
  const isAtPhotoLimit = images.length + activePhotoUploads >= MAX_PHOTOS;
  const isAtVideoLimit = Boolean(video) || uploadingVideo?.status === "uploading";

  const uploadSingleFile = async (file: File) => {
    const tempId = Math.random().toString(36).substring(2, 9);
    const previewUrl = URL.createObjectURL(file);

    const uploadItem: UploadingState = {
      id: tempId,
      fileName: file.name,
      previewUrl,
      status: "uploading",
    };

    setUploadingFiles((prev) => [...prev, uploadItem]);
    setImageError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to upload image.");
      }

      // Append saved uploaded URL to images (dropping placeholder, capping at MAX_PHOTOS)
      setImages((prev) => [...prev.filter((url) => url !== "/file.svg"), data.url].slice(0, MAX_PHOTOS));

      // Remove from uploading queue
      setUploadingFiles((prev) => prev.filter((item) => item.id !== tempId));
    } catch (err: any) {
      setUploadingFiles((prev) =>
        prev.map((item) =>
          item.id === tempId
            ? { ...item, status: "error", errorMessage: err.message || "Upload failed" }
            : item
        )
      );
    }
  };

  const uploadVideoFile = async (file: File) => {
    if (video || uploadingVideo?.status === "uploading") {
      setVideoError(
        isVi
          ? "Chỉ được tải lên tối đa 1 video sản phẩm. Hãy xóa video hiện tại trước."
          : "Maximum 1 product video allowed. Remove the current video to upload a new one."
      );
      return;
    }

    const isValidVideo =
      file.type.startsWith("video/") || /\.(mp4|webm|mov|m4v)$/i.test(file.name);
    if (!isValidVideo) {
      setVideoError(
        isVi
          ? "Vui lòng chọn tệp video hợp lệ (MP4, WebM, MOV)."
          : "Please select a valid video file (MP4, WebM, MOV)."
      );
      return;
    }

    if (file.size > MAX_VIDEO_SIZE) {
      setVideoError(
        isVi
          ? `"${file.name}" vượt quá giới hạn 50MB.`
          : `"${file.name}" exceeds the 50MB limit.`
      );
      return;
    }

    setVideoError("");
    setUploadingVideo({ fileName: file.name, status: "uploading" });

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to upload video.");
      }

      setVideo(data.url);
      setUploadingVideo(null);
    } catch (err: any) {
      setUploadingVideo({
        fileName: file.name,
        status: "error",
        errorMessage: err.message || "Video upload failed",
      });
    }
  };

  const handleVideoSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    if (files.length > 1) {
      setVideoError(
        isVi
          ? "Chỉ hỗ trợ tối đa 1 video cho mỗi sản phẩm."
          : "Only 1 video is allowed per product. Uploading the first file."
      );
    }

    await uploadVideoFile(files[0]);

    if (videoInputRef.current) videoInputRef.current.value = "";
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    const validImageFiles = files.filter(
      (f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|avif)$/i.test(f.name)
    );
    const validVideoFiles = files.filter(
      (f) => f.type.startsWith("video/") || /\.(mp4|webm|mov|m4v)$/i.test(f.name)
    );

    if (validImageFiles.length === 0 && validVideoFiles.length === 0) {
      setImageError(
        isVi
          ? "Vui lòng chọn ảnh (JPG, PNG, WebP) hoặc video (MP4, WebM, MOV)."
          : "Please select valid image files (JPG, PNG, WebP) or video (MP4, WebM, MOV)."
      );
      return;
    }

    if (validImageFiles.length > 0) {
      const remainingSlots = MAX_PHOTOS - (images.length + activePhotoUploads);
      if (remainingSlots <= 0) {
        setImageError(
          isVi
            ? `Đã đạt tối đa ${MAX_PHOTOS} ảnh sản phẩm.`
            : `Maximum ${MAX_PHOTOS} product photos allowed.`
        );
      } else {
        const filesToUpload = validImageFiles.slice(0, remainingSlots);
        if (validImageFiles.length > remainingSlots) {
          setImageError(
            isVi
              ? `Chỉ hỗ trợ tối đa ${MAX_PHOTOS} ảnh. Đã bỏ qua các ảnh vượt quá giới hạn.`
              : `Maximum ${MAX_PHOTOS} photos allowed. Extra photos were skipped.`
          );
        }

        for (const file of filesToUpload) {
          if (file.size > MAX_IMAGE_SIZE) {
            setImageError(
              isVi
                ? `"${file.name}" vượt quá giới hạn 10MB.`
                : `"${file.name}" exceeds the 10MB limit.`
            );
            continue;
          }
          await uploadSingleFile(file);
        }
      }
    }

    if (validVideoFiles.length > 0) {
      if (validVideoFiles.length > 1) {
        setVideoError(
          isVi
            ? "Chỉ được tải lên tối đa 1 video cho mỗi sản phẩm."
            : "Maximum 1 video allowed per product."
        );
      }
      await uploadVideoFile(validVideoFiles[0]);
    }

    // Reset inputs
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (galleryInputRef.current) galleryInputRef.current.value = "";
  };

  // Drag & Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      await handleFilesSelected(e.dataTransfer.files);
    }
  };

  const isValidImageUrl = (url: string) =>
    url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/");

  // Manual URL Add
  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (images.length >= MAX_PHOTOS) {
      setImageError(
        isVi
          ? `Đã đạt tối đa ${MAX_PHOTOS} ảnh sản phẩm.`
          : `Maximum ${MAX_PHOTOS} product photos allowed.`
      );
      return;
    }
    if (!isValidImageUrl(trimmed)) {
      setImageError("Please enter a valid URL starting with https://, http://, or /api/uploads/");
      return;
    }

    setImages((prev) => [...prev.filter((url) => url !== "/file.svg"), trimmed].slice(0, MAX_PHOTOS));
    setNewImageUrl("");
    setImageError("");
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setImages(images.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSetCoverImage = (indexToCover: number) => {
    if (indexToCover === 0) return;
    const updated = [...images];
    const [selected] = updated.splice(indexToCover, 1);
    updated.unshift(selected);
    setImages(updated);
  };

  const handleDismissUploadError = (id: string) => {
    setUploadingFiles((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      uploadingFiles.some((f) => f.status === "uploading") ||
      uploadingVideo?.status === "uploading"
    ) {
      setSubmitError(
        isVi
          ? "Vui lòng đợi hình ảnh/video tải lên hoàn tất trước khi lưu."
          : "Please wait for media uploads to finish before saving."
      );
      return;
    }

    // Trigger validation on all fields
    const newErrors: Record<string, string> = {};
    if (!name.trim()) {
      newErrors.name = isVi ? "Vui lòng nhập tên sản phẩm." : "Product name is required.";
    }
    if (!category.trim()) {
      newErrors.category = isVi ? "Vui lòng chọn danh mục ngành hàng." : "Category is required.";
    }
    if (!description.trim()) {
      newErrors.description = isVi ? "Vui lòng nhập mô tả sản phẩm." : "Description is required.";
    }

    const parsedPrice = parseFloat(basePriceStr);
    if (basePriceStr.trim() === "" || isNaN(parsedPrice)) {
      newErrors.basePrice = isVi
        ? `Vui lòng nhập giá gốc hợp lệ (${priceCurrency}).`
        : `Please enter a valid base price in ${priceCurrency}.`;
    } else if (parsedPrice < 0) {
      newErrors.basePrice = isVi ? "Giá không thể âm." : "Price cannot be negative.";
    }

    const parsedInventory = parseInt(inventoryStr, 10);
    if (inventoryStr === "" || isNaN(parsedInventory)) {
      newErrors.inventory = isVi ? "Vui lòng nhập số lượng." : "Please enter quantity.";
    } else if (parsedInventory < 0) {
      newErrors.inventory = isVi ? "Tồn kho không thể âm." : "Inventory cannot be negative.";
    }

    const trimmedWeight = weightStr.trim();
    const weightWithUnit = parseWeightInput(trimmedWeight);
    let finalWeightKg = NaN;
    let finalWeightUnit: WeightUnit = weightUnit;
    if (weightWithUnit.valid) {
      finalWeightKg = weightWithUnit.kg;
      finalWeightUnit = weightWithUnit.unit;
      const cleanNum = String(
        Number(weightWithUnit.value.toFixed(WEIGHT_UNITS[weightWithUnit.unit].maxDecimals))
      );
      setWeightUnit(weightWithUnit.unit);
      setWeightStr(cleanNum);
    } else {
      const isNumeric = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(trimmedWeight);
      const parsedWeight = isNumeric ? parseFloat(trimmedWeight) : NaN;
      const kg = !isNaN(parsedWeight) ? toKilograms(parsedWeight, weightUnit) : NaN;
      if (!trimmedWeight || !isNumeric || isNaN(parsedWeight)) {
        newErrors.weight = isVi
          ? `Vui lòng nhập số khối lượng hợp lệ (${WEIGHT_UNITS[weightUnit].shortLabel}).`
          : `Please enter a valid weight value in ${WEIGHT_UNITS[weightUnit].shortLabel}.`;
      } else if (parsedWeight <= 0) {
        newErrors.weight = isVi
          ? "Khối lượng phải lớn hơn 0."
          : "Weight must be greater than 0.";
      } else if (kg > MAX_PARCEL_WEIGHT_KG) {
        newErrors.weight = isVi
          ? `Khối lượng tối đa mỗi kiện là ${MAX_PARCEL_WEIGHT_KG} kg.`
          : `Max single parcel weight is ${MAX_PARCEL_WEIGHT_KG} kg.`;
      } else {
        finalWeightKg = kg;
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      const firstErrorKey = Object.keys(newErrors)[0];
      const element = document.getElementById(firstErrorKey);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
        element.focus();
      }
      return;
    }

    if (isNaN(finalWeightKg) || finalWeightKg <= 0) return;

    setSubmitError("");

    startTransition(async () => {
      const trimmedPendingUrl = newImageUrl.trim();
      const mergedImages = [
        ...images.filter((url) => url && url !== "/file.svg"),
        ...(trimmedPendingUrl && isValidImageUrl(trimmedPendingUrl) ? [trimmedPendingUrl] : []),
      ].slice(0, MAX_PHOTOS);
      // Use placeholder if no images added
      const finalImages = mergedImages.length > 0 ? mergedImages : ["/file.svg"];

      const savedBasePriceVND =
        priceCurrency === "USD"
          ? Math.round(parsedPrice * VND_TO_USD_RATE)
          : Math.round(parsedPrice);

      const payload = {
        name,
        description,
        details,
        category,
        basePrice: savedBasePriceVND,
        priceCurrency,
        weight: finalWeightKg,
        weightUnit: finalWeightUnit,
        inventory: parseInt(inventoryStr, 10),
        images: finalImages,
        video: video || null,
        status,
      };

      const result = await onSave(payload);
      if (result.success) {
        router.push("/");
        router.refresh();
      } else {
        setSubmitError(result.error || "An error occurred while saving the product.");
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-5xl mx-auto pb-20 md:pb-8 px-4 sm:px-6 lg:px-8 flex flex-col gap-6 text-text-primary"
    >
      {/* Top Language Bar inside Seller Listing Form */}
      <div className="flex items-center justify-between bg-white border border-border-light rounded-2xl px-4 py-2.5 shadow-xs">
        <span className="text-xs font-bold text-ink">
          {initialProduct
            ? isVi
              ? "Chỉnh sửa thông tin sản phẩm"
              : "Edit Product Listing"
            : isVi
            ? "Đăng bán sản phẩm Việt Nam mới"
            : "Create New Vietnamese Product Listing"}
        </span>
        <LanguageToggle lang={lang} onChange={setLang} />
      </div>

      {submitError && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-600 text-sm">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span className="font-semibold">{submitError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left Column: Media & Listing Status (Desktop: col-span-5) */}
        <div className="md:col-span-5 flex flex-col gap-6 order-2 md:order-1">
          {/* Enhanced Image & Video Management Section (Max 6 Photos + 1 Video) */}
          <div className="card-product rounded-[28px] p-6 bg-white border border-border-light shadow-sm flex flex-col gap-4">
            <div className="flex justify-between items-center border-b border-border-light pb-3">
              <label className="text-sm font-bold text-ink">
                {isVi ? "Hình ảnh & Video sản phẩm" : "Product Media"}{" "}
                <span className="text-xs text-text-secondary font-normal">
                  ({images.length}/{MAX_PHOTOS} {isVi ? "ảnh" : "photos"} • {video ? 1 : 0}/1 video)
                </span>
              </label>
              <button
                type="button"
                onClick={() => setShowUrlInput(!showUrlInput)}
                className="text-xs font-semibold text-brand-primary flex items-center gap-1 hover:underline cursor-pointer shrink-0"
              >
                <LinkIcon className="h-3.5 w-3.5" />
                {showUrlInput ? (isVi ? "Ẩn URL" : "Hide URL") : isVi ? "URL ảnh" : "Image URL"}
              </button>
            </div>

            {/* Hidden Camera, Gallery & Video File Inputs */}
            <input
              type="file"
              ref={cameraInputRef}
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFilesSelected(e.target.files)}
            />
            <input
              type="file"
              ref={galleryInputRef}
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              multiple
              className="hidden"
              onChange={(e) => handleFilesSelected(e.target.files)}
            />
            <input
              type="file"
              ref={videoInputRef}
              accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
              className="hidden"
              onChange={(e) => handleVideoSelected(e.target.files)}
            />

            {/* Upload Action Cards (Take Photo, Upload Photos, Upload Video) */}
            <div className="grid grid-cols-3 gap-2.5">
              {/* Direct Camera Button */}
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={isPending || isAtPhotoLimit}
                className="flex flex-col items-center justify-center p-3 rounded-2xl border border-border-light bg-surface-soft hover:bg-zinc-200/60 transition-all text-ink cursor-pointer active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="p-2 bg-brand-primary text-white rounded-full mb-1.5 shadow-sm">
                  <Camera className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-bold text-center">{isVi ? "Chụp ảnh" : "Take Photo"}</span>
                <span className="text-[10px] text-text-secondary font-medium">
                  {images.length}/{MAX_PHOTOS}
                </span>
              </button>

              {/* Device Gallery / Photo Picker */}
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={isPending || isAtPhotoLimit}
                className="flex flex-col items-center justify-center p-3 rounded-2xl border border-border-light bg-surface-soft hover:bg-zinc-200/60 transition-all text-ink cursor-pointer active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="p-2 bg-ink text-white rounded-full mb-1.5 shadow-sm">
                  <UploadCloud className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-bold text-center">{isVi ? "Tải ảnh lên" : "Upload Photos"}</span>
                <span className="text-[10px] text-text-secondary font-medium">
                  {isVi ? `Tối đa ${MAX_PHOTOS} ảnh` : `Max ${MAX_PHOTOS}`}
                </span>
              </button>

              {/* Product Video Picker (Max 1) */}
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                disabled={isPending || isAtVideoLimit}
                className="flex flex-col items-center justify-center p-3 rounded-2xl border border-border-light bg-surface-soft hover:bg-zinc-200/60 transition-all text-ink cursor-pointer active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="p-2 bg-sky-700 text-white rounded-full mb-1.5 shadow-sm">
                  <Video className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-bold text-center">{isVi ? "Tải video" : "Upload Video"}</span>
                <span className="text-[10px] text-text-secondary font-medium">
                  {video ? "1/1" : isVi ? "Tối đa 1" : "Max 1"}
                </span>
              </button>
            </div>

            {/* Drag & Drop Dropzone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => {
                if (!isAtPhotoLimit) {
                  galleryInputRef.current?.click();
                } else if (!isAtVideoLimit) {
                  videoInputRef.current?.click();
                }
              }}
              className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all ${
                isDragging
                  ? "border-brand-primary bg-brand-primary/5"
                  : "border-border-light hover:border-zinc-400 bg-surface-soft/40"
              }`}
            >
              <p className="text-xs text-text-secondary">
                {isVi
                  ? `Kéo thả tối đa ${MAX_PHOTOS} ảnh (10MB/ảnh) và 1 video MP4/WebM/MOV (50MB).`
                  : `Drag & drop up to ${MAX_PHOTOS} photos (10MB each) and 1 video (MP4/WebM/MOV, max 50MB).`}
              </p>
            </div>

            {/* Fallback Manual URL Input Toggle */}
            {showUrlInput && (
              <div className="flex gap-2 animate-in fade-in duration-150">
                <div className="relative flex-1">
                  <input
                    type="text"
                    inputMode="url"
                    value={newImageUrl}
                    onChange={(e) => {
                      setNewImageUrl(e.target.value);
                      setImageError("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                    className={`input-primary w-full pl-11 text-xs min-h-[44px] rounded-xl ${imageError ? "border-red-500" : ""}`}
                    placeholder="Paste Image URL (https://...)"
                    disabled={isPending}
                  />
                  <ImageIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
                </div>
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="btn-primary min-w-[44px] px-3 flex items-center justify-center shrink-0 rounded-xl"
                  disabled={isPending}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Image Error Alert */}
            {imageError && (
              <span className="text-xs font-semibold text-red-500 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" />
                {imageError}
              </span>
            )}

            {/* Active Uploading Spinners */}
            {uploadingFiles.length > 0 && (
              <div className="space-y-2 mt-1">
                {uploadingFiles.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-3 bg-surface-soft border border-border-light rounded-xl"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewUrl}
                      alt={item.fileName}
                      className="w-10 h-10 object-cover rounded-lg border border-border-light shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-ink truncate">{item.fileName}</p>
                      {item.status === "uploading" ? (
                        <span className="text-[10px] text-brand-primary flex items-center gap-1 font-semibold">
                          <Loader2 className="h-3 w-3 animate-spin" /> Uploading to server...
                        </span>
                      ) : (
                        <span className="text-[10px] text-red-500 font-medium">
                          {item.errorMessage || "Upload failed"}
                        </span>
                      )}
                    </div>
                    {item.status === "error" && (
                      <button
                        type="button"
                        onClick={() => handleDismissUploadError(item.id)}
                        className="text-xs text-red-500 hover:text-red-700 px-2 py-1 cursor-pointer"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Image Grid with Cover Badge and Reorder Actions */}
            {images.length > 0 ? (
              <div className="grid grid-cols-3 gap-2.5 mt-2">
                {images.map((url, idx) => {
                  const isCover = idx === 0;
                  return (
                    <div
                      key={idx}
                      className={`relative aspect-square border rounded-2xl overflow-hidden group bg-surface-soft ${
                        isCover ? "border-brand-primary ring-2 ring-brand-primary/30" : "border-border-light"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Product photo ${idx + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = "/file.svg";
                        }}
                      />

                      {/* Cover Badge */}
                      {isCover && (
                        <div className="absolute top-1.5 left-1.5 bg-brand-primary text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-0.5">
                          <Star className="h-2.5 w-2.5 fill-current" /> {isVi ? "Ảnh bìa" : "Cover"}
                        </div>
                      )}

                      {/* Actions Overlay */}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-1">
                        {!isCover && (
                          <button
                            type="button"
                            onClick={() => handleSetCoverImage(idx)}
                            className="p-1.5 bg-white hover:bg-white text-ink rounded-full text-xs shadow-md transition-transform hover:scale-105 cursor-pointer"
                            title={isVi ? "Đặt làm ảnh bìa" : "Set as Cover photo"}
                          >
                            <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full text-xs shadow-md transition-transform hover:scale-105 cursor-pointer"
                          title={isVi ? "Xóa ảnh" : "Delete photo"}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center p-6 border border-dashed border-border-light rounded-2xl text-text-secondary text-xs bg-surface-soft/40">
                {isVi
                  ? "Chưa có hình ảnh nào. Hãy dùng nút Chụp ảnh hoặc Tải ảnh lên ở trên."
                  : "No product photos added yet. Use the camera or upload buttons above."}
              </div>
            )}

            {/* Product Video Section (Max 1) */}
            <div className="border-t border-border-light pt-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                  <Video className="h-3.5 w-3.5 text-brand-primary" />
                  {isVi ? "Video sản phẩm" : "Product Video"}{" "}
                  <span className="text-[11px] font-normal text-text-secondary">
                    ({video ? 1 : 0}/1)
                  </span>
                </span>
                {video && (
                  <button
                    type="button"
                    onClick={() => {
                      setVideo("");
                      setVideoError("");
                    }}
                    disabled={isPending}
                    className="text-[11px] font-semibold text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    {isVi ? "Xóa video" : "Remove video"}
                  </button>
                )}
              </div>

              {videoError && (
                <span className="text-xs font-semibold text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {videoError}
                </span>
              )}

              {uploadingVideo && (
                <div className="flex items-center gap-3 p-3 bg-surface-soft border border-border-light rounded-xl">
                  <div className="w-10 h-10 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                    <Video className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-ink truncate">{uploadingVideo.fileName}</p>
                    {uploadingVideo.status === "uploading" ? (
                      <span className="text-[10px] text-brand-primary flex items-center gap-1 font-semibold">
                        <Loader2 className="h-3 w-3 animate-spin" />{" "}
                        {isVi ? "Đang tải video lên..." : "Uploading video..."}
                      </span>
                    ) : (
                      <span className="text-[10px] text-red-500 font-medium">
                        {uploadingVideo.errorMessage || "Video upload failed"}
                      </span>
                    )}
                  </div>
                  {uploadingVideo.status === "error" && (
                    <button
                      type="button"
                      onClick={() => setUploadingVideo(null)}
                      className="text-xs text-red-500 hover:text-red-700 px-2 py-1 cursor-pointer"
                    >
                      {isVi ? "Đóng" : "Dismiss"}
                    </button>
                  )}
                </div>
              )}

              {video ? (
                <div className="rounded-2xl overflow-hidden border border-border-light bg-black">
                  <video
                    src={video}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full max-h-56 object-contain"
                  />
                </div>
              ) : (
                !uploadingVideo && (
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    disabled={isPending}
                    className="w-full py-3 px-4 border border-dashed border-border-light hover:border-brand-primary rounded-2xl text-xs text-text-secondary hover:text-brand-primary bg-surface-soft/40 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Video className="h-4 w-4" />
                    <span>
                      {isVi
                        ? "Thêm 1 video giới thiệu sản phẩm (MP4, WebM, MOV • Tối đa 50MB)"
                        : "Add 1 product video (MP4, WebM, MOV • Max 50MB)"}
                    </span>
                  </button>
                )
              )}
            </div>
          </div>

          {/* Listing Status Card */}
          <div className="card-product rounded-[28px] p-6 bg-white border border-border-light shadow-sm flex flex-col gap-3.5">
            <label className="text-sm font-bold text-ink">
              {isVi ? "Trạng thái hiển thị" : "Listing Status"}
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-ink">
                <input
                  type="radio"
                  name="status"
                  value="active"
                  checked={status === "active"}
                  onChange={() => setStatus("active")}
                  className="h-4 w-4 accent-brand-primary cursor-pointer"
                  disabled={isPending}
                />
                <span>{isVi ? "Đang bán (Hiển thị trên sàn)" : "Active (Ready for Sale)"}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-text-secondary">
                <input
                  type="radio"
                  name="status"
                  value="draft"
                  checked={status === "draft"}
                  onChange={() => setStatus("draft")}
                  className="h-4 w-4 accent-brand-primary cursor-pointer"
                  disabled={isPending}
                />
                <span>{isVi ? "Bản nháp (Tạm ẩn)" : "Draft"}</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Details & Pricing (Desktop: col-span-7) */}
        <div className="md:col-span-7 flex flex-col gap-5 order-1 md:order-2 card-product rounded-[28px] p-6 sm:p-8 bg-white border border-border-light shadow-sm">
          {/* Product Name */}
          <div className="flex flex-col gap-2">
            <label htmlFor="name" className="text-xs font-bold text-ink">
              {isVi ? "Tên sản phẩm" : "Product Name"} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={name}
              onChange={(e) => handleInputChange("name", e.target.value, setName)}
              onBlur={() => validateField("name", name)}
              className={`input-primary w-full text-xs min-h-[46px] rounded-xl ${errors.name ? "border-red-500" : ""}`}
              placeholder={
                isVi
                  ? "VD: Cà phê Đặc sản Buôn Ma Thuột, Bộ ấm trà gốm Bát Tràng..."
                  : "e.g. Buon Ma Thuot Highland Coffee, Bat Trang Ceramic Set..."
              }
              disabled={isPending}
              required
            />
            {errors.name && (
              <span className="text-xs font-semibold text-red-500 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" />
                {errors.name}
              </span>
            )}
          </div>

          {/* Category Selection */}
          <div className="flex flex-col gap-2">
            <label htmlFor="category" className="text-xs font-bold text-ink">
              {isVi ? "Danh mục ngành hàng" : "Category"} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <select
                id="category"
                name="category"
                value={category}
                onChange={(e) => handleInputChange("category", e.target.value, setCategory)}
                onBlur={() => validateField("category", category)}
                className={`input-primary w-full pr-10 text-xs min-h-[46px] rounded-xl cursor-pointer ${errors.category ? "border-red-500" : ""}`}
                disabled={isPending}
                required
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {translateCategory(cat, lang)}
                  </option>
                ))}
              </select>
            </div>
            {errors.category && (
              <span className="text-xs font-semibold text-red-500 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" />
                {errors.category}
              </span>
            )}
          </div>

          {/* Description */}
          <div className="flex flex-col gap-2">
            <label htmlFor="description" className="text-xs font-bold text-ink">
              {isVi ? "Mô tả sản phẩm" : "Description"} <span className="text-red-500">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              value={description}
              onChange={(e) => handleInputChange("description", e.target.value, setDescription)}
              onBlur={() => validateField("description", description)}
              className={`input-primary w-full min-h-[120px] py-3 rounded-xl resize-y text-xs ${errors.description ? "border-red-500" : ""}`}
              placeholder={
                isVi
                  ? "Mô tả chất liệu, thành phần, nguồn gốc làng nghề Việt Nam, quy cách đóng gói..."
                  : "Describe the product details, ingredients or materials, Vietnamese origin story..."
              }
              disabled={isPending}
              required
            />
            {errors.description && (
              <span className="text-xs font-semibold text-red-500 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" />
                {errors.description}
              </span>
            )}
          </div>

          {/* Product Details */}
          <div className="flex flex-col gap-2">
            <label htmlFor="details" className="text-xs font-bold text-ink flex items-center justify-between">
              <span>{isVi ? "Thông số chi tiết sản phẩm" : "Product Details"}</span>
              <span className="text-[10px] font-medium text-text-secondary">
                {isVi ? "Tùy chọn" : "Optional"}
              </span>
            </label>
            <textarea
              id="details"
              name="details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="input-primary w-full min-h-[120px] py-3 rounded-xl resize-y text-xs leading-relaxed"
              placeholder={
                isVi
                  ? "Số lượng trong hộp: 1\nLoại: Cà phê\nKhối lượng tịnh: 200g\nXuất xứ: Việt Nam"
                  : "Number in Pack: 1\nStyle: Coffee\nServing Size: 200g\nCountry of Origin: Vietnam"
              }
              disabled={isPending}
            />
          </div>

          {/* Grid for Inventory, Weight & Base Price */}
          <div className="grid grid-cols-1 sm:grid-cols-[88px_minmax(0,1.05fr)_minmax(0,1fr)] gap-3 items-start">
            {/* Inventory Quantity */}
            <div className="flex flex-col gap-2">
              <label htmlFor="inventory" className="text-xs font-bold text-ink min-h-[24px] flex items-center whitespace-nowrap">
                <span>
                  {isVi ? "Tồn kho" : "Stock Qty"} <span className="text-red-500">*</span>
                </span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                id="inventory"
                name="inventory"
                value={inventoryStr}
                onChange={(e) => handleInputChange("inventory", e.target.value, setInventoryStr)}
                onBlur={() => validateField("inventory", inventoryStr)}
                className={`input-primary w-full px-3 text-xs min-h-[46px] rounded-xl ${errors.inventory ? "border-red-500" : ""}`}
                placeholder={isVi ? "VD: 25" : "e.g. 25"}
                disabled={isPending}
                required
              />
              {errors.inventory && (
                <span className="text-xs font-semibold text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {errors.inventory}
                </span>
              )}
            </div>

            {/* Shipping Weight: separate numeric input + unit dial selection */}
            <div className="flex flex-col gap-2">
              <label htmlFor="weight" className="text-xs font-bold text-ink min-h-[24px] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <Scale className="h-3.5 w-3.5 text-text-secondary shrink-0" />
                  {isVi ? "Khối lượng" : "Unit Weight"} <span className="text-red-500">*</span>
                </span>
                <span className="text-[10px] font-medium text-text-secondary whitespace-nowrap">
                  {!isNaN(parsedWeightNum) && parsedWeightNum > 0
                    ? weightUnit === "kg"
                      ? `${Math.round(weightKg * 1000)}g`
                      : `= ${displayWeightKg} kg`
                    : ""}
                </span>
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  inputMode="decimal"
                  id="weight"
                  name="weight"
                  value={weightStr}
                  onChange={(e) => handleInputChange("weight", e.target.value, setWeightStr)}
                  onBlur={() => validateField("weight", weightStr)}
                  className={`input-primary flex-1 min-w-0 px-3 text-xs min-h-[46px] rounded-xl ${errors.weight ? "border-red-500" : ""}`}
                  placeholder={WEIGHT_UNITS[weightUnit].placeholder}
                  disabled={isPending}
                  required
                />
                <select
                  id="weightUnit"
                  name="weightUnit"
                  aria-label={isVi ? "Đơn vị khối lượng" : "Weight unit"}
                  title={isVi ? "Chọn đơn vị: g, kg, ml, oz, lb" : "Select unit: g, kg, ml, oz, lb"}
                  value={weightUnit}
                  onChange={(e) => handleWeightUnitChange(e.target.value as WeightUnit)}
                  disabled={isPending}
                  className="input-primary w-[74px] shrink-0 px-2 text-xs font-bold min-h-[46px] rounded-xl cursor-pointer"
                >
                  {WEIGHT_UNIT_ORDER.map((unitKey) => {
                    const cfg = WEIGHT_UNITS[unitKey];
                    return (
                      <option key={unitKey} value={unitKey}>
                        {cfg.shortLabel}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="flex gap-1.5 flex-wrap">
                {WEIGHT_UNITS[weightUnit].presets.map((preset) => (
                  <button
                    key={`${weightUnit}-${preset}`}
                    type="button"
                    onClick={() => handleInputChange("weight", String(preset), setWeightStr)}
                    className={`text-[10px] px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${
                      parsedWeightNum === preset
                        ? "bg-brand-primary text-white border-brand-primary font-bold"
                        : "bg-surface-soft text-text-secondary border-border-light hover:border-brand-primary"
                    }`}
                  >
                    {preset} {WEIGHT_UNITS[weightUnit].shortLabel}
                  </button>
                ))}
              </div>
              {errors.weight && (
                <span className="text-xs font-semibold text-red-500 flex items-start gap-1">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{errors.weight}</span>
                </span>
              )}
            </div>

            {/* Base Price in USD (default) or VND */}
            <div className="flex flex-col gap-2">
              <div className="min-h-[24px] flex items-center justify-between gap-2">
                <label htmlFor="basePrice" className="text-xs font-bold text-ink whitespace-nowrap">
                  {isVi ? "Giá gốc" : "Base Price"} <span className="text-red-500">*</span>
                </label>
                <div
                  className="inline-flex items-center bg-surface-soft p-0.5 rounded-full border border-border-light text-[10px] font-bold shrink-0"
                  role="group"
                  aria-label={isVi ? "Đơn vị tiền tệ" : "Price currency"}
                >
                  <button
                    type="button"
                    onClick={() => handlePriceCurrencyChange("USD")}
                    disabled={isPending}
                    className={`px-2 py-0.5 rounded-full transition-colors cursor-pointer ${
                      priceCurrency === "USD"
                        ? "bg-brand-primary text-white shadow-xs"
                        : "text-text-secondary hover:text-ink"
                    }`}
                  >
                    USD
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePriceCurrencyChange("VND")}
                    disabled={isPending}
                    className={`px-2 py-0.5 rounded-full transition-colors cursor-pointer ${
                      priceCurrency === "VND"
                        ? "bg-brand-primary text-white shadow-xs"
                        : "text-text-secondary hover:text-ink"
                    }`}
                  >
                    VND
                  </button>
                </div>
              </div>
              <div className="relative">
                {priceCurrency === "USD" && (
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-xs font-bold text-text-secondary">
                    $
                  </div>
                )}
                <input
                  type="text"
                  inputMode={priceCurrency === "USD" ? "decimal" : "numeric"}
                  id="basePrice"
                  name="basePrice"
                  value={basePriceStr}
                  onChange={(e) => handleInputChange("basePrice", e.target.value, setBasePriceStr)}
                  onBlur={() => validateField("basePrice", basePriceStr)}
                  className={`input-primary w-full ${
                    priceCurrency === "USD" ? "pl-7 pr-12" : "px-3 pr-12"
                  } text-xs min-h-[46px] rounded-xl ${errors.basePrice ? "border-red-500" : ""}`}
                  placeholder={
                    priceCurrency === "USD"
                      ? isVi
                        ? "VD: 12.00"
                        : "e.g. 12.00"
                      : isVi
                      ? "VD: 300000"
                      : "e.g. 300000"
                  }
                  disabled={isPending}
                  required
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-xs font-bold text-text-secondary">
                  {priceCurrency}
                </div>
              </div>
              {errors.basePrice && (
                <span className="text-xs font-semibold text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {errors.basePrice}
                </span>
              )}
            </div>
          </div>

          {/* Price Transparency Estimator Breakdown */}
          {basePriceVND > 0 && (() => {
            const isUsd = priceCurrency === "USD";
            const formatAmount = (vndAmount: number) =>
              isUsd
                ? `$${(vndAmount / VND_TO_USD_RATE).toFixed(2)} USD`
                : `${Math.round(vndAmount).toLocaleString()} VND`;
            const shippingRateLabel = isUsd
              ? `$${(shippingFee / VND_TO_USD_RATE).toFixed(2)}/kg`
              : `${shippingFee.toLocaleString()} VND/kg`;

            return (
              <div className="p-5 bg-surface-soft rounded-2xl border border-border-light flex flex-col gap-3 animate-in fade-in duration-200">
                <div className="flex items-center gap-2 border-b border-border-light pb-2.5">
                  <Calculator className="h-4 w-4 text-brand-primary" />
                  <h4 className="text-xs font-bold text-ink uppercase tracking-wider">
                    {isVi
                      ? "Bảng tính Giá & Cước Vận Chuyển theo Khối Lượng (Saigon Hub)"
                      : "Saigon Hub Pricing & Weight Shipping Breakdown"}
                  </h4>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-text-secondary">
                      {isVi ? "Giá gốc của bạn (Nhận đủ 100%):" : "Your Base Price (100% Paid to You):"}
                    </span>
                    <span className="font-bold text-ink">{formatAmount(basePriceVND)}</span>
                  </div>
                  <div className="flex justify-between text-text-secondary">
                    <span>{isVi ? "+ Phí đóng gói xuất khẩu:" : "+ Export Packaging Fee:"}</span>
                    <span>{formatAmount(packagingFee)}</span>
                  </div>
                  <div className="flex justify-between text-text-secondary">
                    <span>
                      {isVi
                        ? `+ Cước bay quốc tế (${displayWeightKg} kg × ${shippingRateLabel}):`
                        : `+ Air Shipping (${displayWeightKg} kg × ${shippingRateLabel}):`}
                    </span>
                    <span className="font-medium text-ink">{formatAmount(calculatedShippingFee)}</span>
                  </div>
                  <div className="border-t border-border-light my-2 pt-2.5 flex justify-between items-baseline font-semibold">
                    <span className="text-ink">
                      {isVi ? "Giá hiển thị cho khách Quốc tế:" : "Estimated Buyer Price:"}
                    </span>
                    <div className="text-right">
                      <div className="text-base font-bold text-brand-primary">
                        {formatAmount(totalVND)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-text-secondary leading-relaxed bg-white p-3 rounded-xl border border-border-light">
                  {isVi ? (
                    <>
                      💡 <strong>Cam kết Thanh toán từ Saigon Hub</strong>: Khách quốc tế thanh toán bằng USD. Ngay khi Saigon Hub kiểm nhận kiện hàng ({displayWeightKg} kg) của bạn, Hub sẽ chuyển khoản đủ 100% tiền hàng (<strong>{formatAmount(basePriceVND)}</strong>) vào tài khoản ngân hàng Việt Nam của bạn qua <strong>VietQR Napas 247</strong>.
                    </>
                  ) : (
                    <>
                      💡 <strong>Saigon Hub Payout Guarantee</strong>: Buyer checkout runs in USD. Once the Saigon Hub verifies and checks in your parcel ({displayWeightKg} kg), the hub transfers 100% of your base price (<strong>{formatAmount(basePriceVND)}</strong>) directly to your Vietnamese bank account via <strong>VietQR Napas 247</strong>.
                    </>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Submit Button */}
          <button
            type="submit"
            className="btn-primary w-full mt-2 flex items-center justify-center gap-2 font-bold min-h-[50px] shadow-lg shadow-brand-primary/20 rounded-full cursor-pointer active:scale-98 transition-all text-sm"
            disabled={
              isPending ||
              uploadingFiles.some((f) => f.status === "uploading") ||
              uploadingVideo?.status === "uploading"
            }
          >
            {isPending ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>{isVi ? "Đang lưu sản phẩm..." : "Saving Product..."}</span>
              </>
            ) : (
              <span>
                {initialProduct
                  ? isVi
                    ? "Cập nhật sản phẩm"
                    : "Update Listing"
                  : isVi
                  ? "Đăng bán sản phẩm"
                  : "Create Listing"}
              </span>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
