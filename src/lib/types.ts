// 화면과 서버가 주고받는 자료 형태. 실제 서버(FastAPI)를 붙일 때도 이 형태를 유지한다.

export type Region = "서해" | "남해" | "동해";

export interface Boat {
  id: string;
  name: string;
  region: Region;
  port: string;
  species: string;
  capacity: number;
  price: number;
  departs: string;
  returns: string;
  includes: string;
}

/** mine: 이 기기에서 신청한 좌석 */
export type SeatState = "free" | "taken" | "mine";

export interface Seat {
  no: number;
  state: SeatState;
}

export interface Trip {
  id: string;
  date: string; // YYYY-MM-DD
  boat: Boat;
  seats: Seat[];
}

/** 선장이 승인하기 전(pending)에도 좌석은 잡혀 있다. 거절·취소·만료되면 좌석이 풀린다. */
export type BookingStatus = "pending" | "confirmed" | "rejected" | "cancelled" | "expired";

/** 좌석을 잡고 있는 예약인지. */
export const holdsSeats = (status: BookingStatus) => status === "pending" || status === "confirmed";

export interface Booking {
  id: string;
  tripId: string;
  seats: number[];
  name: string;
  phone: string; // 예약 알림을 받을 번호
  privacyAgreedAt?: string; // 개인정보 수집에 동의한 시각
  total: number;
  status: BookingStatus;
  createdAt: string;
}

export interface BookingWithTrip extends Booking {
  trip: Trip;
}

export class ApiError extends Error {
  constructor(
    public code: "SEAT_TAKEN" | "NOT_FOUND" | "PRIVACY_REQUIRED",
    public seats: number[] = [],
  ) {
    super(code);
  }
}
