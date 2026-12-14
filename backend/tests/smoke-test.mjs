/**
 * Smoke test API + aturan bisnis + kueri target.
 * Jalankan: node backend/tests/smoke-test.mjs (backend harus berjalan di :4000)
 */
const BASE = process.env.API_BASE || 'http://localhost:4000/api';

async function call(path, { method = 'GET', body, token } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  return { status: response.status, data: await response.json() };
}

function check(name, condition, info = '') {
  console.log(`${condition ? 'PASS' : 'FAIL'} - ${name}${info ? ` (${info})` : ''}`);
  if (!condition) process.exitCode = 1;
}

const login = await call('/auth/login', { method: 'POST', body: { username: 'admin', password: 'admin123' } });
check('Login admin', login.status === 200);
const token = login.data.data.token;

const facilities = await call('/lookups/facilities?faskes1=1', { token });
const icd = await call('/lookups/icd10', { token });
const meds = await call('/lookups/medicines', { token });
check('Lookup faskes/ICD/obat', facilities.data.data.length > 0 && icd.data.data.length > 0 && meds.data.data.length > 0);

const me = await call('/participants/me', { token });
check('Admin tidak memiliki peserta pribadi', me.data.data === null);

const allParticipants = await call('/participants', { token });
const peserta1 = allParticipants.data.data.find((p) => p.number.startsWith('0001234567890'));
const wrongFacility = facilities.data.data.find((f) => f.id !== peserta1.registered_faskes_id);

const violation = await call('/visits', {
  method: 'POST', token, body: {
    participant_id: peserta1.id, facility_id: wrongFacility.id, complaint: 'Uji aturan faskes',
    diagnosis_codes: [icd.data.data[0].code]
  }
});
check('Aturan 1: kunjungan di luar faskes terdaftar ditolak', violation.status === 422, violation.data.message);

const multi = await call('/visits', {
  method: 'POST', token, body: {
    participant_id: peserta1.id, facility_id: peserta1.registered_faskes_id,
    doctor_id: 1, visit_date: new Date().toISOString().slice(0, 10),
    complaint: 'Uji multi diagnosis dan resep',
    diagnosis_codes: [icd.data.data[0].code, icd.data.data[1].code],
    prescriptions: [{ items: [
      { medicine_id: meds.data.data[0].id, quantity: 5 },
      { medicine_id: meds.data.data[1].id, quantity: 10 }
    ] }],
    referral: { to_facility_id: 7, reason: 'Uji penerbitan rujukan otomatis' }
  }
});
check('Aturan 2: kunjungan dengan 2 diagnosis tersimpan', multi.status === 201 && multi.data.data.diagnoses.length === 2);
check('Aturan 2: resep dengan 2 obat tersimpan', multi.data.data.prescriptions[0]?.items.length === 2);
check('Aturan 3: surat rujukan otomatis diterbitkan', Boolean(multi.data.data.referral?.number));

const top = await call('/admin/reports/top-referred-diagnoses?month=' + new Date().toISOString().slice(0, 7), { token });
check('Kueri 1: TOP 5 diagnosis rujukan', top.status === 200 && top.data.data.rows.length <= 5 && top.data.data.rows[0].total_rujukan > 0);

const noVisit = await call('/admin/reports/active-without-visit', { token });
check('Kueri 2: peserta aktif tanpa kunjungan (NOT EXISTS)', noVisit.status === 200 && noVisit.data.data.rows.length > 0, `${noVisit.data.data.total} peserta`);

const emergency = await call('/visits', {
  method: 'POST', token, body: {
    participant_id: peserta1.id, facility_id: 7, is_emergency: true,
    complaint: 'Uji darurat', diagnosis_codes: [icd.data.data[0].code]
  }
});
check('Aturan 1: pengecualian darurat diizinkan', emergency.status === 201 && emergency.data.data.is_free === 0);

console.log('Selesai.');
