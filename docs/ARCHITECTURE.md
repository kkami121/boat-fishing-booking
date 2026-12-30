# 전체 아키텍처

선상낚시 예약 웹의 본 개발 구조입니다. 지금 저장소에 있는 시연용 웹은 이 구조에서 **손님용 예약 화면**만 먼저 만든 것이며, 서버와 DB는 아직 없습니다.

## 1. 시스템 구성

웹 화면과 서버를 나눕니다. 예약 규칙과 데이터는 모두 서버에 두어, 나중에 나올 안드로이드·iOS 앱도 같은 서버를 그대로 씁니다.

```mermaid
flowchart TB
  subgraph clients["화면"]
    web["휴대폰 웹<br/>Next.js, React<br/>손님 / 선장 / 관리자"]
    app["안드로이드·iOS 앱<br/>(다음 단계)"]
  end

  subgraph server["서버 (Python, FastAPI)"]
    api["REST API /api/v1"]
    auth["로그인·권한<br/>손님, 선장, 관리자"]
    trip["배·일정·좌석"]
    booking["예약·승인·취소"]
    report["조황·분석 결과"]
    worker["알림 발송 작업"]
  end

  db[("PostgreSQL<br/>좌석 중복 방지 규칙")]
  files[("파일 저장소<br/>배·조황 사진")]
  msg["알림톡·문자<br/>발송 업체"]

  web -->|HTTPS| api
  app -.->|같은 API| api
  api --> auth
  api --> trip
  api --> booking
  api --> report
  auth --> db
  trip --> db
  booking --> db
  report --> db
  report --> files
  worker -->|보낼 알림 읽기| db
  worker --> msg
```

| 영역 | 기술 | 고른 이유 |
|---|---|---|
| 화면 | Next.js, React, TypeScript | 요청하신 기술이며, 앱을 React Native로 만들면 자료 형태와 API 호출 코드를 함께 쓸 수 있습니다. |
| 서버 | Python, FastAPI | 요청하신 기술이며, API 문서가 자동으로 만들어져 앱 개발자에게 바로 넘길 수 있습니다. |
| DB | PostgreSQL | 좌석 중복을 DB 규칙으로 막을 수 있습니다. |
| 알림 | 알림톡, 실패하면 문자 | 앱 설치 없이 받을 수 있습니다. 발송 업체는 협의해 정합니다. |

## 2. 같은 좌석의 동시 예약 방지

화면에서 빈자리로 보여도 믿지 않고, 저장하는 순간 DB가 마지막으로 판정합니다. 핵심은 **한 출조의 한 좌석에는 살아 있는 예약이 하나만 있을 수 있다**는 규칙입니다.

```sql
CREATE UNIQUE INDEX one_active_booking_per_seat
  ON booking_seats (trip_id, seat_no)
  WHERE released_at IS NULL;
```

두 손님이 같은 순간에 신청하면 DB가 한 건만 받고 다른 한 건은 거절합니다. 서버를 여러 대로 늘려도 똑같이 동작합니다.

```mermaid
sequenceDiagram
  autonumber
  actor A as 손님 A
  actor B as 손님 B
  participant S as 서버
  participant D as DB

  par 동시에 신청
    A->>S: 3번 자리 신청
  and
    B->>S: 3번 자리 신청
  end
  S->>D: A의 3번 저장
  S->>D: B의 3번 저장
  D-->>S: A 저장 성공
  D-->>S: B 거절 (이미 있는 좌석)
  S-->>A: 신청 완료, 승인 대기
  S-->>B: 방금 다른 신청이 들어왔습니다
  B->>S: 최신 좌석 다시 조회
```

함께 지키는 규칙:

- 여러 자리를 한 번에 신청하면 전부 저장되거나 전부 취소됩니다. 일부만 잡히는 경우는 없습니다.
- 신청마다 고유한 요청 번호를 붙여, 버튼을 두 번 누르거나 통신이 끊겨 다시 보내도 예약은 한 건만 생깁니다.
- 승인을 기다리는 동안에도 좌석은 잡혀 있습니다. 거절하거나 취소하면 `released_at`을 채워 좌석을 풉니다.
- 완료 기준: 같은 좌석에 100건을 동시에 신청하는 자동 시험에서 정확히 1건만 성공해야 합니다.

## 3. 예약 상태

```mermaid
stateDiagram-v2
  state "승인 대기" as pending
  state "예약 확정" as confirmed
  state "거절됨" as rejected
  state "취소됨" as cancelled

  [*] --> pending: 손님이 신청 (좌석 잡힘)
  pending --> confirmed: 선장이 승인 (알림 발송)
  pending --> rejected: 선장이 거절 (좌석 풀림)
  pending --> cancelled: 손님이 취소 (좌석 풀림)
  confirmed --> cancelled: 취소 또는 출항 취소 (좌석 풀림)
```

상태를 바꿀 때는 지금 상태가 맞는지 서버가 함께 확인합니다. 손님이 취소하는 순간 선장이 승인하더라도 먼저 처리된 한쪽만 반영됩니다.

## 4. 데이터 구조

