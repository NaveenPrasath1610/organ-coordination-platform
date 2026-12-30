export const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const ORGANS = [
  'Kidney',
  'Liver (Lobe)',
  'Heart',
  'Lungs',
  'Pancreas',
  'Corneas',
  'Bone Marrow',
] as const;
export type OrganType = (typeof ORGANS)[number];

export const AGE_RANGES = ['18-29', '30-39', '40-49', '50-59', '60+'] as const;
export type AgeRange = (typeof AGE_RANGES)[number];

export const INQUIRY_TOPICS = [
  'General',
  'Eligibility',
  'Compatibility',
  'Process',
  'Recovery',
  'Legal & Safety',
] as const;
export type InquiryTopic = (typeof INQUIRY_TOPICS)[number];

export type AccountType = 'donor' | 'patient' | 'coordinator';
export type DonationType = 'living' | 'pledge';
export type DonorStatus = 'available' | 'matched' | 'paused';
export type PatientStatus = 'seeking' | 'matched' | 'fulfilled' | 'paused';
export type UrgencyLevel = 'critical' | 'urgent' | 'routine';
export type MatchStatus = 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed';
export type CompatibilityLabel = 'Direct Match' | 'Compatible' | 'Cross-Match Review';

export interface FirestoreTimestampLike {
  toDate?: () => Date;
  seconds?: number;
}

export interface UserAccount {
  uid: string;
  displayName: string;
  accountType: AccountType;
  city?: string;
  region?: string;
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface PrivateContact {
  uid: string;
  email: string;
  phone?: string;
  preferredHospital?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  updatedAt?: FirestoreTimestampLike;
}

export interface DonorListing {
  id: string;
  ownerId: string;
  displayAlias: string;
  bloodGroup: BloodGroup;
  donationType: DonationType;
  organs: OrganType[];
  ageRange: AgeRange;
  city: string;
  region: string;
  healthSummary: string;
  status: DonorStatus;
  verified: boolean;
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface PatientRequest {
  id: string;
  ownerId: string;
  displayAlias: string;
  bloodGroup: BloodGroup;
  organNeeded: OrganType;
  urgency: UrgencyLevel;
  hospitalName: string;
  city: string;
  region: string;
  medicalSummary: string;
  status: PatientStatus;
  verified: boolean;
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface MatchRequest {
  id: string;
  donorUid: string;
  patientUid: string;
  initiatorUid: string;
  donorListingId: string;
  patientRequestId: string;
  donorAlias: string;
  patientAlias: string;
  organ: OrganType;
  donorBloodGroup: BloodGroup;
  patientBloodGroup: BloodGroup;
  compatibilityLabel: CompatibilityLabel;
  note: string;
  status: MatchStatus;
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface MatchMessage {
  id: string;
  senderUid: string;
  senderAlias: string;
  body: string;
  createdAt?: FirestoreTimestampLike;
}

export interface BotInquiry {
  id: string;
  ownerId: string;
  question: string;
  answer: string;
  topic: InquiryTopic;
  createdAt?: FirestoreTimestampLike;
}

// Validation limits synchronized verbatim with firebase-blueprint.json and firestore.rules
export const FIELD_LIMITS = {
  displayNameMax: 80,
  displayAliasMin: 2,
  displayAliasMax: 60,
  cityMin: 2,
  cityMax: 80,
  regionMin: 2,
  regionMax: 80,
  hospitalNameMin: 2,
  hospitalNameMax: 120,
  summaryMax: 500,
  phoneMax: 30,
  emailMax: 120,
  matchNoteMax: 600,
  messageBodyMax: 1000,
  inquiryQuestionMax: 800,
  inquiryAnswerMax: 4000,
  maxOrgans: 7,
} as const;
