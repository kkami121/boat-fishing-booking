"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useRef } from "react";
import { BackBar, Loading, Missing, TabBar } from "@/components/chrome";
import { StatusTag } from "@/components/status";
import { cancelBooking, getBooking } from "@/lib/api";
import { dateLabel, seatList, won } from "@/lib/format";
import { holdsSeats, type BookingStatus } from "@/lib/types";
import { useData } from "@/lib/use-data";

const TITLE: Record<BookingStatus, string> = {
  pending: "승인을 기다리고 있습니다",
  confirmed: "예약이 확정됐습니다",
  rejected: "선장이 예약을 받지 못했습니다",
  cancelled: "취소한 예약입니다",
  expired: "승인 기한이 지났습니다",
};

function BookingView() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const { data: b, error } = useData(id, () => getBooking(id));
  const dialog = useRef<HTMLDialogElement>(null);

  if (error) return <Missing text="예약을 찾을 수 없습니다. 시연 내용을 되돌렸다면 새로 신청해 주세요." />;
  if (!b) return <Loading />;

  const justMade = params.get("new") === "1" && b.status === "pending";
  const title = justMade ? "예약을 신청했습니다" : TITLE[b.status];

  return (
    <>
      <BackBar href="/bookings/" label="내 예약" />
      <main className="with-tabs booking">
        <h1>{title}</h1>
        {b.status === "pending" && <p className="lead">{seatList(b.seats)} 자리를 잡아 두었습니다. 선장이 승인하면 예약이 확정됩니다.</p>}
        {b.status === "confirmed" && <p className="lead">출항 시간 전에 {b.trip.boat.port}으로 와 주세요.</p>}
        {b.status === "rejected" && <p className="lead">잡아 둔 자리는 풀렸습니다. 다른 자리나 다른 배를 찾아보세요.</p>}
        {b.status === "expired" && <p className="lead">선장이 제때 승인하지 않아 신청이 자동으로 끝났습니다. 다시 신청해 주세요.</p>}
        {b.status === "cancelled" && <p className="lead">잡아 둔 자리는 다른 손님이 다시 예약할 수 있습니다.</p>}

        {holdsSeats(b.status) && (
          <ol className="steps">
            <li className="done">예약 신청</li>
            <li className={b.status === "confirmed" ? "done" : "now"} aria-current={b.status === "pending" ? "step" : undefined}>선장 승인</li>
            <li className={b.status === "confirmed" ? "done" : ""}>예약 확정</li>
          </ol>
        )}

        <dl className="summary">
          <div><dt>상태</dt><dd><StatusTag status={b.status} /></dd></div>
          <div><dt>배</dt><dd className="boat-name">{b.trip.boat.name}</dd></div>
          <div><dt>날짜</dt><dd>{dateLabel(b.trip.date)}</dd></div>
          <div><dt>출항</dt><dd>{b.trip.boat.port}, {b.trip.boat.departs}</dd></div>
          <div><dt>자리</dt><dd>{seatList(b.seats)}</dd></div>
          <div><dt>요금</dt><dd>{won(b.total)}</dd></div>
          <div><dt>예약자</dt><dd>{b.name}, {b.phone}</dd></div>
          <div><dt>예약 번호</dt><dd>{b.id}</dd></div>
        </dl>

        {holdsSeats(b.status) && (
          <button type="button" className="button danger" onClick={() => dialog.current?.showModal()}>예약 취소하기</button>
        )}
        <dialog ref={dialog} aria-labelledby="cancel-title">
          <h2 id="cancel-title">예약을 취소할까요?</h2>
          <p>{b.trip.boat.name} {seatList(b.seats)} 자리가 다시 빈자리로 바뀝니다.</p>
          <div className="dialog-actions">
            <button type="button" className="button quiet" onClick={() => dialog.current?.close()}>그대로 두기</button>
            <button type="button" className="button danger" onClick={async () => { await cancelBooking(b.id); dialog.current?.close(); }}>예약 취소하기</button>
          </div>
        </dialog>
      </main>
      <TabBar />
    </>
  );
}

export default function BookingPage() {
  return <Suspense fallback={<Loading />}><BookingView /></Suspense>;
}
