"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function BackBar({ href, label }: { href: string; label: string }) {
  return (
    <header className="backbar">
      <Link href={href}>
        <svg width="11" height="18" viewBox="0 0 11 18" aria-hidden="true">
          <path d="M9.5 1.5 2 9l7.5 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
        </svg>
        {label}
      </Link>
    </header>
  );
}

export function TabBar() {
  const path = usePathname();
  const tabs = [
    { href: "/", label: "출조 찾기", on: path === "/" },
    { href: "/bookings/", label: "내 예약", on: path.startsWith("/booking") },
  ];
  return (
    <nav className="tabbar" aria-label="주 메뉴">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.on ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function Loading() {
  return <p className="blank" role="status">불러오는 중입니다.</p>;
}

export function Missing({ text }: { text: string }) {
  return (
    <div className="blank">
      <p>{text}</p>
      <Link className="button" href="/">출조 찾기</Link>
    </div>
  );
}
