import type { Seat } from "@/lib/types";

const W = 300;
const ROW = 56;
const BOW = 128;
const STERN = 52;

/** 목록용 작은 좌석도. 뱃머리가 오른쪽을 향한다. */
export function MiniDeck({ seats }: { seats: Seat[] }) {
  const rows = seats.length / 2;
  const w = rows * 12 + 26;
  const free = seats.filter((s) => s.state === "free").length;
  return (
    <svg className="minideck" width={w} height="38" viewBox={`0 0 ${w} 38`} role="img" aria-label={`${seats.length}자리 중 ${free}자리 남음`}>
      <path d={`M4 1H${w - 26}Q${w - 8} 3 ${w - 1} 19Q${w - 8} 35 ${w - 26} 37H4Q1 37 1 34V4Q1 1 4 1Z`} className="minideck-hull" />
      {seats.map((s) => {
        const port = s.no <= rows;
        const row = port ? s.no - 1 : s.no - rows - 1; // 0 = 뱃머리 쪽
        return (
          <rect key={s.no} x={6 + (rows - 1 - row) * 12} y={port ? 5 : 23} width="9" height="10" rx="2" className={`mini-${s.state}`} />
        );
      })}
    </svg>
  );
}

/** 위에서 내려다본 배. 왼쪽 난간이 1번부터, 오른쪽 난간이 그다음 번호다. */
export function DeckPlan({
  seats,
  selected,
  onToggle,
}: {
  seats: Seat[];
  selected: number[];
  onToggle: (no: number) => void;
}) {
  const rows = seats.length / 2;
  const h = BOW + rows * ROW + STERN;
  const cabinTop = BOW + ROW;
  const cabinH = Math.round(rows * 0.5) * ROW - 8;

  return (
    <div className="deck" style={{ width: W, height: h }}>
      <svg width={W} height={h} viewBox={`0 0 ${W} ${h}`} aria-hidden="true">
        <path className="hull" d={`M150 2C206 26 296 74 298 ${BOW + 14}V${h - 34}Q298 ${h - 2} 266 ${h - 2}H34Q2 ${h - 2} 2 ${h - 34}V${BOW + 14}C4 74 94 26 150 2Z`} />
        <path className="planks" d={`M150 18C200 40 286 82 288 ${BOW + 16}V${h - 36}Q288 ${h - 12} 264 ${h - 12}H36Q12 ${h - 12} 12 ${h - 36}V${BOW + 16}C14 82 100 40 150 18Z`} />
        <rect className="cabin" x="98" y={cabinTop} width="104" height={cabinH} rx="10" />
        <path className="windshield" d={`M108 ${cabinTop + 30}Q150 ${cabinTop + 4} 192 ${cabinTop + 30}V${cabinTop + 42}Q150 ${cabinTop + 20} 108 ${cabinTop + 42}Z`} />
        <text x="150" y={cabinTop + cabinH / 2 + 22}>조타실</text>
        <text x="150" y="88">뱃머리</text>
        <text x="150" y={h - 28}>배꼬리</text>
      </svg>
      {seats.map((s) => {
        const port = s.no <= rows;
        const row = port ? s.no - 1 : s.no - rows - 1;
        const on = selected.includes(s.no);
        const note = s.state === "taken" ? "예약된 자리" : s.state === "mine" ? "내가 신청한 자리" : "빈자리";
        return (
          <button
            key={s.no}
            type="button"
            className={`seat ${s.state} ${port ? "port" : "starboard"}`}
            style={{ top: BOW + row * ROW }}
            disabled={s.state !== "free"}
            aria-pressed={s.state === "free" ? on : undefined}
            aria-label={`${port ? "왼쪽" : "오른쪽"} ${s.no}번, ${note}`}
            onClick={() => onToggle(s.no)}
          >
            {s.no}
          </button>
        );
      })}
    </div>
  );
}
