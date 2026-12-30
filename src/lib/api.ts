// 화면은 이 파일의 함수로만 자료를 읽고 쓴다.
// 지금은 브라우저 저장소(localStorage)를 쓰고, 본 개발에서는 함수 안쪽만 FastAPI 호출로 바꾼다.

import { BOATS, sails, takenByOthers, upcomingDates } from "./mock-data";
import { ApiError, holdsSeats, type Booking, type BookingWithTrip, type Trip } from "./types";

const KEY = "boat-booking-demo-v1";
const CHANGED = "boat-booking-changed";

function read(): Booking[] {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      // 저장된 값이 깨졌으면 처음 상태로 되돌린다.
    }
  }
  const seeded = seed();
  localStorage.setItem(KEY, JSON.stringify(seeded));
  return seeded;
}

function write(bookings: Booking[]) {
  localStorage.setItem(KEY, JSON.stringify(bookings));
  window.dispatchEvent(new Event(CHANGED));
}

/** 선장이 승인한 예약이 어떻게 보이는지 알 수 있도록 확정 예약을 하나 넣어 둔다. */
function seed(): Booking[] {
  const boat = BOATS[4];
  const date = upcomingDates().slice(4).find((d) => sails(boat.id, d));
  if (!date) return [];
  const free = Array.from({ length: boat.capacity }, (_, i) => i + 1).filter(
    (no) => !takenByOthers(boat.id, date, no),
  );
  const seats = free.slice(0, 1);
  if (!seats.length) return [];
  return [
    {
      id: "SAMPLE1",
      tripId: `${boat.id}_${date}`,
      seats,
      name: "김바다",
      phone: "010-0000-0000",
      total: boat.price * seats.length,
      status: "confirmed",
      createdAt: new Date().toISOString(),
    },
  ];
}

function buildTrip(tripId: string, bookings: Booking[]): Trip {
  const [boatId, date] = tripId.split("_");
  const boat = BOATS.find((b) => b.id === boatId);
  if (!boat || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? "") || !sails(boatId, date)) {
    throw new ApiError("NOT_FOUND");
  }
  const mine = new Set(
    bookings.filter((b) => b.tripId === tripId && holdsSeats(b.status)).flatMap((b) => b.seats),
  );
  return {
    id: tripId,
    date,
    boat,
    seats: Array.from({ length: boat.capacity }, (_, i) => {
      const no = i + 1;
      const state = mine.has(no) ? "mine" : takenByOthers(boatId, date, no) ? "taken" : "free";
      return { no, state };
    }),
  };
}

/** 예약을 받는 일정인지. 지난 날짜나 없는 날짜의 주소로 들어오면 막는다. */
function assertOpen(tripId: string) {
  if (!upcomingDates().includes(tripId.split("_")[1])) throw new ApiError("NOT_FOUND");
}

/** 여러 탭이 동시에 신청해도 확인과 저장이 한 번에 하나씩만 일어나게 한다. */
async function exclusive<T>(work: () => T): Promise<T> {
  if (navigator.locks) return (await navigator.locks.request(KEY, async () => work())) as T;
  return work();
}

export async function listTrips(date: string): Promise<Trip[]> {
  const bookings = read();
  return BOATS.filter((b) => sails(b.id, date)).map((b) => buildTrip(`${b.id}_${date}`, bookings));
}

export async function getTrip(id: string): Promise<Trip> {
  assertOpen(id);
  return buildTrip(id, read());
}

export async function createBooking(input: {
  tripId: string;
  seats: number[];
  name: string;
  phone: string;
  privacyAgreed: boolean;
}): Promise<Booking> {
  const { privacyAgreed, ...request } = input;
  if (!privacyAgreed) throw new ApiError("PRIVACY_REQUIRED");
  return exclusive(() => {
    assertOpen(input.tripId);
    const bookings = read();
    const trip = buildTrip(input.tripId, bookings);
    const lost = input.seats.filter((no) => trip.seats[no - 1]?.state !== "free");
    if (lost.length) throw new ApiError("SEAT_TAKEN", lost);

    const booking: Booking = {
      ...request,
      id: crypto.randomUUID().slice(0, 7).toUpperCase(),
      total: trip.boat.price * input.seats.length,
      status: "pending",
      privacyAgreedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    write([booking, ...bookings]);
    return booking;
  });
}

export async function listMyBookings(): Promise<BookingWithTrip[]> {
  const bookings = read();
  return bookings.map((b) => ({ ...b, trip: buildTrip(b.tripId, bookings) }));
}

export async function getBooking(id: string): Promise<BookingWithTrip> {
  const found = (await listMyBookings()).find((b) => b.id === id);
  if (!found) throw new ApiError("NOT_FOUND");
  return found;
}

export async function cancelBooking(id: string): Promise<void> {
  await exclusive(() =>
    write(read().map((b) => (b.id === id && holdsSeats(b.status) ? { ...b, status: "cancelled" as const } : b))),
  );
}

export async function resetDemo(): Promise<void> {
  await exclusive(() => write(seed()));
}

/** 다른 탭이나 화면에서 예약이 바뀌면 알려 준다. */
export function onChange(callback: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGED, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGED, callback);
  };
}
