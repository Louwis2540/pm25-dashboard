/**
 * ตั้ง Rich Menu ของ LINE OA "แจ้งเตือน pm 2.5" ผ่าน Messaging API — กดรันครั้งเดียวจบ
 * ไม่ต้องลากช่อง/ใส่ลิงก์ใน LINE OA Manager
 *
 * วิธีใช้
 *   1. วางไฟล์นี้ในโปรเจกต์ Apps Script เดิม (pm.2.5) ที่ตั้ง LINE_ACCESS_TOKEN ไว้แล้ว
 *   2. เลือกฟังก์ชัน setupRichMenu แล้วกด "เรียกใช้"
 *   3. เปิดแชท OA ในมือถือ ปิด-เปิดแชทใหม่ จะเห็นเมนูใหม่
 *
 * ใช้ secret_() จาก line_report.gs (อ่าน token จาก Script Properties — ไม่มี token ในไฟล์นี้)
 */
const RM_SITE = 'https://pm25-dashboard-ex8l.onrender.com';
const RM_IMAGE = RM_SITE + '/img/richmenu-v2.jpg';   // 2500×1686

function setupRichMenu() {
  const tok = secret_('LINE_ACCESS_TOKEN');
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
    headers: { Authorization: 'Bearer ' + secret_('LINE_ACCESS_TOKEN') }
  });
  JSON.parse(r.getContentText()).richmenus.forEach(m => Logger.log(m.richMenuId + '  ' + m.name));
}
