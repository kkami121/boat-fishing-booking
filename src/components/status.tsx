import type { BookingStatus } from "@/lib/types";

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "승인 대기",
  confirmed: "예약 확정",
  rejected: "거절됨",
  cancelled: "취소됨",
  expired: "기한 지남",
};

export function StatusTag({ status }: { status: BookingStatus }) {
  return <span className={`status ${status}`}>{STATUS_LABEL[status]}</span>;
}