```mermaid
erDiagram
  USERS ||--o{ BOATS : "선장이 소유"
  USERS ||--o{ BOOKINGS : "손님이 신청"
  BOATS ||--o{ BOAT_SEATS : "좌석 배치"
  BOATS ||--o{ TRIPS : "출조 일정"
  BOATS ||--o{ CATCH_REPORTS : "조황"
  TRIPS ||--o{ BOOKINGS : "예약"
  TRIPS ||--o{ BLOCKED_SEATS : "선장이 막은 좌석"
  TRIPS ||--o{ BOOKING_SEATS : "좌석 점유"
  BOOKINGS ||--|{ BOOKING_SEATS : "신청 좌석"
  BOOKINGS ||--o{ NOTIFICATIONS : "알림"

  USERS {
    uuid id PK
    string role "손님, 선장, 관리자"
    string name
    string phone
  }
  BOATS {
    uuid id PK
    uuid captain_id FK
    string name
    string port
  }
  BOAT_SEATS {
    uuid boat_id FK
    int seat_no
    string side "왼쪽, 오른쪽"
    int position
  }
  TRIPS {
    uuid id PK
    uuid boat_id FK
    timestamptz departs_at
    timestamptz returns_at
    string species
    int price
    string status
  }
  BLOCKED_SEATS {
    uuid trip_id FK
    int seat_no
  }
  BOOKINGS {
    uuid id PK
    uuid trip_id FK
    uuid customer_id FK
    string status
    int total_price
    uuid request_key UK
    timestamptz created_at
  }
  BOOKING_SEATS {
    uuid booking_id FK
    uuid trip_id FK
    int seat_no
    timestamptz released_at "비어 있으면 점유 중"
  }
  CATCH_REPORTS {
    uuid id PK
    uuid boat_id FK
    date caught_on
    string body
  }
  NOTIFICATIONS {
    uuid id PK
    uuid booking_id FK
    string kind
    string status
    timestamptz sent_at
  }
```

선장이 좌석을 막는 일과 손님이 신청하는 일이 겹치지 않도록, 두 작업 모두 해당 출조(`TRIPS`) 행을 먼저 잠근 뒤 처리합니다.

## 5. 주요 API

| 쓰는 사람 | 요청 | 하는 일 |
|---|---|---|
| 손님 | `GET /api/v1/trips?date=&region=` | 날짜별 출조와 남은 자리 |
| 손님 | `GET /api/v1/trips/{id}` | 출조 정보와 좌석 상태 |
| 손님 | `POST /api/v1/bookings` | 예약 신청. 좌석이 겹치면 `409 SEAT_TAKEN` |
| 손님 | `GET /api/v1/me/bookings` | 내 예약 |
| 손님 | `POST /api/v1/bookings/{id}/cancel` | 예약 취소 |
| 손님 | `GET /api/v1/catch-reports` | 조황 |
| 선장 | `POST /api/v1/captain/trips` | 출조 일정 등록 |
| 선장 | `PUT /api/v1/captain/trips/{id}/blocked-seats` | 좌석 막기, 풀기 |
| 선장 | `POST /api/v1/captain/bookings/{id}/approve` | 승인 (`/reject`는 거절) |
| 선장 | `GET /api/v1/captain/analytics` | 분석 결과 화면 자료 |
| 관리자 | `GET /api/v1/admin/...` | 회원, 배, 예약 조회와 관리 |

## 6. 보안

- 권한은 화면이 아니라 서버가 요청마다 확인합니다. 선장은 자기 배의 일정과 예약만 볼 수 있습니다.
- 웹 로그인 정보는 스크립트가 읽을 수 없는 쿠키(HttpOnly, Secure)에 두고, 앱은 기기의 보안 저장소에 둡니다.
- 로그인, 인증번호, 예약 신청에는 요청 횟수 제한을 둡니다.
- 비밀 값은 저장소에 올리지 않고 서버 환경 변수로만 넣습니다.
- 이름과 전화번호는 로그에 남기지 않으며, 보관 기간이 지나면 지웁니다.
- 승인, 거절, 취소, 관리자 작업은 누가 언제 했는지 기록합니다.
- DB는 외부에서 바로 접속할 수 없게 하고 매일 백업합니다. 납품 전에 복구를 한 번 시험합니다.

## 7. 시연용 웹에서 본 개발로

```mermaid
flowchart LR
  ui["화면<br/>src/app, src/components"] --> api["자료 창구<br/>src/lib/api.ts"]
  api -->|지금| local[("브라우저 저장소<br/>+ 예시 자료")]
  api -.->|본 개발| server["FastAPI 서버"]
```

화면은 `src/lib/api.ts`의 함수로만 자료를 읽고 씁니다. 본 개발에서는 이 파일 안쪽을 서버 호출로 바꾸므로 지금 만든 예약 화면을 이어서 쓸 수 있습니다.

시연용 웹의 좌석 중복 처리는 **같은 브라우저 안에서만** 동작하는 화면 시연입니다. 서로 다른 휴대폰 사이의 중복 방지는 2번의 DB 규칙을 만들 때 완성됩니다.
