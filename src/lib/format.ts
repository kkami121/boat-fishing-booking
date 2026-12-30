const DAYS = ["일", "월", "화", "수", "목", "금", "토"];

export const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function fromKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const weekday = (key: string) => DAYS[fromKey(key).getDay()];

export function dateLabel(key: string) {
  const d = fromKey(key);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAYS[d.getDay()]}요일`;
}

export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

export const seatList = (seats: number[]) => seats.map((s) => `${s}번`).join(", ");
