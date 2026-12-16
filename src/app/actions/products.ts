"use server";

import prisma, { ensureDbSchema } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { normalizeWeightUnit } from "@/lib/weight";

export async function getSellerProducts() {
  const user = await getCurrentUser();
  if (!user || user.role !== "seller") {
    return { success: false, error: "Unauthorized. Must be a seller." };
  }

  try {
    const products = await prisma.product.findMany({
      where: { sellerId: user.id },
      orderBy: { createdAt: "desc" },
    });
    const feeRows: any[] = await prisma.$queryRawUnsafe(
      "SELECT id, serviceFee FROM Product WHERE sellerId = ?",
      user.id
    );
    const feeMap = new Map(feeRows.map((r) => [r.id, Number(r.serviceFee || 0)]));
    const enrichedProducts = products.map((p: any) => ({
      ...p,
      serviceFee: p.serviceFee ?? feeMap.get(p.id) ?? 0,
    }));
    return { success: true, products: enrichedProducts };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to fetch products" };
  }
}

export async function getFees() {
  try {
    const fees = await prisma.fee.findMany();
    const shipping = fees.find((f) => f.feeName === "shipping")?.amount || 0;
    const packaging = fees.find((f) => f.feeName === "packaging")?.amount || 0;
    const service = fees.find((f) => f.feeName === "service")?.amount || 0;
    return { success: true, shipping, packaging, service };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to fetch fees",
      shipping: 0,
      packaging: 0,
      service: 0,
    };
  }
}

const MAX_PRODUCT_PHOTOS = 6;

export async function createProduct(data: {
  name: string;
  description?: string;
  details?: string;
  category?: string;
  basePrice: number;
  priceCurrency?: string;
  weight: number;
  weightUnit?: string;
  inventory: number;
  images: string[];
  video?: string | null;
  status: string;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "seller") {
    return { success: false, error: "Unauthorized. Must be a seller." };
  }

  if (!data.name.trim()) {
    return { success: false, error: "Product name is required." };
  }

  if (!data.category?.trim()) {
    return { success: false, error: "Category is required." };
  }

  if (!data.description?.trim()) {
    return { success: false, error: "Description is required." };
  }

  if (data.basePrice < 0) {
    return { success: false, error: "Price cannot be negative." };
  }

  if (!data.weight || data.weight <= 0) {
    return { success: false, error: "Product weight must be greater than 0." };
  }

  if (data.inventory < 0) {
    return { success: false, error: "Inventory cannot be negative." };
  }

  const realImages = (data.images || []).filter((url) => url && url !== "/file.svg");
  if (realImages.length > MAX_PRODUCT_PHOTOS) {
    return { success: false, error: `Maximum ${MAX_PRODUCT_PHOTOS} product photos allowed.` };
  }
  const normalizedImages = realImages.length > 0 ? realImages : ["/file.svg"];

  try {
    await ensureDbSchema();
    const safePriceCurrency = data.priceCurrency === "VND" ? "VND" : "USD";
    const safeWeightUnit = normalizeWeightUnit(data.weightUnit);

    const product = await prisma.product.create({
      data: {
        sellerId: user.id,
        name: data.name.trim(),
        description: data.description?.trim() || null,
        details: data.details?.trim() || null,
        category: data.category?.trim() || "General",
        basePrice: data.basePrice,
        priceCurrency: safePriceCurrency,
        weight: data.weight,
        weightUnit: safeWeightUnit,
        inventory: data.inventory,
        images: JSON.stringify(normalizedImages),
        video: data.video?.trim() || null,
        status: data.status || "active",
      },
    });

    revalidatePath("/");
    revalidatePath("/seller");
    return { success: true, product };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to create product" };
  }
}

