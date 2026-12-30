"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { BackBar, Loading, Missing } from "@/components/chrome";
import { createBooking, getTrip } from "@/lib/api";
import { dateLabel, seatList, won } from "@/lib/format";
import { ApiError } from "@/lib/types";
import { useData } from "@/lib/use-data";

function ApplyForm() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const seats = [...new Set((params.get("seats") ?? "").split(",").map(Number))].filter((n) => Number.isInteger(n) && n > 0);
  const { data: trip, error } = useData(id, () => getTrip(id));
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string }>({});
  const [sending, setSending] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  if (error || !seats.length) return <Missing text="신청할 자리를 찾을 수 없습니다. 배와 자리를 다시 골라 주세요." />;
  if (!trip) return <Loading />;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    const digits = phone.replace(/\D/g, "");
    const found = {
      name: name.trim() ? undefined : "예약하는 분의 이름을 적어 주세요.",
      phone: /^01\d{8,9}$/.test(digits) ? undefined : "휴대폰 번호를 010-1234-5678처럼 적어 주세요.",
    };
    setErrors(found);
    if (found.name) return nameRef.current?.focus();
    if (found.phone) return phoneRef.current?.focus();

    setSending(true);
    try {
      const booking = await createBooking({
        tripId: id,
        seats,
        name: name.trim(),
        phone: digits.replace(/^(\d{3})(\d+)(\d{4})$/, "$1-$2-$3"),
      });
      router.replace(`/booking/?id=${booking.id}&new=1`);
    } catch (err) {
      if (err instanceof ApiError && err.code === "SEAT_TAKEN") {
        router.replace(`/trip/?id=${id}&lost=${err.seats.join(",")}`);
        return;
      }
      setErrors({ form: "신청을 저장하지 못했습니다. 브라우저의 저장 공간 설정을 확인하고 다시 신청해 주세요." });
      setSending(false);
    }
  }

  return (
    <>
      <BackBar href={`/trip/?id=${id}`} label="자리 다시 고르기" />
      <main className="with-action">
        <form id="apply" className="apply" onSubmit={submit} noValidate>
          <h1>예약 신청</h1>
          <dl className="summary">
            <div><dt>배</dt><dd className="boat-name">{trip.boat.name}</dd></div>
            <div><dt>날짜</dt><dd>{dateLabel(trip.date)}</dd></div>
            <div><dt>출항</dt><dd>{trip.boat.port}, {trip.boat.departs}</dd></div>
            <div><dt>자리</dt><dd>{seatList(seats)}</dd></div>
          </dl>

          <label htmlFor="name">이름</label>
          <input id="name" ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!errors.name} aria-describedby="name-error" />
          <p className="field-error" id="name-error">{errors.name}</p>

          <label htmlFor="phone">휴대폰 번호</label>
          <input id="phone" ref={phoneRef} value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="010-1234-5678" aria-invalid={!!errors.phone} aria-describedby="phone-error" />
          <p className="field-error" id="phone-error">{errors.phone}</p>

          <button type="button" className="text-button" onClick={() => { setName("홍길동"); setPhone("010-0000-0000"); setErrors({}); }}>
            시연용 정보로 채우기
          </button>

          <p className="hint">선장이 승인하면 예약이 확정됩니다. 승인을 기다리는 동안에도 고른 자리는 잡혀 있습니다.</p>
          <p className="hint">시연 화면이라 적은 내용은 이 브라우저에만 저장되고 어디로도 보내지 않습니다.</p>
        </form>
      </main>
      <div className="action">
        <p className="notice" role="alert">{errors.form}</p>
        <div className="action-row">
          <p><span>{seats.length}자리</span><strong>{won(trip.boat.price * seats.length)}</strong></p>
          <button className="button" type="submit" form="apply" disabled={sending}>{sending ? "신청하는 중" : "예약 신청하기"}</button>
        </div>
      </div>
    </>
  );
}

export default function ApplyPage() {
  return <Suspense fallback={<Loading />}><ApplyForm /></Suspense>;
}
