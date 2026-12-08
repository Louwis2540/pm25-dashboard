# เว็บไซต์กลุ่มงานโรคจากการประกอบอาชีพและสิ่งแวดล้อม สคร.7

ขั้นที่ 2: สถาปัตยกรรมระบบและโครงข้อมูล · ร่าง 8 ธ.ค. 2569 · ต่อจาก [platform-concepts.md](platform-concepts.md) (เลือกแนวคิด D)

---

## 1. สรุปสิ่งที่ตัดสินใจแล้ว

| เรื่อง | ข้อสรุป |
|---|---|
| แนวคิด | D: ศูนย์รวมรายกลุ่มโรค + คลังข้อมูล ปรับเป็นเว็บประจำกลุ่มงาน |
| ส่วนสาธารณะ | ยังมี: แดชบอร์ด PM2.5 และหัวข้ออื่นที่จะเพิ่ม |
| ส่วนภายใน | คลังข้อมูล รวมแพลตฟอร์ม/โปรแกรม หน้า "งานของฉัน" |
| "งานของฉัน" | งาน/โครงการที่ได้รับมอบหมาย พร้อมสถานะ + ตัวชี้วัด (KPI) |
| ผู้ใช้ | 3 ระดับ: คนในกลุ่มงาน (6 คน) · เจ้าหน้าที่ สคร.7 · สสจ./สสอ. เขต 7 (ตีความจากคำตอบข้อ 2 ว่ารวมทั้งหมด แต่สิทธิ์ต่างกัน) |
| ผู้ดูแลระบบ | 1 คน (Louis) |
| การล็อกอิน | LINE และ ThaID |

---

## 2. ระดับผู้ใช้และสิทธิ์

| ระดับ | ใคร | ต้องล็อกอิน |
|---|---|---|
| `public` | ประชาชนทั่วไป | ไม่ |
| `partner` | สสจ. สสอ. ในเขต 7 | ใช่ |
| `staff` | เจ้าหน้าที่ สคร.7 นอกกลุ่มงาน | ใช่ |
| `member` | คนในกลุ่มงาน 6 คน | ใช่ |
| `admin` | ผู้ดูแลระบบ | ใช่ |

| สิ่งที่ทำได้ | public | partner | staff | member | admin |
|---|:-:|:-:|:-:|:-:|:-:|
| ดูแดชบอร์ดและข้อมูลสาธารณะ | ✓ | ✓ | ✓ | ✓ | ✓ |
| ดาวน์โหลดข้อมูลระดับ partner (เฉพาะจังหวัดตัวเอง) | | ✓ | ✓ | ✓ | ✓ |
| ดูข้อมูลภายใน สคร.7 และรายการแพลตฟอร์มภายใน | | | ✓ | ✓ | ✓ |
| หน้า "งานของฉัน" แก้สถานะงาน รายงานผล KPI ของตัวเอง | | | | ✓ | ✓ |
| ดูงานและ KPI ของทั้งกลุ่มงาน | | | | ✓ | ✓ |
| เพิ่ม/แก้ชุดข้อมูลและแพลตฟอร์ม | | | | ✓ (ของที่ตัวเองดูแล) | ✓ |
| อนุมัติผู้ใช้ กำหนดสิทธิ์ มอบหมายงาน อนุมัติผล KPI | | | | | ✓ |

**การสมัคร:** ใครก็ล็อกอินด้วย LINE หรือ ThaID ได้ แต่บัญชีจะอยู่สถานะ "รออนุมัติ" จนกว่าผู้ดูแลจะยืนยันตัวตนและกำหนดระดับให้ ระหว่างนั้นเห็นเท่าระดับ `public`

---

## 3. แผนผังเว็บไซต์ (sitemap)

```mermaid
flowchart TB
  ROOT["หน้าแรก<br/>ภาพรวมกลุ่มงาน + หัวข้อ"]
  subgraph PUB["ส่วนสาธารณะ"]
    T1["PM2.5<br/>(แดชบอร์ดเดิม)"]
    T2["หัวข้ออื่น<br/>สารเคมี ความร้อน ฯลฯ"]
    OD["คลังข้อมูลสาธารณะ"]
    AB["เกี่ยวกับกลุ่มงาน"]
  end
  LOGIN["เข้าสู่ระบบ<br/>LINE · ThaID"]
  subgraph APP["ส่วนภายใน /app"]
    ME["งานของฉัน<br/>งานที่ต้องทำ · KPI · กำหนดส่ง"]
    PJ["โครงการและงานของกลุ่ม"]
    KPI["KPI กลุ่มงาน<br/>รอบ 3/6/9/12 เดือน"]
    DS["คลังข้อมูลภายใน"]
    PF["แพลตฟอร์มและโปรแกรม"]
    ADM["ผู้ดูแลระบบ<br/>ผู้ใช้ · สิทธิ์ · บันทึกการใช้งาน"]
  end
  ROOT --> PUB
  ROOT --> LOGIN --> APP
```

