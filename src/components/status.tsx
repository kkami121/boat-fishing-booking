import type { BookingStatus } from "@/lib/types";

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "승인 대기",
  confirmed: "예약 확정",
  cancelled: "취소됨",
};

export function StatusTag({ status }: { status: BookingStatus }) {
  return <span className={`status ${status}`}>{STATUS_LABEL[status]}</span>;
}