export async function updateProduct(
  id: string,
  data: {
    name: string;
    description?: string;
    details?: string;
    category?: string;
    basePrice: number;
    priceCurrency?: string;
    weight: number;
    weightUnit?: string;
    inventory: number;
    images: string[];
    video?: string | null;
    status: string;
  }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "seller") {
    return { success: false, error: "Unauthorized. Must be a seller." };
  }

  if (!data.name.trim()) {
    return { success: false, error: "Product name is required." };
  }

  if (!data.category?.trim()) {
    return { success: false, error: "Category is required." };
  }

  if (!data.description?.trim()) {
    return { success: false, error: "Description is required." };
  }

  if (data.basePrice < 0) {
    return { success: false, error: "Price cannot be negative." };
  }

  if (!data.weight || data.weight <= 0) {
    return { success: false, error: "Product weight must be greater than 0." };
  }

  if (data.inventory < 0) {
    return { success: false, error: "Inventory cannot be negative." };
  }

  const realImages = (data.images || []).filter((url) => url && url !== "/file.svg");
  if (realImages.length > MAX_PRODUCT_PHOTOS) {
    return { success: false, error: `Maximum ${MAX_PRODUCT_PHOTOS} product photos allowed.` };
  }
  const normalizedImages = realImages.length > 0 ? realImages : ["/file.svg"];

  try {
    await ensureDbSchema();
    // Verify ownership
    const existing = await prisma.product.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, error: "Product not found." };
    }

    if (existing.sellerId !== user.id) {
      return { success: false, error: "Unauthorized to edit this product." };
    }

    const safePriceCurrency = data.priceCurrency === "VND" ? "VND" : "USD";
    const safeWeightUnit = normalizeWeightUnit(data.weightUnit);

    const product = await prisma.product.update({
      where: { id },
      data: {
        name: data.name.trim(),
        description: data.description?.trim() || null,
        details: data.details?.trim() || null,
        category: data.category?.trim() || "General",
        basePrice: data.basePrice,
        priceCurrency: safePriceCurrency,
        weight: data.weight,
        weightUnit: safeWeightUnit,
        inventory: data.inventory,
        images: JSON.stringify(normalizedImages),
        video: data.video?.trim() || null,
        status: data.status || "active",
      },
    });

    revalidatePath("/");
    revalidatePath("/seller");
    return { success: true, product };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update product" };
  }
}

export async function deleteProduct(id: string) {
  const user = await getCurrentUser();
  if (!user || user.role !== "seller") {
    return { success: false, error: "Unauthorized. Must be a seller." };
  }

  try {
    const existing = await prisma.product.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, error: "Product not found." };
    }

    if (existing.sellerId !== user.id) {
      return { success: false, error: "Unauthorized to delete this product." };
    }

    await prisma.product.delete({
      where: { id },
    });

    revalidatePath("/");
    revalidatePath("/seller");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to delete product" };
  }
}

export async function toggleProductStatus(id: string) {
  const user = await getCurrentUser();
  if (!user || user.role !== "seller") {
    return { success: false, error: "Unauthorized. Must be a seller." };
  }

  try {
    const existing = await prisma.product.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, error: "Product not found." };
    }

    if (existing.sellerId !== user.id) {
      return { success: false, error: "Unauthorized to modify this product." };
    }

    const newStatus = existing.status === "active" ? "draft" : "active";

    const product = await prisma.product.update({
      where: { id },
      data: { status: newStatus },
    });

    revalidatePath("/");
    revalidatePath("/seller");
    return { success: true, product };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to toggle product status" };
  }
}

export async function getSellerOrders() {
  const user = await getCurrentUser();
  if (!user || user.role !== "seller") {
    return { success: false, error: "Unauthorized. Must be a seller." };
  }

  try {
    await ensureDbSchema();
    const orderItems = await prisma.orderItem.findMany({
      where: {
        product: { sellerId: user.id },
        order: {
          paymentStatus: "paid",
          status: { not: "Pending Payment" },
        },
      },
      include: {
        order: {
          include: { buyer: true },
        },
        product: true,
      },
      orderBy: { order: { createdAt: "desc" } },
    });

    // Group items by order
    const ordersMap = new Map();
    for (const item of orderItems) {
      const orderId = item.orderId;
      if (!ordersMap.has(orderId)) {
        ordersMap.set(orderId, {
          id: item.order.id,
          status: item.order.status,
          payoutStatus: item.order.payoutStatus,
          payoutMethod: item.order.payoutMethod,
          payoutRef: item.order.payoutRef,
          payoutAt: item.order.payoutAt,
          trackingCarrier: item.order.trackingCarrier,
          trackingNumber: item.order.trackingNumber,
          trackingUrl: item.order.trackingUrl,
          shippedAt: item.order.shippedAt,
          totalPaid: item.order.totalPaid,
          createdAt: item.order.createdAt,
          buyerName: item.order.buyer.name,
          buyerAddress: item.order.buyer.address,
          buyerPhone: item.order.buyer.phone,
          items: [],
        });
      }
      ordersMap.get(orderId).items.push({
        id: item.id,
        name: item.product.name,
        quantity: item.quantity,
        weight: item.weightAtPurchase || item.product.weight || 0.5,
        price: item.sellerPriceAtPurchase,
        shippingFee: item.shippingFeeAtPurchase,
        packagingFee: item.packagingFeeAtPurchase,
      });
    }

    return { success: true, orders: Array.from(ordersMap.values()) };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to fetch orders" };
  }
}

