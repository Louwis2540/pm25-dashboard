/**
 * คัดกรองเชิงรุก ฝุ่น PM2.5 (SCPM-A66) — บันทึกลง Google Sheet แยกต่างหาก
 * สำนักงานป้องกันควบคุมโรคที่ 7 ขอนแก่น
 *
 * ติดตั้ง: 1) วางโค้ดนี้ใน script.google.com (โปรเจกต์ใหม่)
 *         2) เลือกฟังก์ชัน setup แล้วกด Run (อนุญาตสิทธิ์)
 *         3) Deploy > New deployment > Web app : Execute as = Me, Who has access = Anyone
 * ห้ามนำ TOKEN ไปใส่ในไฟล์หน้าเว็บหรือใน GitHub
 */

const KEEP_YEARS = 1;
const TABS = { staff: 'เจ้าหน้าที่', self: 'ประชาชน' };

// [คีย์ที่หน้าเว็บส่งมา, หัวคอลัมน์]
const FIELDS = [
  ['person_code', 'รหัสสุ่มผู้ตอบ'], ['target', 'กลุ่มที่คัดกรอง'], ['cname', 'ผู้เก็บข้อมูล'], ['cpos', 'ตำแหน่งผู้เก็บ'],
  ['ok', 'ยอมรับประกาศ'], ['par', 'ผู้ปกครองรับทราบ'],
  ['house', 'บ้านเลขที่'], ['moo', 'หมู่'], ['tb', 'ตำบล'], ['am', 'อำเภอ'], ['pv', 'จังหวัด'], ['lat', 'ละติจูด'], ['lng', 'ลองจิจูด'],
  ['pm25', 'PM2.5 ณ จุด'], ['level', 'ระดับความเสี่ยง'],
  ['age', 'อายุ'], ['sex', 'เพศ'], ['job', 'อาชีพ'], ['job_ot', 'อาชีพ (ระบุ)'],
  ['wall', 'ผนังบ้าน'], ['wall_ot', 'ผนังบ้าน (ระบุ)'], ['vent', 'การระบายอากาศ'], ['vent_ot', 'การระบายอากาศ (ระบุ)'],
  ['years', 'อยู่ในพื้นที่ (ปี)'], ['same', 'ทำงาน/เรียนอำเภอเดียวกัน'], ['o_am', 'อำเภอที่ทำงาน/เรียน'], ['o_pv', 'จังหวัดที่ทำงาน/เรียน'],
  ['work', 'ลักษณะการทำงาน'], ['hours', 'กลางแจ้ง ชม./วัน'], ['work_ot', 'ลักษณะการทำงาน (ระบุ)'],
  ['dis', 'โรคประจำตัว'], ['dis_l', 'โรคที่เป็น'], ['dis_ot', 'โรคอื่นๆ'], ['vul', 'กลุ่มเปราะบาง'],
  ['smoke', 'สูบบุหรี่'], ['hsmoke', 'คนในบ้านสูบบุหรี่'],
  ['src', 'แหล่งกำเนิดฝุ่น'], ['src_l', 'แหล่งที่พบ'], ['src_ot', 'แหล่งอื่นๆ'],
  ['resp', 'อาการทางเดินหายใจ'], ['resp_l', 'ระบุอาการหายใจ'], ['resp_ot', 'อาการหายใจอื่นๆ'],
  ['heart', 'อาการหัวใจ'], ['heart_l', 'ระบุอาการหัวใจ'], ['heart_ot', 'อาการหัวใจอื่นๆ'],
  ['eye', 'อาการทางตา'], ['eye_l', 'ระบุอาการตา'], ['eye_ot', 'อาการตาอื่นๆ'],
  ['skin', 'อาการผิวหนัง'], ['skin_l', 'ระบุอาการผิวหนัง'], ['skin_ot', 'อาการผิวหนังอื่นๆ'],
  ['treat', 'การรักษา'], ['treat_l', 'วิธีรักษา'],
  ['b0', 'เช็กค่าฝุ่นก่อนออกบ้าน'], ['b1', 'ลดเวลากิจกรรมนอกบ้าน'], ['b2', 'งดออกกำลังกายกลางแจ้ง'], ['b3', 'ปิดประตูหน้าต่าง'],
  ['b4', 'งดจุดธูปเทียนยากันยุง'], ['b5', 'งดการเผา'], ['b6', 'สวมหน้ากากผ้า/อนามัย'], ['b7', 'สวมหน้ากาก N95']
];
const HEADER = ['เลขที่', 'วันเวลาบันทึก'].concat(FIELDS.map(f => f[1]));

