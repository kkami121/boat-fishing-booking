import type { Metadata, Viewport } from "next";
import { Do_Hyeon, IBM_Plex_Sans_KR } from "next/font/google";
import "./globals.css";

const sign = Do_Hyeon({ weight: "400", preload: false, variable: "--font-sign" });
const body = IBM_Plex_Sans_KR({ weight: ["400", "500", "700"], preload: false, variable: "--font-body" });

export const metadata: Metadata = {
  title: "선상낚시 예약",
  description: "배와 날짜를 고르고 원하는 자리를 바로 신청하는 선상낚시 예약 시연용 웹",
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#0d4152", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${sign.variable} ${body.variable}`}>
      <body>
        <div className="phone">
          <p className="demo-note">시연용 화면입니다. 배와 일정은 예시입니다.</p>
          {children}
        </div>
      </body>
    </html>
  );
}
