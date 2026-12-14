import { dbAll, dbGet, dbRun, transaction } from '../db.js';
import { ApiError } from '../utils/http.js';

/**
 * ATURAN BISNIS 1
 * Peserta wajib berobat GRATIS di faskes tingkat 1 yang terdaftar,
 * kecuali keadaan darurat (boleh ke IGD/Faskes lain, tidak otomatis gratis).
 */
export function assertFaskesRule(participant, facility, isEmergency) {
  if (isEmergency) return { is_free: 0 };
  if (!facility || facility.is_faskes_tingkat_1 !== 1) {
    throw new ApiError(422, 'Aturan faskes: kunjungan non-darurat wajib di faskes tingkat 1.');
  }
  if (facility.id !== participant.registered_faskes_id) {
    throw new ApiError(
      422,
      `Aturan faskes: peserta terdaftar di ${participant.registered_faskes_name}. Silakan berobat di faskes tersebut atau gunakan flag darurat.`
    );
  }
  return { is_free: 1 };
}

async function nextReferralNumber(date) {
  const prefix = `RJ-${date.slice(0, 7).replace('-', '')}`;
  const row = await dbGet('SELECT number FROM referrals WHERE number LIKE ? ORDER BY number DESC LIMIT 1', [`${prefix}-%`]);
  const seq = row ? Number(row.number.slice(-3)) + 1 : 1;
  return `${prefix}-${String(seq).padStart(3, '0')}`;
}

async function issueReferral({ visitId, participantId, fromFacilityId, toFacilityId, reason, diagnosisSummary, date }) {
  if (!toFacilityId) throw new ApiError(422, 'Rumah sakit tujuan wajib dipilih.');
  const hospital = await dbGet('SELECT * FROM health_facilities WHERE id = ?', [toFacilityId]);
  if (!hospital || hospital.category !== 'rs') {
    throw new ApiError(422, 'Surat rujukan hanya dapat ditujukan ke fasilitas kategori rumah sakit.');
  }
  const number = await nextReferralNumber(date);
  const result = await dbRun(
    `INSERT INTO referrals
      (number, visit_id, participant_id, from_facility_id, to_facility_id, reason, diagnosis_summary, issue_date, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'diterbitkan')`,
    [number, visitId, participantId, fromFacilityId, toFacilityId, reason, diagnosisSummary, date]
  );
  const id = Number(result.insertId);
  await dbRun("UPDATE visits SET status = 'dirujuk' WHERE id = ?", [visitId]);
  return await dbGet('SELECT * FROM referrals WHERE id = ?', [id]);
}

/**
 * ATURAN BISNIS 2
 * Satu kunjungan dapat memiliki BANYAK diagnosis ICD-10 dan BANYAK obat
 * dalam satu resep (juga mendukung beberapa resep per kunjungan).
 *
 * ATURAN BISNIS 3
 * Jika kasus tidak dapat ditangani di faskes 1, sistem menerbitkan surat
 * rujukan rumah sakit (payload.referral / payload.needs_referral).
 */