/** รันครั้งเดียว: สร้างชีตใหม่ + token + ตั้งเวลาลบข้อมูลครบอายุ */
function setup() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('SHEET_ID');
  const ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.create('คัดกรองเชิงรุก PM2.5 สคร.7 (ข้อมูลสุขภาพ - จำกัดสิทธิ์)');
  props.setProperty('SHEET_ID', ss.getId());
  Object.keys(TABS).forEach(k => {
    const sh = ss.getSheetByName(TABS[k]) || ss.insertSheet(TABS[k]);
    sh.getRange(1, 1, 1, HEADER.length).setValues([HEADER]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  const blank = ss.getSheetByName('Sheet1') || ss.getSheetByName('ชีต1');
  if (blank && ss.getSheets().length > 1) ss.deleteSheet(blank);
  if (!props.getProperty('TOKEN')) props.setProperty('TOKEN', Utilities.getUuid() + Utilities.getUuid());
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'purgeOld')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('purgeOld').timeBased().everyDays(1).atHour(2).create();
  Logger.log('ลิงก์ชีต: ' + ss.getUrl());
  Logger.log('TOKEN (เก็บเป็นความลับ): ' + props.getProperty('TOKEN'));
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > 20000) return json_({ ok: false, error: 'bad_request' });
    const body = JSON.parse(raw);
    const props = PropertiesService.getScriptProperties();
    if (!body.token || body.token !== props.getProperty('TOKEN')) return json_({ ok: false, error: 'unauthorized' });

    const d = body.data || {};
    const role = d.role === 'staff' ? 'staff' : d.role === 'self' ? 'self' : null;
    if (!role || d.ok !== true) return json_({ ok: false, error: 'no_consent' });
    const age = Number(d.age);
    if (d.age === '' || d.age == null || !(age >= 0 && age <= 120)) return json_({ ok: false, error: 'bad_age' });

    // ตัดข้อมูลที่ไม่ควรเก็บตามประเภทผู้กรอก
    if (role === 'self') { delete d.cname; delete d.cpos; delete d.target; delete d.par; delete d.house; }
    if (d.target === 'นักเรียน') {
      if (d.par !== true) return json_({ ok: false, error: 'no_guardian' });
      delete d.house; delete d.moo;
    }

    const no = 'SC-' + Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase();
    const row = [no, new Date()].concat(FIELDS.map(f => clean_(d[f[0]])));
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      SpreadsheetApp.openById(props.getProperty('SHEET_ID')).getSheetByName(TABS[role]).appendRow(row);
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true, no: no });
  } catch (err) {
    console.error(err && err.message);
    return json_({ ok: false, error: 'server_error' });
  }
}

/** ลบแถวที่เก็บครบ 1 ปี (ทำงานอัตโนมัติทุกวันประมาณตี 2) */
function purgeOld() {
  const cut = new Date();
  cut.setFullYear(cut.getFullYear() - KEEP_YEARS);
  removeRows_(row => row[1] instanceof Date && row[1] <= cut);
}

/** เมื่อมีผู้ขอลบข้อมูล: ใส่เลขที่ในบรรทัด NO แล้วกด Run */
function deleteByNo() {
  const NO = '';
  if (!NO) throw new Error('ใส่เลขที่แบบคัดกรองในตัวแปร NO ก่อน');
  Logger.log('ลบแล้ว ' + removeRows_(row => row[0] === NO) + ' แถว');
}

function removeRows_(match) {
  const ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  let n = 0;
  try {
    Object.keys(TABS).forEach(k => {
      const sh = ss.getSheetByName(TABS[k]);
      const v = sh.getDataRange().getValues();
      for (let i = v.length - 1; i >= 1; i--) {
        if (match(v[i])) { sh.deleteRow(i + 1); n++; }
      }
    });
  } finally {
    lock.releaseLock();
  }
  return n;
}

// กันสูตรแฝงในช่องข้อความ และจำกัดความยาว
function clean_(x) {
  if (x === undefined || x === null) return '';
  if (typeof x === 'boolean') return x ? 'ใช่' : 'ไม่';
  if (typeof x === 'number') return x;
  let s = Array.isArray(x) ? x.join('; ') : String(x);
  s = s.slice(0, 500);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
