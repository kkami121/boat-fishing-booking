"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Loading, TabBar } from "@/components/chrome";
import { MiniDeck } from "@/components/deck";
import { listTrips } from "@/lib/api";
import { dateLabel, fromKey, weekday, won } from "@/lib/format";
import { upcomingDates } from "@/lib/mock-data";
import { useData } from "@/lib/use-data";

const REGIONS = ["전체", "서해", "남해", "동해"];

function Search({ dates }: { dates: string[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const wanted = params.get("date");
  const date = wanted && dates.includes(wanted) ? wanted : dates[0];
  const region = params.get("region") ?? "전체";
  const { data: trips } = useData(date, () => listTrips(date));
  const shown = trips?.filter((t) => region === "전체" || t.boat.region === region);

  const go = (next: { date?: string; region?: string }) =>
    router.replace(`/?${new URLSearchParams({ date, region, ...next })}`, { scroll: false });

  return (
    <>
      <div className="dates" role="group" aria-label="출조 날짜">
        {dates.map((d) => (
          <button key={d} type="button" aria-pressed={d === date} aria-label={dateLabel(d)} data-day={weekday(d)} onClick={() => go({ date: d })}>
            <span>{weekday(d)}</span>
            <strong>{fromKey(d).getDate()}</strong>
          </button>
        ))}
      </div>
      <div className="regions" role="group" aria-label="바다">
        {REGIONS.map((r) => (
          <button key={r} type="button" aria-pressed={r === region} onClick={() => go({ region: r })}>{r}</button>
        ))}
      </div>

      <h2 className="day-title">{dateLabel(date)}</h2>
      {!shown && <Loading />}
      {shown?.length === 0 && (
        <p className="blank">이날 {region === "전체" ? "" : `${region}에서 `}나가는 배가 없습니다. 다른 날짜를 골라 보세요.</p>
      )}
      <ul className="trips">
        {shown?.map((t) => {
          const free = t.seats.filter((s) => s.state === "free").length;
          return (
            <li key={t.id}>
              <Link href={`/trip/?id=${t.id}`} className="trip">
                <span className="trip-head">
                  <strong className="boat-name">{t.boat.name}</strong>
                  <span className={free === 0 ? "left none" : free <= 4 ? "left few" : "left"}>
                    {free === 0 ? "만석" : `${free}자리 남음`}
                  </span>
                </span>
                <span className="trip-meta">{t.boat.port}에서 {t.boat.departs} 출항</span>
                <span className="trip-meta">{t.boat.species} 낚시, 1인 {won(t.boat.price)}</span>
                <MiniDeck seats={t.seats} />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function Home() {
  // 날짜는 접속한 날 기준이므로 빌드 때가 아니라 브라우저에서 만든다.
  const [dates, setDates] = useState<string[]>();
  useEffect(() => setDates(upcomingDates()), []);

  return (
    <>
      <main className="with-tabs">
        <header className="masthead">
          <h1>선상낚시 예약</h1>
          <p>날짜를 고르면 그날 나가는 배와 남은 자리가 보입니다.</p>
        </header>
        <Suspense fallback={<Loading />}>{dates ? <Search dates={dates} /> : <Loading />}</Suspense>
      </main>
      <TabBar />
    </>
  );
}