---

## 4. สถาปัตยกรรมระบบ

```mermaid
flowchart LR
  U["ผู้ใช้<br/>เบราว์เซอร์ · มือถือ"] --> WEB

  subgraph WEB["เว็บแอป Express (ต่อยอด server.js เดิม)"]
    PUBR["เส้นทางสาธารณะ<br/>หน้าเดิม + /api/pm25 ฯลฯ"]
    AUTH["โมดูลล็อกอิน<br/>LINE · ThaID (OIDC)"]
    MW["ตรวจสิทธิ์<br/>ตามระดับผู้ใช้"]
    APPR["API ภายใน /api/app/*"]
    AUTH --> MW --> APPR
  end

  APPR --> PG[("PostgreSQL<br/>ผู้ใช้ งาน KPI ชุดข้อมูล")]
  APPR --> FS[("ที่เก็บไฟล์<br/>ไฟล์ชุดข้อมูล")]
  PUBR --> SQ[("SQLite เดิม<br/>ประวัติจุดความร้อน")]
  PUBR --> EXT["แหล่งเดิม<br/>Google Sheet · HDC · Air4Thai · GISTDA"]
  AUTH <--> IDP["LINE Login · ThaID"]
  APPR --> LN["LINE OA<br/>เตือนกำหนดส่งงาน/KPI"]
```

**ข้อเสนอด้านเทคนิค**

| ส่วน | ข้อเสนอ | เหตุผล |
|---|---|---|
| เว็บแอป | ใช้ Express ตัวเดิม แยกโค้ดส่วนภายในไว้ในโฟลเดอร์ใหม่ | ไม่ต้องดูแลสองระบบ ใช้โฮสต์เดิมได้ |
| หน้าเว็บภายใน | HTML + JavaScript แบบเดียวกับหน้าเดิม ไม่ใช้ framework | ทีมเดียวดูแลได้ ไม่ต้องมีขั้นตอน build |
| ฐานข้อมูล | **PostgreSQL แบบ managed** (มีสำรองข้อมูลอัตโนมัติ) | ไฟล์ SQLite ตอนนี้อยู่ในโฟลเดอร์แอปบน Render ซึ่งไม่ได้ผูกดิสก์ถาวรไว้ใน `render.yaml` จึงอาจหายเมื่อ deploy ใหม่ ข้อมูลงานและ KPI หายไม่ได้ |
| ทางเลือกฐานข้อมูลที่ถูกกว่า | SQLite บนดิสก์ถาวรของ Render + สำรองไฟล์ทุกวัน | พอสำหรับผู้ใช้หลักสิบคน แต่ต้องตั้งการสำรองเอง |
| ไม่แนะนำ | Google Sheet เป็นฐานข้อมูลส่วนภายใน | คุมสิทธิ์รายแถวไม่ได้ และไม่เหมาะกับข้อมูลรายบุคคล |
| เซสชัน | คุกกี้ `httpOnly` + `Secure` + `SameSite=Lax` เก็บเซสชันในฐานข้อมูล | ปลอดภัยกว่าเก็บโทเค็นในเบราว์เซอร์ |
| แจ้งเตือน | LINE OA ที่มีอยู่แล้ว | ผู้ใช้ทั้ง 6 คนใช้ LINE อยู่แล้ว |

---

## 5. การล็อกอิน

**LINE Login:** สร้างช่อง LINE Login ใน LINE Developers ใต้บัญชีเดียวกับ LINE OA เดิม ทำได้ทันที

**ThaID:** หน่วยงานต้องยื่นขอเชื่อมต่อกับกรมการปกครองก่อน และต้องรออนุมัติ จึงเสนอให้เปิดใช้ LINE ก่อน แล้วเพิ่ม ThaID เมื่อได้รับอนุมัติ ผู้ใช้หนึ่งคนผูกได้ทั้งสองบัญชี

