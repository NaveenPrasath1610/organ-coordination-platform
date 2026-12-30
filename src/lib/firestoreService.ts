import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  AgeRange,
  BloodGroup,
  BotInquiry,
  DonationType,
  DonorListing,
  DonorStatus,
  FIELD_LIMITS,
  InquiryTopic,
  MatchMessage,
  MatchRequest,
  MatchStatus,
  OrganType,
  PatientRequest,
  PatientStatus,
  UrgencyLevel,
} from '../types';
import { getCompatibility } from './compatibility';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export async function fetchAvailableDonors(isAdmin = false): Promise<DonorListing[]> {
  if (!auth.currentUser) return [];
  const path = 'donor_listings';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('status', '==', 'available'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DonorListing, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMyDonorListings(uid: string): Promise<DonorListing[]> {
  const path = 'donor_listings';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DonorListing, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createDonorListing(input: {
  displayAlias: string;
  bloodGroup: BloodGroup;
  donationType: DonationType;
  organs: OrganType[];
  ageRange: AgeRange;
  city: string;
  region: string;
  healthSummary: string;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in to register as a donor.');

  const id = makeId('dnr');
  const organs = Array.from(new Set(input.organs)).slice(0, FIELD_LIMITS.maxOrgans);
  if (organs.length === 0) throw new Error('Select at least one organ to register.');

  const payload = {
    ownerId: uid,
    displayAlias: input.displayAlias.trim().slice(0, FIELD_LIMITS.displayAliasMax),
    bloodGroup: input.bloodGroup,
    donationType: input.donationType,
    organs,
    ageRange: input.ageRange,
    city: input.city.trim().slice(0, FIELD_LIMITS.cityMax),
    region: input.region.trim().slice(0, FIELD_LIMITS.regionMax),
    healthSummary: input.healthSummary.trim().slice(0, FIELD_LIMITS.summaryMax),
    status: 'available' as DonorStatus,
    verified: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'donor_listings', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `donor_listings/${id}`);
  }
}

export async function updateDonorListingStatus(id: string, status: DonorStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'donor_listings', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `donor_listings/${id}`);
  }
}

export async function adminToggleDonorVerified(id: string, verified: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'donor_listings', id), {
      verified,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `donor_listings/${id}`);
  }
}

export async function deleteDonorListing(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'donor_listings', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `donor_listings/${id}`);
  }
}

export async function fetchSeekingPatients(isAdmin = false): Promise<PatientRequest[]> {
  if (!auth.currentUser) return [];
  const path = 'patient_requests';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('status', '==', 'seeking'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PatientRequest, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMyPatientRequests(uid: string): Promise<PatientRequest[]> {
  const path = 'patient_requests';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PatientRequest, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createPatientRequest(input: {
  displayAlias: string;
  bloodGroup: BloodGroup;
  organNeeded: OrganType;
  urgency: UrgencyLevel;
  hospitalName: string;
  city: string;
  region: string;
  medicalSummary: string;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in to submit a patient request.');

  const id = makeId('pat');
  const payload = {
    ownerId: uid,
    displayAlias: input.displayAlias.trim().slice(0, FIELD_LIMITS.displayAliasMax),
    bloodGroup: input.bloodGroup,
    organNeeded: input.organNeeded,
    urgency: input.urgency,
    hospitalName: input.hospitalName.trim().slice(0, FIELD_LIMITS.hospitalNameMax),
    city: input.city.trim().slice(0, FIELD_LIMITS.cityMax),
    region: input.region.trim().slice(0, FIELD_LIMITS.regionMax),
    medicalSummary: input.medicalSummary.trim().slice(0, FIELD_LIMITS.summaryMax),
    status: 'seeking' as PatientStatus,
    verified: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'patient_requests', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `patient_requests/${id}`);
  }
}

export async function updatePatientRequestStatus(id: string, status: PatientStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'patient_requests', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `patient_requests/${id}`);
  }
}

export async function adminTogglePatientVerified(id: string, verified: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'patient_requests', id), {
      verified,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `patient_requests/${id}`);
  }
}

export async function deletePatientRequest(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'patient_requests', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `patient_requests/${id}`);
  }
}

export async function fetchMyMatches(uid: string, isAdmin = false): Promise<MatchRequest[]> {
  const path = 'match_requests';
  try {
    if (isAdmin) {
      const snap = await getDocs(query(collection(db, path), limit(50)));
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MatchRequest, 'id'>) }));
    }

    const [asDonor, asPatient] = await Promise.all([
      getDocs(query(collection(db, path), where('donorUid', '==', uid), limit(30))),
      getDocs(query(collection(db, path), where('patientUid', '==', uid), limit(30))),
    ]);

    const merged = new Map<string, MatchRequest>();
    for (const d of [...asDonor.docs, ...asPatient.docs]) {
      merged.set(d.id, { id: d.id, ...(d.data() as Omit<MatchRequest, 'id'>) });
    }
    return Array.from(merged.values());
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createMatchRequest(input: {
  donor: DonorListing;
  patient: PatientRequest;
  note: string;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in to initiate a match request.');

  const { label } = getCompatibility(input.donor.bloodGroup, input.patient.bloodGroup);
  const id = makeId('mch');
  const payload = {
    donorUid: input.donor.ownerId,
    patientUid: input.patient.ownerId,
    initiatorUid: uid,
    donorListingId: input.donor.id,
    patientRequestId: input.patient.id,
    donorAlias: input.donor.displayAlias.slice(0, FIELD_LIMITS.displayAliasMax),
    patientAlias: input.patient.displayAlias.slice(0, FIELD_LIMITS.displayAliasMax),
    organ: input.patient.organNeeded,
    donorBloodGroup: input.donor.bloodGroup,
    patientBloodGroup: input.patient.bloodGroup,
    compatibilityLabel: label,
    note: input.note.trim().slice(0, FIELD_LIMITS.matchNoteMax),
    status: 'pending' as MatchStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'match_requests', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `match_requests/${id}`);
  }
}

