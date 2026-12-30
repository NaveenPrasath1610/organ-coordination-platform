import { BloodGroup, CompatibilityLabel, FirestoreTimestampLike } from '../types';

/**
 * Standard ABO/Rh red-cell compatibility matrix for preliminary screening.
 * Final organ transplant compatibility always requires hospital HLA & cross-match testing.
 */
const COMPATIBLE_RECIPIENTS: Record<BloodGroup, BloodGroup[]> = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'],
};

export function getCompatibility(
  donorBloodGroup: BloodGroup,
  recipientBloodGroup: BloodGroup
): { compatible: boolean; label: CompatibilityLabel } {
  if (donorBloodGroup === recipientBloodGroup) {
    return { compatible: true, label: 'Direct Match' };
  }
  const canDonateTo = COMPATIBLE_RECIPIENTS[donorBloodGroup] ?? [];
  if (canDonateTo.includes(recipientBloodGroup)) {
    return { compatible: true, label: 'Compatible' };
  }
  return { compatible: false, label: 'Cross-Match Review' };
}

export function getCompatibleRecipients(donorBloodGroup: BloodGroup): BloodGroup[] {
  return COMPATIBLE_RECIPIENTS[donorBloodGroup] ?? [];
}

export function getCompatibleDonors(recipientBloodGroup: BloodGroup): BloodGroup[] {
  return (Object.keys(COMPATIBLE_RECIPIENTS) as BloodGroup[]).filter((donor) =>
    COMPATIBLE_RECIPIENTS[donor].includes(recipientBloodGroup)
  );
}

export function formatRelativeDate(ts?: FirestoreTimestampLike): string {
  if (!ts) return 'Just now';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : ts.seconds ? new Date(ts.seconds * 1000) : null;
  if (!date || Number.isNaN(date.getTime())) return 'Recent';

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatShortId(id: string): string {
  return id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
}
