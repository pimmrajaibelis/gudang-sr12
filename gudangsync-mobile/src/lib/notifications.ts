
import { NotificationType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type CreateNotificationInput = {
  userId: string;
  type: NotificationType;
  dedupeKey: string;
  title: string;
  body: string;
  url?: string;
};

export async function enqueueNotification(
  input: CreateNotificationInput
) {
  const settings = await prisma.notificationSettings.upsert({
    where: {
      userId: input.userId
    },
    update: {},
    create: {
      userId: input.userId
    }
  });

  const enabled: Partial<Record<NotificationType, boolean>> = {
    NEW_ORDER: settings.newOrder,
    ORDER_CANCELLED_STOCK_RESTORED: settings.orderCancelled,
    LOW_STOCK: settings.lowStock,
    SYNC_FAILED: settings.syncFailed,
    LOGIN: settings.loginAlert,
    STOCK_CHANGE: settings.stockChange
  };

  if (enabled[input.type] !== true) {
    return {
      skipped: true
    };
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
      return {
        duplicate: true
      };
    }

    throw error;
  }
}

export async function notifyLowStock(sku: string) {
  const item = await prisma.stockItem.findUnique({
    where: {
      sku
    }
  });

  if (!item) {
    return;
  }

  const available = Math.max(
    0,
    item.physicalQty - item.reservedQty
  );

  const users = await prisma.user.findMany({
    where: {
      active: true,
      settings: {
        is: {
          lowStock: true
        }
      }
    },
    select: {
      id: true,
      settings: true
    }
  });

  for (const user of users) {
    const threshold =
      user.settings?.lowStockThreshold ?? 15;

    if (available <= threshold) {
      await enqueueNotification({
        userId: user.id,
        type: NotificationType.LOW_STOCK,
        dedupeKey: `LOW_STOCK:${user.id}:${sku}:${available}`,
        title: "Stok hampir habis",
        body: `${item.name} (${sku}) tersisa ${available} unit.`,
        url: `/stok?sku=${encodeURIComponent(sku)}`
      });
    }
  }
}
