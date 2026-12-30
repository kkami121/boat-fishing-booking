import { fromKey, toKey } from "./format";
import type { Boat } from "./types";

// 시연용 예시 자료. 항구는 실제 지명이고 배 이름, 시간, 요금은 지어낸 값이다.
export const BOATS: Boat[] = [
  { id: "haemaru", name: "해마루호", region: "서해", port: "인천 남항", species: "우럭", capacity: 18, price: 120000, departs: "05:00", returns: "16:00", includes: "점심, 미끼" },
  { id: "baramgil", name: "바람길호", region: "서해", port: "태안 신진도항", species: "대구", capacity: 20, price: 140000, departs: "04:30", returns: "16:30", includes: "점심" },
  { id: "dolsan", name: "돌산별호", region: "남해", port: "여수 국동항", species: "열기", capacity: 16, price: 130000, departs: "04:00", returns: "15:00", includes: "아침, 미끼" },
  { id: "jisepo", name: "너울호", region: "남해", port: "거제 지세포항", species: "볼락", capacity: 14, price: 110000, departs: "05:30", returns: "14:30", includes: "미끼" },
  { id: "mireu", name: "미르호", region: "동해", port: "고성 공현진항", species: "대구", capacity: 16, price: 100000, departs: "06:00", returns: "13:00", includes: "점심" },
];

export const DAYS_AHEAD = 14;

function hash(text: string) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** 내일부터 2주. 언제 열어도 일정이 보이도록 오늘을 기준으로 만든다. */
export function upcomingDates(today = new Date()) {
  return Array.from({ length: DAYS_AHEAD }, (_, i) =>
    toKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1 + i)),
  );
}

const isWeekend = (date: string) => [0, 6].includes(fromKey(date).getDay());

export const sails = (boatId: string, date: string) =>
  isWeekend(date) || hash(`${boatId}/${date}`) < 0.75;

/** 다른 손님이 이미 잡은 것으로 보여 줄 좌석인지. 같은 날짜와 배라면 늘 같은 값이다. */
export function takenByOthers(boatId: string, date: string, seat: number) {
  const base = isWeekend(date) ? 0.62 : 0.3;
  const crowd = base + hash(`crowd/${boatId}/${date}`) * 0.3;
  return hash(`${boatId}/${date}/${seat}`) < crowd;
}