```mermaid
sequenceDiagram
  participant U as ผู้ใช้
  participant W as เว็บกลุ่มงาน
  participant P as LINE / ThaID
  participant A as ผู้ดูแลระบบ
  U->>W: กด "เข้าสู่ระบบ"
  W->>P: ส่งไปหน้าล็อกอิน (พร้อม state กันปลอม)
  P->>U: ยืนยันตัวตน
  P->>W: ส่งรหัสกลับ
  W->>P: แลกรหัสเป็นข้อมูลผู้ใช้
  alt เคยอนุมัติแล้ว
    W->>U: เข้าระบบตามระดับสิทธิ์
  else ผู้ใช้ใหม่
    W->>A: แจ้งเตือน "มีผู้ขอเข้าใช้"
    W->>U: แสดง "รออนุมัติ"
    A->>W: อนุมัติ + กำหนดระดับและหน่วยงาน
  end
```

**ข้อมูลส่วนบุคคลจาก ThaID:** เก็บเฉพาะรหัสอ้างอิงผู้ใช้ (`sub`) ในรูปค่าแฮช ไม่เก็บเลขประจำตัวประชาชน วันเกิด หรือที่อยู่

---

## 6. โครงข้อมูล

```mermaid
erDiagram
  ORG_UNITS ||--o{ USERS : "สังกัด"
  USERS ||--o{ IDENTITIES : "ล็อกอินด้วย"
  USERS ||--o{ PROJECTS : "รับผิดชอบ"
  PROJECTS ||--o{ TASKS : "มี"
  USERS ||--o{ TASKS : "ได้รับมอบหมาย"
  USERS ||--o{ KPIS : "รับผิดชอบ"
  KPIS ||--o{ KPI_RESULTS : "ผลรายรอบ"
  USERS ||--o{ DATASETS : "ดูแล"
  DATASETS ||--o{ DATASET_FILES : "มีไฟล์"
  USERS ||--o{ PLATFORMS : "ดูแล"
  USERS ||--o{ AUDIT_LOG : "กระทำ"

  ORG_UNITS {
    int id PK
    text name "กลุ่มงาน, สสจ.ขอนแก่น ฯลฯ"
    text type "group | odpc | pho | dho"
    text province_code
  }
  USERS {
    int id PK
    text display_name
    text position
    text role "public|partner|staff|member|admin"
    int org_unit_id FK
    text status "pending|active|disabled"
    timestamp created_at
  }
  IDENTITIES {
    int id PK
    int user_id FK
    text provider "line | thaid"
    text subject_hash
    timestamp linked_at
  }
  PROJECTS {
    int id PK
    text name
    int fiscal_year "ปีงบประมาณ เช่น 2570"
    int owner_id FK
    text status "plan|doing|done|cancelled"
    date start_date
    date end_date
  }
  TASKS {
    int id PK
    int project_id FK
    text title
    int assignee_id FK
    text status "todo|doing|blocked|done"
    int progress_pct
    date due_date
    timestamp updated_at
  }
  KPIS {
    int id PK
    text code
    text name
    int fiscal_year
    int owner_id FK
    text unit "ร้อยละ, ราย, แห่ง"
    numeric target
    text direction "higher | lower"
    text data_source
  }
  KPI_RESULTS {
    int id PK
    int kpi_id FK
    text period "Q1..Q4 = รอบ 3/6/9/12 เดือน"
    numeric numerator
    numeric denominator
    numeric value
    text status "draft|submitted|approved"
    int reported_by FK
    timestamp reported_at
  }
  DATASETS {
    int id PK
    text title
    text topic "pm25, pesticide, heat ฯลฯ"
    text description
    int owner_id FK
    text access_level "public|partner|staff|member"
    text update_frequency
    text source
    date last_updated
  }
  DATASET_FILES {
    int id PK
    int dataset_id FK
    text url
    text format "csv, xlsx, geojson"
    text version
    timestamp uploaded_at
  }
  PLATFORMS {
    int id PK
    text name
    text url
    text description
    text access_level
    int owner_id FK
  }
  AUDIT_LOG {
    int id PK
    int user_id FK
    text action
    text entity
    int entity_id
    timestamp at
  }
```

**หมายเหตุ**
- ปีงบประมาณเริ่ม 1 ต.ค. รอบรายงาน KPI เป็น 3/6/9/12 เดือนตามแบบที่ใช้ในกระทรวง
- ผลรายงาน KPI มี 3 สถานะ: ร่าง → ส่งแล้ว → ผู้ดูแลอนุมัติ ค่าที่อนุมัติแล้วแก้ไม่ได้ ถ้าต้องแก้ต้องส่งใหม่และบันทึกประวัติไว้
- `partner` เห็นข้อมูลเฉพาะจังหวัดตาม `org_units.province_code` ของตัวเอง
- ทุกการแก้ไขข้อมูลภายในบันทึกลง `AUDIT_LOG`