export async function updateMatchStatus(matchId: string, status: MatchStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'match_requests', matchId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `match_requests/${matchId}`);
  }
}

export function subscribeMatchMessages(
  matchId: string,
  onMessages: (messages: MatchMessage[]) => void
): () => void {
  const path = `match_requests/${matchId}/messages`;
  const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MatchMessage, 'id'>),
      }));
      onMessages(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export async function sendMatchMessage(
  matchId: string,
  senderAlias: string,
  body: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in to send messages.');
  const trimmed = body.trim().slice(0, FIELD_LIMITS.messageBodyMax);
  if (!trimmed) return;

  const msgId = makeId('msg');
  const path = `match_requests/${matchId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'match_requests', matchId, 'messages', msgId), {
      senderUid: uid,
      senderAlias: senderAlias.trim().slice(0, FIELD_LIMITS.displayAliasMax) || 'Member',
      body: trimmed,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchBotInquiries(uid: string): Promise<BotInquiry[]> {
  const path = 'bot_inquiries';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BotInquiry, 'id'>) }));
  } catch (err) {
    // Fallback without orderBy if composite index is still provisioning
    try {
      const fallbackSnap = await getDocs(
        query(collection(db, path), where('ownerId', '==', uid), limit(25))
      );
      return fallbackSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<BotInquiry, 'id'>),
      }));
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export async function saveBotInquiry(input: {
  question: string;
  answer: string;
  topic: InquiryTopic;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in to save questions to your history.');
  const id = makeId('inq');
  try {
    await setDoc(doc(db, 'bot_inquiries', id), {
      ownerId: uid,
      question: input.question.trim().slice(0, FIELD_LIMITS.inquiryQuestionMax),
      answer: input.answer.trim().slice(0, FIELD_LIMITS.inquiryAnswerMax),
      topic: input.topic,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `bot_inquiries/${id}`);
  }
}

export async function deleteBotInquiry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'bot_inquiries', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `bot_inquiries/${id}`);
  }
}

/**
 * Explicit user-triggered sample registry loader (strictly <= 6 docs, single batch).
 * All entries belong to the triggering user's UID so security invariants hold.
 */
export async function seedSampleRegistry(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first.');

  const batch = writeBatch(db);
  const donors: Array<Omit<DonorListing, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>> = [
    {
      displayAlias: 'Living Donor A.K. (Sample)',
      bloodGroup: 'O-',
      donationType: 'living',
      organs: ['Kidney', 'Bone Marrow'],
      ageRange: '30-39',
      city: 'Bengaluru',
      region: 'Karnataka',
      healthSummary: 'Healthy non-smoker with routine annual labs completed. Available for initial screening call.',
      status: 'available',
      verified: false,
    },
    {
      displayAlias: 'Donor M.R. (Sample)',
      bloodGroup: 'A+',
      donationType: 'living',
      organs: ['Liver (Lobe)', 'Kidney'],
      ageRange: '40-49',
      city: 'Chennai',
      region: 'Tamil Nadu',
      healthSummary: 'Cleared general physical checkup and committed to altruistic living coordination.',
      status: 'available',
      verified: false,
    },
    {
      displayAlias: 'Pledge Donor S.P. (Sample)',
      bloodGroup: 'B+',
      donationType: 'pledge',
      organs: ['Heart', 'Lungs', 'Corneas', 'Kidney'],
      ageRange: '18-29',
      city: 'Hyderabad',
      region: 'Telangana',
      healthSummary: 'Registered family-informed organ donation pledge with regular fitness profile.',
      status: 'available',
      verified: false,
    },
  ];

  const patients: Array<Omit<PatientRequest, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>> = [
    {
      displayAlias: 'Patient R.N. (Sample)',
      bloodGroup: 'A+',
      organNeeded: 'Kidney',
      urgency: 'urgent',
      hospitalName: 'City Nephrology & Transplant Center',
      city: 'Chennai',
      region: 'Tamil Nadu',
      medicalSummary: 'Currently on dialysis awaiting living-donor evaluation through the hospital transplant board.',
      status: 'seeking',
      verified: false,
    },
    {
      displayAlias: 'Patient K.V. (Sample)',
      bloodGroup: 'O+',
      organNeeded: 'Liver (Lobe)',
      urgency: 'critical',
      hospitalName: 'Metropolitan Liver Care Institute',
      city: 'Bengaluru',
      region: 'Karnataka',
      medicalSummary: 'Approved on transplant waitlist. Family coordinating preliminary blood-type compatibility screening.',
      status: 'seeking',
      verified: false,
    },
    {
      displayAlias: 'Patient T.D. (Sample)',
      bloodGroup: 'B+',
      organNeeded: 'Corneas',
      urgency: 'routine',
      hospitalName: 'Regional Eye & Tissue Bank',
      city: 'Hyderabad',
      region: 'Telangana',
      medicalSummary: 'Scheduled for corneal graft evaluation once a matched donor pledge is coordinated.',
      status: 'seeking',
      verified: false,
    },
  ];

  donors.forEach((d) => {
    const id = makeId('sdnr');
    batch.set(doc(db, 'donor_listings', id), {
      ...d,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  patients.forEach((p) => {
    const id = makeId('spat');
    batch.set(doc(db, 'patient_requests', id), {
      ...p,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'sample_registry_batch');
  }
}
