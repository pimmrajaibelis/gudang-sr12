
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type NotificationType =
  | "NEW_ORDER"
  | "ORDER_CANCELLED_STOCK_RESTORED"
  | "LOW_STOCK"
  | "SYNC_FAILED"
  | "LOGIN"
  | "STOCK_CHANGE";

type EnqueueNotificationInput = {
  userId: string;
  type: NotificationType;
  dedupeKey: string;
  title: string;
  body: string;
  url?: string;
};

export async function enqueueNotification(
  input: EnqueueNotificationInput
) {
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
    include: { settings: true }
  });

  if (!user || !user.active) {
    return { skipped: true };
  }

  const settings = user.settings;

  if (!settings) {
    return { skipped: true };
  }

  const enabled: Record<NotificationType, boolean> = {
    NEW_ORDER: settings.newOrder,
    ORDER_CANCELLED_STOCK_RESTORED: settings.orderCancelled,
    LOW_STOCK: settings.lowStock,
    SYNC_FAILED: settings.syncFailed,
    LOGIN: settings.loginAlert,
    STOCK_CHANGE: settings.stockChange
  };

  if (!enabled[input.type]) {
    return { skipped: true };
  }

  try {
    return await prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        dedupeKey: input.dedupeKey,
        title: input.title,
        body: input.body,
        url: input.url ?? "/dashboard"
      }
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { duplicate: true };
    }

    throw error;
  }
}

export async function notifyLowStock(sku: string) {
  const item = await prisma.product.findUnique({
    where: { sku }
  });

  if (!item) return;

  const available = Math.max(0, item.stock - item.reserved);

  const users = await prisma.user.findMany({
    where: {
      active: true,
      settings: {
        is: {
          lowStock: true
        }
      }
    },
    include: {
      settings: true
    }
  });

  for (const user of users) {
    const threshold = user.settings?.lowStockThreshold ?? 15;

    if (available <= threshold) {
      await enqueueNotification({
        userId: user.id,
        type: "LOW_STOCK",
        dedupeKey: `LOW_STOCK:${user.id}:${sku}:${available}`,
        title: "Stok hampir habis",
        body: `${item.name} (${sku}) tersisa ${available} unit.`,
        url: "/"
      });
    }
  }
}

export async function notifyNewOrder(
  userId: string,
  orderNumber: string,
  productName: string
) {
  return enqueueNotification({
    userId,
    type: "NEW_ORDER",
    dedupeKey: `NEW_ORDER:${orderNumber}`,
    title: "Pesanan baru",
    body: `Pesanan ${orderNumber} untuk produk ${productName} telah diterima.`,
    url: "/"
  });
}

export async function notifyOrderCancelled(
  userId: string,
  orderNumber: string,
  productName: string
) {
  return enqueueNotification({
    userId,
    type: "ORDER_CANCELLED_STOCK_RESTORED",
    dedupeKey: `ORDER_CANCELLED:${orderNumber}`,
    title: "Pesanan dibatalkan",
    body: `Pesanan ${orderNumber} dibatalkan. Stok ${productName} telah dikembalikan.`,
    url: "/"
  });
}

export async function notifySyncFailed(
  userId: string,
  message: string
) {
  return enqueueNotification({
    userId,
    type: "SYNC_FAILED",
    dedupeKey: `SYNC_FAILED:${userId}:${message}`,
    title: "Sinkronisasi gagal",
    body: message,
    url: "/"
  });
}

export async function notifyLogin(userId: string) {
  return enqueueNotification({
    userId,
    type: "LOGIN",
    dedupeKey: `LOGIN:${userId}:${Date.now()}`,
    title: "Login terdeteksi",
    body: "Akun GudangKu baru saja digunakan untuk login.",
    url: "/"
  });
}

export async function notifyStockChange(
  userId: string,
  productName: string,
  sku: string,
  quantity: number
) {
  return enqueueNotification({
    userId,
    type: "STOCK_CHANGE",
    dedupeKey: `STOCK_CHANGE:${userId}:${sku}:${Date.now()}`,
    title: "Perubahan stok",
    body: `Stok ${productName} (${sku}) berubah sebanyak ${quantity} unit.`,
    url: "/"
  });
}