export async function createVisit(payload, req) {
  const participantId = Number(payload.participant_id);
  const participant = await dbGet(
    `SELECT p.*, f.name AS registered_faskes_name
     FROM participants p LEFT JOIN health_facilities f ON f.id = p.registered_faskes_id
     WHERE p.id = ?`,
    [participantId]
  );
  if (!participant) throw new ApiError(404, 'Peserta tidak ditemukan.');
  if (participant.status !== 'aktif') throw new ApiError(422, 'Hanya peserta aktif yang dapat melakukan kunjungan.');

  const facilityId = Number(payload.facility_id);
  const facility = await dbGet('SELECT * FROM health_facilities WHERE id = ?', [facilityId]);
  if (!facility) throw new ApiError(404, 'Faskes tidak ditemukan.');

  const isEmergency = payload.is_emergency ? 1 : 0;
  const { is_free } = assertFaskesRule(participant, facility, isEmergency);

  const diagnosisCodes = payload.diagnosis_codes || payload.diagnoses || [];
  const codes = Array.isArray(diagnosisCodes)
    ? diagnosisCodes.map((d) => (typeof d === 'object' ? d.code : d)).filter(Boolean)
    : [];
  if (!codes.length) throw new ApiError(422, 'Minimal satu diagnosis ICD-10 wajib diisi.');
  const uniqueCodes = [...new Set(codes)];
  const icdRows = [];
  for (const code of uniqueCodes) {
    const row = await dbGet('SELECT * FROM icd10_codes WHERE code = ?', [code]);
    if (!row) throw new ApiError(422, `Kode ICD-10 ${code} tidak ditemukan.`);
    icdRows.push(row);
  }

  const visitDate = payload.visit_date || new Date().toISOString().slice(0, 10);
  const prescriptionGroups = Array.isArray(payload.prescriptions)
    ? payload.prescriptions
    : [{ items: payload.prescription_items || [], notes: payload.prescription_notes || null }];

  return transaction(async () => {
    const visitResult = await dbRun(
      `INSERT INTO visits
        (participant_id, facility_id, doctor_id, visit_date, complaint, is_emergency, is_free, service_cost, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        participantId,
        facilityId,
        payload.doctor_id || null,
        visitDate,
        payload.complaint || 'Pemeriksaan umum',
        isEmergency,
        is_free,
        isEmergency ? Number(payload.service_cost || 0) : 0,
        'selesai',
        payload.notes || null
      ]
    );
    const visitId = Number(visitResult.insertId);

    for (let index = 0; index < icdRows.length; index += 1) {
      const row = icdRows[index];
      await dbRun(
        `INSERT INTO visit_diagnoses (visit_id, icd10_id, diagnosis_order, notes) VALUES (?, ?, ?, ?)`,
        [visitId, row.id, index === 0 ? 'utama' : 'sekunder', null]
      );
    }

    let prescriptionCount = 0;
    for (const group of prescriptionGroups) {
      const items = Array.isArray(group.items) ? group.items : [];
      if (!items.length) continue;
      const prescriptionResult = await dbRun(
        `INSERT INTO prescriptions (visit_id, doctor_id, prescription_date, notes) VALUES (?, ?, ?, ?)`,
        [visitId, payload.doctor_id || null, visitDate, group.notes || null]
      );
      const prescriptionId = Number(prescriptionResult.insertId);
      prescriptionCount += 1;
      for (const item of items) {
        const medicine = await dbGet('SELECT * FROM medicines WHERE id = ?', [Number(item.medicine_id)]);
        if (!medicine) throw new ApiError(422, `Obat dengan id ${item.medicine_id} tidak ditemukan.`);
        await dbRun(
          `INSERT INTO prescription_items
            (prescription_id, medicine_id, quantity, dosage, frequency, duration_days, instructions)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            prescriptionId,
            medicine.id,
            Number(item.quantity || 1),
            item.dosage || '1 tablet',
            item.frequency || '3x sehari',
            Number(item.duration_days || 3),
            item.instructions || null
          ]
        );
      }
    }

    let referral = null;
    const referralPayload = payload.referral;
    if (referralPayload || payload.needs_referral) {
      const config = referralPayload && typeof referralPayload === 'object' ? referralPayload : {};
      referral = await issueReferral({
        visitId,
        participantId,
        fromFacilityId: facilityId,
        toFacilityId: Number(config.to_facility_id || payload.to_facility_id),
        reason: config.reason || payload.notes || 'Kasus tidak dapat ditangani di faskes tingkat 1',
        diagnosisSummary: icdRows.map((r) => `${r.code} - ${r.name}`).join('; '),
        date: visitDate
      });
    }

    return {
      visit: await dbGet('SELECT * FROM visits WHERE id = ?', [visitId]),
      diagnoses: await dbAll('SELECT * FROM visit_diagnoses WHERE visit_id = ?', [visitId]),
      prescriptions: await dbAll('SELECT * FROM prescriptions WHERE visit_id = ?', [visitId]),
      referral,
      summary: {
        total_diagnosis: icdRows.length,
        total_resep: prescriptionCount,
        gratis: Boolean(is_free),
        aturan_faskes_terpenuhi: isEmergency ? 'Pengecualian darurat' : true
      }
    };
  });
}

export async function issueReferralForVisit(visitId, payload) {
  const visit = await dbGet('SELECT * FROM visits WHERE id = ?', [Number(visitId)]);
  if (!visit) throw new ApiError(404, 'Kunjungan tidak ditemukan.');
  if (await dbGet('SELECT id FROM referrals WHERE visit_id = ?', [visit.id])) {
    throw new ApiError(409, 'Surat rujukan untuk kunjungan ini sudah diterbitkan.');
  }
  return transaction(async () => {
    const summaryRows = await dbAll(
      `SELECT d.code, d.name FROM visit_diagnoses vd JOIN icd10_codes d ON d.id = vd.icd10_id WHERE vd.visit_id = ?`,
      [visit.id]
    );
    const referral = await issueReferral({
      visitId: visit.id,
      participantId: visit.participant_id,
      fromFacilityId: visit.facility_id,
      toFacilityId: Number(payload.to_facility_id),
      reason: payload.reason || 'Kasus tidak dapat ditangani di faskes tingkat 1',
      diagnosisSummary: summaryRows.map((r) => `${r.code} - ${r.name}`).join('; '),
      date: payload.issue_date || new Date().toISOString().slice(0, 10)
    });
    return referral;
  });
}
