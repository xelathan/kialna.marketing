"use server";

import crypto from "node:crypto";
import prisma, { ensureDbSchema } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { hashPassword } from "@/lib/auth-crypto";
import { revalidatePath } from "next/cache";
import { sanitizeTrackingUrl } from "@/lib/tracking";

const ALLOWED_STATUSES = [
  "Ready for Pickup",
  "Driver Assigned",
  "Picked Up",
  "In Packaging",
  "Shipped",
  "Delivered",
];

const TRACKABLE_STATUSES = ["Shipped", "Delivered"];

function isAuthorizedAdmin(role?: string) {
  return role === "admin" || role === "site_admin";
}

export async function getAdminOrders() {
  const user = await getCurrentUser();
  if (!user || !isAuthorizedAdmin(user.role)) {
    return { success: false, error: "Unauthorized. Must be a Hub Admin or Site Admin." };
  }

  try {
    await ensureDbSchema();
    const orders = await prisma.order.findMany({
      where: {
        paymentStatus: "paid",
        status: { not: "Pending Payment" },
      },
      include: {
        buyer: true,
        items: {
          include: {
            product: {
              include: {
                seller: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const itemFeeRows: any[] = await prisma.$queryRawUnsafe(
      "SELECT id, serviceFeeAtPurchase FROM OrderItem"
    );
    const itemFeeMap = new Map(
      itemFeeRows.map((r) => [r.id, Number(r.serviceFeeAtPurchase || 0)])
    );

    const enrichedOrders = orders.map((o) => ({
      ...o,
      items: o.items.map((item: any) => ({
        ...item,
        serviceFeeAtPurchase:
          item.serviceFeeAtPurchase ?? itemFeeMap.get(item.id) ?? 0,
      })),
    }));

    return { success: true, orders: enrichedOrders };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to fetch admin orders" };
  }
}

export async function getAllAdminProducts() {
  const user = await getCurrentUser();
  if (!user || user.role !== "site_admin") {
    return { success: false, error: "Unauthorized. Must be a Site Admin." };
  }

  try {
    const products = await prisma.product.findMany({
      include: {
        seller: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const feeRows: any[] = await prisma.$queryRawUnsafe(
      "SELECT id, serviceFee FROM Product"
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

export async function updateProductServiceFee(productId: string, serviceFee: number) {
  const user = await getCurrentUser();
  if (!user || user.role !== "site_admin") {
    return {
      success: false,
      error: "Unauthorized. Only Site Admin can set or modify listing service fees.",
    };
  }

  if (isNaN(serviceFee) || serviceFee < 0) {
    return { success: false, error: "Service fee cannot be negative." };
  }

  try {
    await prisma.$executeRawUnsafe(
      "UPDATE Product SET serviceFee = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?",
      serviceFee,
      productId
    );

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { seller: true },
    });

    revalidatePath("/");
    revalidatePath("/seller");
    return { success: true, product: product ? { ...product, serviceFee } : null };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update listing service fee" };
  }
}

export async function updateOrderStatus(orderId: string, newStatus: string) {
  const user = await getCurrentUser();
  if (!user || !isAuthorizedAdmin(user.role)) {
    return { success: false, error: "Unauthorized. Must be an admin." };
  }

  if (!ALLOWED_STATUSES.includes(newStatus)) {
    return { success: false, error: `Invalid status "${newStatus}".` };
  }

  try {
    await ensureDbSchema();
    const existing = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!existing) {
      return { success: false, error: "Order not found." };
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
        ...(newStatus === "Shipped" && !existing.shippedAt
          ? { shippedAt: new Date() }
          : {}),
      },
    });

    revalidatePath("/");
    revalidatePath("/seller");
    return { success: true, order };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update order status" };
  }
}

export async function updateOrderTracking(
  orderId: string,
  data: {
    trackingCarrier: string;
    trackingNumber: string;
    trackingUrl?: string;
    markAsShipped?: boolean;
  }
) {
  const user = await getCurrentUser();
  if (!user || !isAuthorizedAdmin(user.role)) {
    return { success: false, error: "Unauthorized. Must be a Hub Admin or Site Admin." };
  }

  const trackingCarrier = data.trackingCarrier?.trim() || "";
  const trackingNumber = data.trackingNumber?.trim() || "";
  const rawUrl = data.trackingUrl?.trim() || "";

  if (!trackingCarrier) {
    return { success: false, error: "Shipping carrier is required." };
  }

  if (!trackingNumber) {
    return { success: false, error: "Tracking number is required." };
  }

  let normalizedUrl: string | null = null;
  if (rawUrl) {
    const safeUrl = sanitizeTrackingUrl(rawUrl);
    if (!safeUrl) {
      return {
        success: false,
        error: "Tracking URL must be a valid http:// or https:// web address.",
      };
    }
    normalizedUrl = safeUrl;
  }

  try {
    await ensureDbSchema();
    const existing = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!existing) {
      return { success: false, error: "Order not found." };
    }

    const nextStatus = data.markAsShipped ? "Shipped" : existing.status;
    if (!TRACKABLE_STATUSES.includes(nextStatus)) {
      return {
        success: false,
        error: "Tracking information can only be added once an order is marked Shipped.",
      };
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: nextStatus,
        trackingCarrier,
        trackingNumber,
        trackingUrl: normalizedUrl,
        shippedAt: existing.shippedAt ?? new Date(),
      },
    });

    revalidatePath("/");
    revalidatePath("/seller");
    return { success: true, order };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update shipment tracking" };
  }
}

export async function getPlatformFees() {
  try {
    const fees = await prisma.fee.findMany();
    const shipping = fees.find((f) => f.feeName === "shipping")?.amount ?? 120000;
    const packaging = fees.find((f) => f.feeName === "packaging")?.amount ?? 30000;
    const service = fees.find((f) => f.feeName === "service")?.amount ?? 0;

    return { success: true, shipping, packaging, service };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to fetch platform fees",
      shipping: 120000,
      packaging: 30000,
      service: 0,
    };
  }
}

export async function updateFeeAmount(feeName: string, amount: number) {
  const user = await getCurrentUser();
  if (!user || !isAuthorizedAdmin(user.role)) {
    return { success: false, error: "Unauthorized. Must be an admin." };
  }

  if (feeName === "service" && user.role !== "site_admin") {
    return {
      success: false,
      error: "Only Site Admin can update the platform listing service fee.",
    };
  }

  if (amount < 0) {
    return { success: false, error: "Fee amount cannot be negative." };
  }

  try {
    await prisma.fee.upsert({
      where: { feeName },
      update: { amount, effectiveDate: new Date() },
      create: { feeName, amount },
    });

    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update fee" };
  }
}

export async function markOrderSellerPaid(
  orderId: string,
  payoutMethod: string,
  payoutRef?: string
) {
  const user = await getCurrentUser();
  if (!user || !isAuthorizedAdmin(user.role)) {
    return { success: false, error: "Unauthorized. Must be an admin." };
  }

  try {
    const existing = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!existing) {
      return { success: false, error: "Order not found." };
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data: {
        payoutStatus: "paid_by_hub",
        payoutMethod: payoutMethod || "VietQR Napas 247",
        payoutRef: payoutRef?.trim() || `VQR-${Date.now().toString().slice(-6)}`,
        payoutAt: new Date(),
      },
    });

    revalidatePath("/");
    revalidatePath("/seller");
    return { success: true, order };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to record seller payout" };
  }
}

export async function resetOrderSellerPayout(orderId: string) {
  const user = await getCurrentUser();
  if (!user || !isAuthorizedAdmin(user.role)) {
    return { success: false, error: "Unauthorized. Must be an admin." };
  }

  try {
    const order = await prisma.order.update({
      where: { id: orderId },
      data: {
        payoutStatus: "unpaid",
        payoutMethod: null,
        payoutRef: null,
        payoutAt: null,
      },
    });

    revalidatePath("/");
    revalidatePath("/seller");
    return { success: true, order };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to reset seller payout" };
  }
}

export async function getHubAdmins() {
  const user = await getCurrentUser();
  if (!user || user.role !== "site_admin") {
    return { success: false, error: "Unauthorized. Must be a Site Admin." };
  }

  try {
    await ensureDbSchema();
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT id, name, email, phone, address, status, createdAt, updatedAt
       FROM "User"
       WHERE role = 'admin'
       ORDER BY createdAt DESC`
    );

    const hubAdmins = rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      address: u.address,
      status: u.status || "active",
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    }));

    return { success: true, hubAdmins };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to fetch Hub Admins" };
  }
}

export async function createHubAdmin(data: {
  name: string;
  email: string;
  password?: string;
  phone?: string;
  address?: string;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "site_admin") {
    return {
      success: false,
      error: "Unauthorized. Only Site Admin can create Hub Admin accounts.",
    };
  }

  const name = data.name?.trim();
  const email = data.email?.trim().toLowerCase();
  const password = data.password?.trim() || "password123";

  if (!name) {
    return { success: false, error: "Hub Admin name is required." };
  }
  if (!email || !email.includes("@")) {
    return { success: false, error: "A valid email address is required." };
  }
  if (password.length < 6) {
    return { success: false, error: "Password must be at least 6 characters long." };
  }

  try {
    await ensureDbSchema();
    const existingRows: any[] = await prisma.$queryRawUnsafe(
      `SELECT id FROM "User" WHERE lower(email) = ? LIMIT 1`,
      email
    );

    if (existingRows.length > 0) {
      return { success: false, error: "An account with this email already exists." };
    }

    const passwordHash = await hashPassword(password);
    const newId = crypto.randomUUID();
    const phone = data.phone?.trim() || null;
    const address = data.address?.trim() || "Saigon Hub";

    await prisma.$executeRawUnsafe(
      `INSERT INTO "User" (id, role, status, name, email, phone, address, passwordHash, createdAt, updatedAt)
       VALUES (?, 'admin', 'active', ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      newId,
      name,
      email,
      phone,
      address,
      passwordHash
    );

    const hubAdmin = {
      id: newId,
      name,
      email,
      phone,
      address,
      status: "active",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    revalidatePath("/");
    return { success: true, hubAdmin };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to create Hub Admin account" };
  }
}

export async function updateHubAdmin(
  hubAdminId: string,
  data: {
    name: string;
    email: string;
    phone?: string;
    address?: string;
    password?: string;
  }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "site_admin") {
    return {
      success: false,
      error: "Unauthorized. Only Site Admin can edit Hub Admin accounts.",
    };
  }

  const name = data.name?.trim();
  const email = data.email?.trim().toLowerCase();
  const password = data.password?.trim() || "";

  if (!name) {
    return { success: false, error: "Hub Admin name is required." };
  }
  if (!email || !email.includes("@")) {
    return { success: false, error: "A valid email address is required." };
  }
  if (password && password.length < 6) {
    return { success: false, error: "New password must be at least 6 characters long." };
  }

  try {
    await ensureDbSchema();
    const existingRows: any[] = await prisma.$queryRawUnsafe(
      `SELECT id, role, email, status, createdAt FROM "User" WHERE id = ? LIMIT 1`,
      hubAdminId
    );
    const existing = existingRows[0];

    if (!existing || existing.role !== "admin") {
      return { success: false, error: "Hub Admin account not found." };
    }

    if (email !== existing.email?.toLowerCase()) {
      const emailTakenRows: any[] = await prisma.$queryRawUnsafe(
        `SELECT id FROM "User" WHERE lower(email) = ? AND id != ? LIMIT 1`,
        email,
        hubAdminId
      );
      if (emailTakenRows.length > 0) {
        return { success: false, error: "Another account with this email already exists." };
      }
    }

    const phone = data.phone?.trim() || null;
    const address = data.address?.trim() || null;

    if (password) {
      const passwordHash = await hashPassword(password);
      await prisma.$executeRawUnsafe(
        `UPDATE "User"
         SET name = ?, email = ?, phone = ?, address = ?, passwordHash = ?, updatedAt = CURRENT_TIMESTAMP
         WHERE id = ? AND role = 'admin'`,
        name,
        email,
        phone,
        address,
        passwordHash,
        hubAdminId
      );
    } else {
      await prisma.$executeRawUnsafe(
        `UPDATE "User"
         SET name = ?, email = ?, phone = ?, address = ?, updatedAt = CURRENT_TIMESTAMP
         WHERE id = ? AND role = 'admin'`,
        name,
        email,
        phone,
        address,
        hubAdminId
      );
    }

    const hubAdmin = {
      id: hubAdminId,
      name,
      email,
      phone,
      address,
      status: existing.status || "active",
      createdAt: existing.createdAt,
      updatedAt: new Date(),
    };

    revalidatePath("/");
    return { success: true, hubAdmin };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update Hub Admin account" };
  }
}

export async function toggleHubAdminStatus(
  hubAdminId: string,
  nextStatus: "active" | "disabled"
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "site_admin") {
    return {
      success: false,
      error: "Unauthorized. Only Site Admin can enable or disable Hub Admin accounts.",
    };
  }

  try {
    await ensureDbSchema();
    const existingRows: any[] = await prisma.$queryRawUnsafe(
      `SELECT id, role, name, email, phone, address, createdAt FROM "User" WHERE id = ? LIMIT 1`,
      hubAdminId
    );
    const existing = existingRows[0];

    if (!existing || existing.role !== "admin") {
      return { success: false, error: "Hub Admin account not found." };
    }

    await prisma.$executeRawUnsafe(
      `UPDATE "User" SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ? AND role = 'admin'`,
      nextStatus,
      hubAdminId
    );

    const hubAdmin = {
      id: existing.id,
      name: existing.name,
      email: existing.email,
      phone: existing.phone,
      address: existing.address,
      status: nextStatus,
      createdAt: existing.createdAt,
      updatedAt: new Date(),
    };

    revalidatePath("/");
    return { success: true, hubAdmin };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update Hub Admin status" };
  }
}

export async function deleteHubAdmin(hubAdminId: string) {
  const user = await getCurrentUser();
  if (!user || user.role !== "site_admin") {
    return {
      success: false,
      error: "Unauthorized. Only Site Admin can delete Hub Admin accounts.",
    };
  }

  try {
    await ensureDbSchema();
    const existingRows: any[] = await prisma.$queryRawUnsafe(
      `SELECT id, role FROM "User" WHERE id = ? LIMIT 1`,
      hubAdminId
    );
    const existing = existingRows[0];

    if (!existing || existing.role !== "admin") {
      return { success: false, error: "Hub Admin account not found." };
    }

    await prisma.$executeRawUnsafe(
      `DELETE FROM "User" WHERE id = ? AND role = 'admin'`,
      hubAdminId
    );

    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to delete Hub Admin account" };
  }
}

export async function getMarketplaceUsers() {
  const user = await getCurrentUser();
  if (!user || user.role !== "site_admin") {
    return {
      success: false,
      error: "Unauthorized. Only Site Admin can view and manage sellers and buyers.",
    };
  }

  try {
    await ensureDbSchema();
    const users = await prisma.user.findMany({
      where: {
        role: { in: ["seller", "buyer"] },
      },
      include: {
        products: {
          select: {
            id: true,
            status: true,
            orderItems: {
              where: {
                order: {
                  paymentStatus: "paid",
                  status: { not: "Pending Payment" },
                },
              },
              select: {
                quantity: true,
                sellerPriceAtPurchase: true,
              },
            },
          },
        },
        orders: {
          where: {
            paymentStatus: "paid",
            status: { not: "Pending Payment" },
          },
          select: {
            id: true,
            totalPaid: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = users.map((u) => {
      const productCount = u.products.length;
      const activeProductCount = u.products.filter((p) => p.status === "active").length;
      let salesItemCount = 0;
      let totalSalesVND = 0;
      for (const p of u.products) {
        for (const oi of p.orderItems) {
          salesItemCount += oi.quantity;
          totalSalesVND += oi.sellerPriceAtPurchase * oi.quantity;
        }
      }

      const orderCount = u.orders.length;
      const totalSpentUSD = u.orders.reduce((sum, o) => sum + (o.totalPaid || 0), 0);

      return {
        id: u.id,
        role: u.role as "seller" | "buyer",
        status: u.status || "active",
        name: u.name,
        email: u.email,
        phone: u.phone,
        address: u.address,
        logo: u.logo,
        bankName: u.bankName,
        bankAccountNumber: u.bankAccountNumber,
        bankAccountName: u.bankAccountName,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
        productCount,
        activeProductCount,
        salesItemCount,
        totalSalesVND,
        orderCount,
        totalSpentUSD,
      };
    });

    return { success: true, users: formatted };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to fetch sellers and buyers" };
  }
}

export async function getMarketplaceUserDetails(targetUserId: string) {
  const user = await getCurrentUser();
  if (!user || user.role !== "site_admin") {
    return {
      success: false,
      error: "Unauthorized. Only Site Admin can inspect user accounts.",
    };
  }

  try {
    await ensureDbSchema();
    const target = await prisma.user.findUnique({
      where: { id: targetUserId },
      include: {
        products: {
          orderBy: { createdAt: "desc" },
          include: {
            orderItems: {
              where: {
                order: {
                  paymentStatus: "paid",
                  status: { not: "Pending Payment" },
                },
              },
              include: {
                order: {
                  include: {
                    buyer: { select: { id: true, name: true, email: true } },
                  },
                },
              },
            },
          },
        },
        orders: {
          where: {
            paymentStatus: "paid",
            status: { not: "Pending Payment" },
          },
          orderBy: { createdAt: "desc" },
          include: {
            items: {
              include: {
                product: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });

    if (!target || (target.role !== "seller" && target.role !== "buyer")) {
      return { success: false, error: "Seller or buyer account not found." };
    }

    // Aggregate seller orders from their products' order items
    const sellerOrdersMap = new Map<string, any>();
    if (target.role === "seller") {
      for (const product of target.products) {
        for (const oi of product.orderItems) {
          const order = oi.order;
          if (!sellerOrdersMap.has(order.id)) {
            sellerOrdersMap.set(order.id, {
              id: order.id,
              status: order.status,
              payoutStatus: order.payoutStatus,
              createdAt: order.createdAt,
              buyerName: order.buyer?.name || "Buyer",
              buyerEmail: order.buyer?.email || "",
              sellerTotalVND: 0,
              itemCount: 0,
            });
          }
          const entry = sellerOrdersMap.get(order.id);
          entry.sellerTotalVND += oi.sellerPriceAtPurchase * oi.quantity;
          entry.itemCount += oi.quantity;
        }
      }
    }

    return {
      success: true,
      user: {
        id: target.id,
        role: target.role as "seller" | "buyer",
        status: target.status || "active",
        name: target.name,
        email: target.email,
        phone: target.phone,
        address: target.address,
        logo: target.logo,
        bankName: target.bankName,
        bankAccountNumber: target.bankAccountNumber,
        bankAccountName: target.bankAccountName,
        createdAt: target.createdAt,
        updatedAt: target.updatedAt,
        products: target.products.map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          basePrice: p.basePrice,
          priceCurrency: p.priceCurrency,
          weight: p.weight,
          weightUnit: p.weightUnit,
          inventory: p.inventory,
          status: p.status,
          images: p.images,
          createdAt: p.createdAt,
        })),
        buyerOrders: target.orders.map((o) => ({
          id: o.id,
          status: o.status,
          paymentStatus: o.paymentStatus,
          totalPaid: o.totalPaid,
          createdAt: o.createdAt,
          items: o.items.map((i) => ({
            id: i.id,
            productName: i.product?.name || "Product",
            quantity: i.quantity,
            priceVND: i.sellerPriceAtPurchase,
          })),
        })),
        sellerOrders: Array.from(sellerOrdersMap.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
      },
    };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to load user details" };
  }
}

export async function setMarketplaceUserStatus(
  targetUserId: string,
  nextStatus: "active" | "suspended"
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "site_admin") {
    return {
      success: false,
      error: "Unauthorized. Only Site Admin can suspend or reactivate accounts.",
    };
  }

  if (nextStatus !== "active" && nextStatus !== "suspended") {
    return { success: false, error: "Invalid account status." };
  }

  try {
    await ensureDbSchema();
    const existing = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true },
    });

    if (!existing || (existing.role !== "seller" && existing.role !== "buyer")) {
      return { success: false, error: "Seller or buyer account not found." };
    }

    await prisma.user.update({
      where: { id: targetUserId },
      data: { status: nextStatus },
    });

    revalidatePath("/");
    revalidatePath("/seller");
    return { success: true, status: nextStatus };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update account status" };
  }
}

export async function deleteMarketplaceUser(targetUserId: string) {
  const user = await getCurrentUser();
  if (!user || user.role !== "site_admin") {
    return {
      success: false,
      error: "Unauthorized. Only Site Admin can delete seller or buyer accounts.",
    };
  }

  if (targetUserId === user.id) {
    return { success: false, error: "Cannot delete your own account." };
  }

  try {
    await ensureDbSchema();
    const existing = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true },
    });

    if (!existing || (existing.role !== "seller" && existing.role !== "buyer")) {
      return { success: false, error: "Seller or buyer account not found." };
    }

    await prisma.$transaction(async (tx) => {
      if (existing.role === "seller") {
        const sellerProducts = await tx.product.findMany({
          where: { sellerId: targetUserId },
          select: { id: true },
        });
        const productIds = sellerProducts.map((p) => p.id);

        if (productIds.length > 0) {
          const affectedOrderItems = await tx.orderItem.findMany({
            where: { productId: { in: productIds } },
            select: { orderId: true },
          });
          const affectedOrderIds = Array.from(new Set(affectedOrderItems.map((i) => i.orderId)));

          await tx.orderItem.deleteMany({
            where: { productId: { in: productIds } },
          });

          // Remove any orders left without items after removing seller's products
          if (affectedOrderIds.length > 0) {
            for (const orderId of affectedOrderIds) {
              const remaining = await tx.orderItem.count({ where: { orderId } });
              if (remaining === 0) {
                await tx.order.delete({ where: { id: orderId } });
              }
            }
          }

          await tx.product.deleteMany({
            where: { sellerId: targetUserId },
          });
        }
      }

      // Also clean up any orders placed by this user (buyers or sellers who purchased)
      await tx.order.deleteMany({
        where: { buyerId: targetUserId },
      });

      await tx.user.delete({
        where: { id: targetUserId },
      });
    });

    revalidatePath("/");
    revalidatePath("/seller");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to delete user account" };
  }
}
