"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BackBar, Loading, Missing } from "@/components/chrome";
import { DeckPlan } from "@/components/deck";
import { getTrip } from "@/lib/api";
import { dateLabel, seatList, won } from "@/lib/format";
import { useData } from "@/lib/use-data";

const MAX_SEATS = 4;

function TripView() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const lostParam = params.get("lost");
  const { data: trip, error } = useData(id, () => getTrip(id));
  const [selected, setSelected] = useState<number[]>([]);
  const [notice, setNotice] = useState(
    lostParam ? `${lostParam.split(",").join("번, ")}번은 방금 다른 신청이 먼저 들어왔습니다. 다른 자리를 골라 주세요.` : "",
  );

  // 고르는 사이에 다른 신청이 들어온 좌석은 선택에서 뺀다.
  useEffect(() => {
    if (!trip) return;
    const lost = selected.filter((no) => trip.seats[no - 1].state !== "free");
    if (!lost.length) return;
    setSelected(selected.filter((no) => !lost.includes(no)));
    setNotice(`${seatList(lost)}은 방금 다른 신청이 먼저 들어왔습니다. 다른 자리를 골라 주세요.`);
  }, [trip, selected]);

  if (error) return <Missing text="출조 일정을 찾을 수 없습니다. 일정이 끝났거나 주소가 잘못됐습니다." />;
  if (!trip) return <Loading />;

  const { boat } = trip;
  const free = trip.seats.filter((s) => s.state === "free").length;

  const toggle = (no: number) => {
    if (selected.includes(no)) {
      setNotice("");
      setSelected(selected.filter((s) => s !== no));
    } else if (selected.length >= MAX_SEATS) {
      setNotice(`한 번에 ${MAX_SEATS}자리까지 신청할 수 있습니다.`);
    } else {
      setNotice("");
      setSelected([...selected, no].sort((a, b) => a - b));
    }
  };

  return (
    <>
      <BackBar href={`/?date=${trip.date}`} label="출조 찾기" />
      <main className="with-action">
        <section className="trip-info">
          <h1 className="boat-name">{boat.name}</h1>
          <p>{dateLabel(trip.date)}, {boat.port}</p>
          <dl>
            <div><dt>출항</dt><dd>{boat.departs}</dd></div>
            <div><dt>입항</dt><dd>{boat.returns}</dd></div>
            <div><dt>어종</dt><dd>{boat.species}</dd></div>
            <div><dt>1인 요금</dt><dd>{won(boat.price)}</dd></div>
            <div><dt>포함</dt><dd>{boat.includes}</dd></div>
          </dl>
        </section>

        <section className="water" aria-label="좌석 고르기">
          <h2>{free ? `${free}자리 남았습니다` : "만석입니다"}</h2>
          <ul className="legend">
            <li><i className="free" />빈자리</li>
            <li><i className="picked" />고른 자리</li>
            <li><i className="taken" />예약됨</li>
            <li><i className="mine" />내 예약</li>
          </ul>
          <DeckPlan seats={trip.seats} selected={selected} onToggle={toggle} />
        </section>
      </main>

      <div className="action">
        <p className="notice" role="alert">{notice}</p>
        <div className="action-row">
          <p aria-live="polite">
            {selected.length ? (
              <><span>{seatList(selected)}</span><strong>{won(boat.price * selected.length)}</strong></>
            ) : (
              <span>{free ? "앉을 자리를 눌러 주세요" : "다른 날짜를 찾아보세요"}</span>
            )}
          </p>
          <button className="button" type="button" disabled={!selected.length} onClick={() => router.push(`/apply/?id=${trip.id}&seats=${selected.join(",")}`)}>
            {selected.length ? `${selected.length}자리 고르기 완료` : "자리 고르기"}
          </button>
        </div>
      </div>
    </>
  );
}

export default function TripPage() {
  return <Suspense fallback={<Loading />}><TripView /></Suspense>;
}
