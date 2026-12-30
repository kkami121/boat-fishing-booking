"use client";

import Link from "next/link";
import { Loading, Missing, TabBar } from "@/components/chrome";
import { StatusTag } from "@/components/status";
import { listMyBookings, resetDemo } from "@/lib/api";
import { dateLabel, seatList } from "@/lib/format";
import { useData } from "@/lib/use-data";

export default function BookingsPage() {
  const { data: bookings } = useData("bookings", listMyBookings);
  return (
    <>
      <main className="with-tabs">
        <header className="masthead"><h1>내 예약</h1></header>
        {!bookings && <Loading />}
        {bookings?.length === 0 && <Missing text="아직 신청한 예약이 없습니다." />}
        <ul className="trips">
          {bookings?.map((b) => (
            <li key={b.id}>
              <Link href={`/booking/?id=${b.id}`} className={`trip ${b.status}`}>
                <span className="trip-head">
                  <strong className="boat-name">{b.trip.boat.name}</strong>
                  <StatusTag status={b.status} />
                </span>
                <span className="trip-meta">{dateLabel(b.trip.date)} {b.trip.boat.departs} 출항</span>
                <span className="trip-meta">{b.trip.boat.port}, {seatList(b.seats)} 자리</span>
              </Link>
            </li>
          ))}
        </ul>
        {bookings && <button type="button" className="text-button reset" onClick={resetDemo}>시연 내용 처음으로 되돌리기</button>}
      </main>
      <TabBar />
    </>
  );
}
