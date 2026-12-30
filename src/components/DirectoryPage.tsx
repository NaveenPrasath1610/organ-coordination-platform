import React, { useMemo, useState } from 'react';
import { Plus, Search, ShieldCheck } from 'lucide-react';
import {
  BLOOD_GROUPS,
  BloodGroup,
  DonorListing,
  ORGANS,
  OrganType,
  PatientRequest,
  UrgencyLevel,
} from '../types';
import { useAuth } from '../context/AuthContext';
import { formatRelativeDate } from '../lib/compatibility';
import {
  adminToggleDonorVerified,
  adminTogglePatientVerified,
  seedSampleRegistry,
} from '../lib/firestoreService';
import { parseUserFacingError } from '../lib/firebase';

interface DirectoryPageProps {
  donors: DonorListing[];
  patients: PatientRequest[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onOpenRegister: (mode: 'donor' | 'patient') => void;
  onConnectDonor: (donor: DonorListing) => void;
  onConnectPatient: (patient: PatientRequest) => void;
}

export function DirectoryPage({
  donors,
  patients,
  loading,
  onRefresh,
  onOpenRegister,
  onConnectDonor,
  onConnectPatient,
}: DirectoryPageProps) {
  const { user, isAdmin, signInWithGoogle } = useAuth();
  const [tab, setTab] = useState<'donors' | 'patients'>('donors');
  const [bloodFilter, setBloodFilter] = useState<BloodGroup | ''>('');
  const [organFilter, setOrganFilter] = useState<OrganType | ''>('');
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyLevel | ''>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [actionError, setActionError] = useState('');

  const filteredDonors = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return donors.filter((d) => {
      if (bloodFilter && d.bloodGroup !== bloodFilter) return false;
      if (organFilter && !d.organs.includes(organFilter)) return false;
      if (
        q &&
        !`${d.displayAlias} ${d.city} ${d.region} ${d.healthSummary}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [donors, bloodFilter, organFilter, searchTerm]);

  const filteredPatients = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return patients
      .filter((p) => {
        if (bloodFilter && p.bloodGroup !== bloodFilter) return false;
        if (organFilter && p.organNeeded !== organFilter) return false;
        if (urgencyFilter && p.urgency !== urgencyFilter) return false;
        if (
          q &&
          !`${p.displayAlias} ${p.city} ${p.region} ${p.hospitalName} ${p.medicalSummary}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const order: Record<UrgencyLevel, number> = { critical: 0, urgent: 1, routine: 2 };
        return order[a.urgency] - order[b.urgency];
      });
  }, [patients, bloodFilter, organFilter, urgencyFilter, searchTerm]);

  const handleSeedSamples = async () => {
    setActionError('');
    setSeeding(true);
    try {
      await seedSampleRegistry();
      await onRefresh();
    } catch (err) {
      setActionError(parseUserFacingError(err));
    } finally {
      setSeeding(false);
    }
  };