---

## 7. API ส่วนภายใน (ร่าง)

| เส้นทาง | ใช้ทำอะไร | ระดับขั้นต่ำ |
|---|---|---|
| `GET /auth/line` · `/auth/thaid` · `/auth/callback/:provider` · `POST /auth/logout` | ล็อกอินและออกจากระบบ | — |
| `GET /api/app/me` | ข้อมูลผู้ใช้ งานและ KPI ของตัวเอง | member |
| `GET/POST/PATCH /api/app/projects` · `/api/app/tasks` | โครงการและงาน (member แก้ได้เฉพาะงานของตัวเอง) | member |
| `GET /api/app/kpis` · `POST /api/app/kpis/:id/results` | ดู KPI และรายงานผลรายรอบ | member |
| `POST /api/app/kpis/:id/results/:rid/approve` | อนุมัติผล KPI | admin |
| `GET /api/app/datasets` · `GET /api/app/datasets/:id/files` | คลังข้อมูล กรองตามสิทธิ์ | partner |
| `GET /api/app/platforms` | รายการแพลตฟอร์มและโปรแกรม กรองตามสิทธิ์ | staff |
| `GET/PATCH /api/app/admin/users` | อนุมัติผู้ใช้ กำหนดระดับ | admin |
| `GET /api/app/admin/audit` | บันทึกการใช้งาน | admin |

---

## 8. ความปลอดภัยและ PDPA

- ตรวจสิทธิ์ที่ฝั่ง server ทุกคำขอ ไม่พึ่งการซ่อนปุ่มในหน้าเว็บ
- ตรวจว่าผู้ใช้เป็นเจ้าของรายการก่อนแก้ไข เช่น member แก้ได้เฉพาะงานที่ตัวเองได้รับมอบหมาย
- เก็บข้อมูลส่วนบุคคลเท่าที่จำเป็น: ชื่อที่แสดง ตำแหน่ง หน่วยงาน
- ใช้ HTTPS ทั้งหมด ข้อมูลลับ (LINE secret, ThaID secret, รหัสฐานข้อมูล) เก็บใน Environment ของโฮสต์เท่านั้น
- มีหน้าแจ้งความเป็นส่วนตัว และให้ผู้ใช้ขอลบบัญชีได้
- สำรองฐานข้อมูลทุกวัน และทดลองกู้คืนอย่างน้อยไตรมาสละครั้ง

---

## 9. ลำดับการพัฒนา

| ระยะ | สิ่งที่ได้ |
|---|---|
| 1 พื้นฐาน | ฐานข้อมูล PostgreSQL · ล็อกอินด้วย LINE · ระบบอนุมัติผู้ใช้และสิทธิ์ · หน้ารวมแพลตฟอร์ม · คลังข้อมูล (ชื่อ คำอธิบาย ลิงก์) |
| 2 งานของฉัน | โครงการและงาน · KPI และรอบรายงาน · เตือนกำหนดส่งผ่าน LINE |
| 3 ขยายผู้ใช้ | เปิดให้ สสจ./สสอ. · ThaID (เมื่อกรมการปกครองอนุมัติ) · เพิ่มหัวข้อสาธารณะใหม่ |
| 4 อัตโนมัติ | ดึงค่า KPI ที่มีใน HDC มาเติมให้อัตโนมัติ |

---

## 10. เรื่องที่ยังต้องตัดสินใจ

1. **โฮสต์:** ใช้ Render ต่อ หรือย้ายไปเซิร์ฟเวอร์ของหน่วยงาน (ใน repo มีโฟลเดอร์ `api/*.php` ที่ดูเหมือนเตรียมไว้สำหรับโฮสต์ PHP) ถ้าใช้ Render ต้องมีงบสำหรับฐานข้อมูลรายเดือน
2. **ฐานข้อมูล:** PostgreSQL แบบ managed (แนะนำ) หรือ SQLite บนดิสก์ถาวร
3. **รายการ KPI:** มาจากคำรับรองการปฏิบัติราชการ หรือแผนของกลุ่มงาน และมีกี่ตัว
4. **ไฟล์ชุดข้อมูล:** เก็บบนเว็บนี้ หรือเก็บใน Google Drive ของหน่วยงานแล้วใส่ลิงก์
5. **ThaID:** หน่วยงานเคยยื่นขอเชื่อมต่อกับกรมการปกครองแล้วหรือยัง
