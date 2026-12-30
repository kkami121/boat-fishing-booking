"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { BackBar, Loading, Missing } from "@/components/chrome";
import { createBooking, getTrip } from "@/lib/api";
import { dateLabel, formatPhone, seatList, won } from "@/lib/format";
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
  const [errors, setErrors] = useState<{ name?: string; phone?: string; agree?: string; form?: string }>({});
  const [agreed, setAgreed] = useState(false);
  const [sending, setSending] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const agreeRef = useRef<HTMLInputElement>(null);
  const phoneNumber = formatPhone(phone);

  if (error || !seats.length) return <Missing text="신청할 자리를 찾을 수 없습니다. 배와 자리를 다시 골라 주세요." />;
  if (!trip) return <Loading />;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    const found = {
      name: name.trim() ? undefined : "예약하는 분의 이름을 적어 주세요.",
      phone: phoneNumber ? undefined : "휴대폰 번호를 010-1234-5678처럼 적어 주세요.",
      agree: agreed ? undefined : "개인정보 수집에 동의해야 예약을 신청할 수 있습니다.",
    };
    setErrors(found);
    if (found.name) return nameRef.current?.focus();
    if (!phoneNumber) return phoneRef.current?.focus();
    if (found.agree) {
      agreeRef.current?.focus({ preventScroll: true });
      // 아래에 고정된 신청 버튼에 가리지 않게 가운데로 옮긴다.
      agreeRef.current?.scrollIntoView({ block: "center" });
      return;
    }

    setSending(true);
    try {
      const booking = await createBooking({
        tripId: id,
        seats,
        name: name.trim(),
        phone: phoneNumber,
        privacyAgreed: agreed,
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
          <input id="phone" ref={phoneRef} value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="010-1234-5678" aria-invalid={!!errors.phone} aria-describedby="phone-error phone-notice" />
          <p className="field-error" id="phone-error">{errors.phone}</p>
          <p className="phone-notice" id="phone-notice" aria-live="polite">
            {phoneNumber ? <><strong>{phoneNumber}</strong> 번호로 예약 알림을 보냅니다.</> : "적은 번호로 예약 알림을 보냅니다."}
            {" "}카카오톡으로 보내고, 실패하면 문자로 보냅니다.
          </p>

          <button type="button" className="text-button" onClick={() => { setName("홍길동"); setPhone("010-0000-0000"); setErrors({}); }}>
            시연용 정보로 채우기
          </button>

          <div className="agree">
            <label htmlFor="agree">
              <input id="agree" ref={agreeRef} type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setErrors({ ...errors, agree: undefined }); }} aria-invalid={!!errors.agree} aria-describedby="agree-detail agree-error" />
              개인정보 수집에 동의합니다 (필수)
            </label>
            <dl id="agree-detail">
              <div><dt>받는 것</dt><dd>이름, 휴대폰 번호</dd></div>
              <div><dt>쓰는 곳</dt><dd>예약 확인과 예약 알림</dd></div>
              <div><dt>보관 기간</dt><dd>협의해 정할 예정</dd></div>
            </dl>
            <p>동의하지 않을 수 있지만, 그러면 예약을 신청할 수 없습니다.</p>
          </div>
          <p className="field-error" id="agree-error">{errors.agree}</p>

          <p className="hint">선장이 승인하면 예약이 확정됩니다. 승인을 기다리는 동안에도 고른 자리는 잡혀 있습니다.</p>
          <p className="hint">시연 화면이라 적은 내용은 이 브라우저에만 저장되고, 알림도 실제로 보내지 않습니다.</p>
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
