/**
 * ตั้ง Rich Menu ของ LINE OA ใหม่ (แอปเปิดดูเอง ไม่มีแจ้งเตือน) ผ่าน Messaging API — รันครั้งเดียวจบ
 * ไม่ต้องลากช่อง/ใส่ลิงก์ใน LINE OA Manager
 *
 * วิธีใช้ (โปรเจกต์ Apps Script ใหม่ แยกจาก pm.2.5 — อย่าวางในโปรเจกต์เดิม ไม่งั้นเมนู OA เก่าจะถูกเปลี่ยน)
 *   1. script.google.com → โปรเจกต์ใหม่ → วางไฟล์นี้
 *   2. ตั้งค่าโปรเจกต์ → Script Properties → เพิ่ม RICHMENU_TOKEN = channel access token ของ OA ใหม่
 *   3. เลือกฟังก์ชัน setupRichMenu แล้วกด "เรียกใช้"
 *
 * ไม่มี token ในไฟล์นี้ — อ่านจาก Script Properties
 */
const RM_SITE = 'https://pm25-dashboard-ex8l.onrender.com';
const RM_IMAGE = RM_SITE + '/img/richmenu-v2.jpg';   // 2500×1686
function rmToken_() {
  const v = PropertiesService.getScriptProperties().getProperty('RICHMENU_TOKEN');
  if (!v) throw new Error('ยังไม่ได้ตั้ง RICHMENU_TOKEN ใน Script Properties');
  return v;
}

function setupRichMenu() {
  const tok = rmToken_();
  const H = { Authorization: 'Bearer ' + tok };
  const area = (x, y, w, h, uri, label) =>
    ({ bounds: { x: x, y: y, width: w, height: h }, action: { type: 'uri', label: label, uri: uri } });

  const menu = {
    size: { width: 2500, height: 1686 },
    selected: true,
    name: 'PM2.5 เมนูฝุ่น v2',
    chatBarText: 'เมนูฝุ่น',
    areas: [
      area(0,    0,    2500, 659, RM_SITE + '/near',         'เช็กฝุ่นเรียลไทม์'),
      area(0,    659,  865,  489, RM_SITE + '/screening',    'ประเมินความเสี่ยง'),
      area(865,  659,  775,  489, RM_SITE + '/app/hospital', 'บริการใกล้บ้าน'),
      area(1640, 659,  860,  489, RM_SITE + '/app/clinic',   'คลินิกโรคจากการทำงาน'),
      area(0,    1148, 865,  538, RM_SITE + '/app/prep',     'เตรียมไปพบพยาบาล'),
      area(865,  1148, 775,  538, RM_SITE + '/app/protect',  'วิธีป้องกันตัว'),
      area(1640, 1148, 860,  538, 'tel:1422',                'สายด่วน 1422')
    ]
  };

  // 1) สร้างเมนู (ช่องกด + ลิงก์)
  let r = UrlFetchApp.fetch('https://api.line.me/v2/bot/richmenu', {
    method: 'post', contentType: 'application/json', headers: H,
    payload: JSON.stringify(menu), muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) throw new Error('สร้างเมนูไม่สำเร็จ: ' + r.getContentText());
  const id = JSON.parse(r.getContentText()).richMenuId;

  // 2) อัปโหลดรูป
  const img = UrlFetchApp.fetch(RM_IMAGE).getBlob().setContentType('image/jpeg');
  r = UrlFetchApp.fetch('https://api-data.line.me/v2/bot/richmenu/' + id + '/content', {
    method: 'post', contentType: 'image/jpeg', headers: H,
    payload: img.getBytes(), muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) throw new Error('อัปโหลดรูปไม่สำเร็จ: ' + r.getContentText());

  // 3) ตั้งเป็นเมนูหลักของทุกคน (ทับเมนูที่ตั้งใน OA Manager)
  r = UrlFetchApp.fetch('https://api.line.me/v2/bot/user/all/richmenu/' + id, {
    method: 'post', headers: H, muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) throw new Error('ตั้งเป็นเมนูหลักไม่สำเร็จ: ' + r.getContentText());

  Logger.log('✅ ตั้ง Rich Menu ใหม่แล้ว id=' + id);
}

/** ดูเมนูที่มีอยู่ทั้งหมด (ไว้เช็กหรือลบของเก่า) */
function listRichMenus() {
  const r = UrlFetchApp.fetch('https://api.line.me/v2/bot/richmenu/list', {
    headers: { Authorization: 'Bearer ' + rmToken_() }
  });
  JSON.parse(r.getContentText()).richmenus.forEach(m => Logger.log(m.richMenuId + '  ' + m.name));
}