  const handleToggleVerify = async (type: 'donor' | 'patient', id: string, current: boolean) => {
    setActionError('');
    try {
      if (type === 'donor') {
        await adminToggleDonorVerified(id, !current);
      } else {
        await adminTogglePatientVerified(id, !current);
      }
      await onRefresh();
    } catch (err) {
      setActionError(parseUserFacingError(err));
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-10">
          <h1 className="text-2xl font-semibold text-[#0F172A] mb-3">
            Sign in to view the coordination directory
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed max-w-md mx-auto mb-6">
            To protect donor and patient privacy, listings are accessible only to verified,
            signed-in members of Organ Donation Platform.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="px-6 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-3xl font-semibold text-[#0F172A] tracking-tight">
            Coordination Directory
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Privacy-safe donor listings and patient transplant requests. No personal phone or email
            is exposed.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {donors.length === 0 && patients.length === 0 && !loading && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedSamples}
              className="px-4 py-2 text-sm font-medium text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] hover:bg-[#CCFBF1] rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {seeding ? 'Adding Samples...' : 'Load Sample Registry'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenRegister(tab === 'donors' ? 'donor' : 'patient')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {tab === 'donors' ? 'Add Donor Listing' : 'Add Patient Request'}
          </button>
        </div>
      </div>

      {actionError && (
        <div className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3">
          {actionError}
        </div>
      )}

      {/* Controls row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="inline-flex p-1 bg-[#E2E8F0]/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('donors')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'donors'
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Donors ({donors.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('patients')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'patients'
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Patients in Need ({patients.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search city, alias, hospital..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
            />
          </div>

          <select
            aria-label="Filter by blood group"
            value={bloodFilter}
            onChange={(e) => setBloodFilter(e.target.value as BloodGroup | '')}
            className="px-3 py-2 text-sm font-mono bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F766E]"
          >
            <option value="">All Blood Types</option>
            {BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by organ"
            value={organFilter}
            onChange={(e) => setOrganFilter(e.target.value as OrganType | '')}
            className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F766E]"
          >
            <option value="">All Organs</option>
            {ORGANS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>

          {tab === 'patients' && (
            <select
              aria-label="Filter by urgency"
              value={urgencyFilter}
              onChange={(e) => setUrgencyFilter(e.target.value as UrgencyLevel | '')}
              className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F766E]"
            >
              <option value="">All Urgencies</option>
              <option value="critical">Critical</option>
              <option value="urgent">Urgent</option>
              <option value="routine">Routine</option>
            </select>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-6 animate-pulse flex items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="h-4 bg-[#E2E8F0] rounded w-48" />
                <div className="h-3 bg-[#F1F5F9] rounded w-80" />
              </div>
              <div className="h-9 bg-[#E2E8F0] rounded-lg w-24" />
            </div>
          ))}
        </div>
      ) : tab === 'donors' ? (
        filteredDonors.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-12 text-center">
            <h2 className="text-lg font-semibold text-[#0F172A] mb-2">
              No matching donor listings found
            </h2>
            <p className="text-sm text-[#475569] mb-6 max-w-md mx-auto">
              Register as a donor to appear here, adjust your filters, or load sample entries to
              explore how matching works.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onOpenRegister('donor')}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
              >
                Register as Donor
              </button>
              {donors.length === 0 && (
                <button
                  type="button"
                  onClick={handleSeedSamples}
                  disabled={seeding}
                  className="px-5 py-2.5 text-sm font-medium text-[#0F766E] border border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {seeding ? 'Adding...' : 'Load Sample Registry'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
            {filteredDonors.map((donor) => (
              <div
                key={donor.id}
                className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:bg-[#F8FAFC]/60 transition-colors"
              >
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h3 className="text-base font-semibold text-[#0F172A]">{donor.displayAlias}</h3>
                    {donor.verified && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569]">
                    <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                      {donor.bloodGroup}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{donor.donationType === 'living' ? 'Living Donor' : 'Organ Pledge'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{donor.organs.join(', ')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Age {donor.ageRange}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {donor.city}, {donor.region}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#64748B]">{formatRelativeDate(donor.createdAt)}</span>
                  </div>
                  {donor.healthSummary && (
                    <p className="text-sm text-[#475569] leading-relaxed pt-1">
                      {donor.healthSummary}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleToggleVerify('donor', donor.id, donor.verified)}
                      className="px-3.5 py-2 text-xs font-medium text-[#475569] border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      {donor.verified ? 'Remove Verify' : 'Mark Verified'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onConnectDonor(donor)}
                    className="px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    Connect
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredPatients.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-12 text-center">
          <h2 className="text-lg font-semibold text-[#0F172A] mb-2">
            No matching patient requests found
          </h2>
          <p className="text-sm text-[#475569] mb-6 max-w-md mx-auto">
            Publish a transplant request or adjust your blood group, organ, and urgency filters.
          </p>
          <button
            type="button"
            onClick={() => onOpenRegister('patient')}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
          >
            Submit Patient Request
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
          {filteredPatients.map((patient) => (
            <div
              key={patient.id}
              className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:bg-[#F8FAFC]/60 transition-colors"
            >
              <div className="space-y-1.5 max-w-3xl">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h3 className="text-base font-semibold text-[#0F172A]">{patient.displayAlias}</h3>
                  <span
                    className={`text-xs font-semibold ${
                      patient.urgency === 'critical'
                        ? 'text-[#B91C1C]'
                        : patient.urgency === 'urgent'
                          ? 'text-[#B45309]'
                          : 'text-[#475569]'
                    }`}
                  >
                    {patient.urgency === 'critical'
                      ? 'Critical'
                      : patient.urgency === 'urgent'
                        ? 'Urgent'
                        : 'Routine'}
                  </span>
                  {patient.verified && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E]">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verified
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569]">
                  <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                    {patient.bloodGroup}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Needs {patient.organNeeded}</span>
                  <span aria-hidden="true">·</span>
                  <span>{patient.hospitalName}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {patient.city}, {patient.region}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#64748B]">{formatRelativeDate(patient.createdAt)}</span>
                </div>
                {patient.medicalSummary && (
                  <p className="text-sm text-[#475569] leading-relaxed pt-1">
                    {patient.medicalSummary}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleToggleVerify('patient', patient.id, patient.verified)}
                    className="px-3.5 py-2 text-xs font-medium text-[#475569] border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    {patient.verified ? 'Remove Verify' : 'Mark Verified'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onConnectPatient(patient)}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg whitespace-nowrap cursor-pointer"
                >
                  Offer Match
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
