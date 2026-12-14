import type { ActivityType } from "@/data/activities";
import type { DepositStatus } from "@/data/deposits";

export const DEPOSIT_STATUS_LABEL: Record<DepositStatus, string> = {
  pending: "Menunggu",
  reviewing: "Sedang dicek",
  approved: "Disetujui",
  rejected: "Ditolak",
};

export const STATUS_TONE: Record<DepositStatus, string> = {
  pending: "pending",
  reviewing: "reviewing",
  approved: "approved",
  rejected: "rejected",
};

export const ACTIVITY_TYPE_LABEL: Record<ActivityType, string> = {
  deposit: "Setoran",
  review: "Peninjauan",
  account: "Akun",
  announcement: "Pengumuman",
  security: "Keamanan & Saldo",
};

export const ACTIVITY_TYPE_TONE: Record<ActivityType, string> = {
  deposit: "pending",
  review: "approved",
  account: "neutral",
  announcement: "neutral",
  security: "reviewing",
};
