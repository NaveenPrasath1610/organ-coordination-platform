import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  AGE_RANGES,
  AgeRange,
  BLOOD_GROUPS,
  BloodGroup,
  DonationType,
  FIELD_LIMITS,
  ORGANS,
  OrganType,
  UrgencyLevel,
} from '../types';
import { createDonorListing, createPatientRequest } from '../lib/firestoreService';
import { parseUserFacingError } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';

interface RegisterModalProps {
  open: boolean;
  initialMode: 'donor' | 'patient';
  onClose: () => void;
  onSuccess: (mode: 'donor' | 'patient') => void;
}

export function RegisterModal({ open, initialMode, onClose, onSuccess }: RegisterModalProps) {
  const { account } = useAuth();
  const [mode, setMode] = useState<'donor' | 'patient'>(initialMode);
  const [displayAlias, setDisplayAlias] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [city, setCity] = useState('');
  const [region, setRegion] = useState('');

  // Donor fields
  const [donationType, setDonationType] = useState<DonationType>('living');
  const [organs, setOrgans] = useState<OrganType[]>(['Kidney']);
  const [ageRange, setAgeRange] = useState<AgeRange>('30-39');
  const [healthSummary, setHealthSummary] = useState('');

  // Patient fields
  const [organNeeded, setOrganNeeded] = useState<OrganType>('Kidney');
  const [urgency, setUrgency] = useState<UrgencyLevel>('urgent');
  const [hospitalName, setHospitalName] = useState('');
  const [medicalSummary, setMedicalSummary] = useState('');

  const [confirmedEthics, setConfirmedEthics] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError('');
      setConfirmedEthics(false);
      if (account?.city && !city) setCity(account.city);
      if (account?.region && !region) setRegion(account.region);
    }
  }, [open, initialMode, account, city, region]);

  if (!open) return null;

  const toggleOrgan = (organ: OrganType) => {
    setOrgans((prev) =>
      prev.includes(organ) ? prev.filter((item) => item !== organ) : [...prev, organ]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (displayAlias.trim().length < FIELD_LIMITS.displayAliasMin) {
      setError('Please enter a privacy-safe display alias (at least 2 characters).');
      return;
    }
    if (city.trim().length < FIELD_LIMITS.cityMin || region.trim().length < FIELD_LIMITS.regionMin) {
      setError('Please enter both city and state/region.');
      return;
    }
    if (!confirmedEthics) {
      setError('Please confirm that this registration is altruistic and avoids private PII.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'donor') {
        if (organs.length === 0) {
          setError('Select at least one organ to register.');
          setSubmitting(false);
          return;
        }
        await createDonorListing({
          displayAlias,
          bloodGroup,
          donationType,
          organs,
          ageRange,
          city,
          region,
          healthSummary,
        });
      } else {
        if (hospitalName.trim().length < FIELD_LIMITS.hospitalNameMin) {
          setError('Please enter the coordinating hospital or transplant center name.');
          setSubmitting(false);
          return;
        }
        await createPatientRequest({
          displayAlias,
          bloodGroup,
          organNeeded,
          urgency,
          hospitalName,
          city,
          region,
          medicalSummary,
        });
      }
      setDisplayAlias('');
      setHealthSummary('');
      setMedicalSummary('');
      setHospitalName('');
      onSuccess(mode);
      onClose();
    } catch (err) {
      setError(parseUserFacingError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-modal-title"
    >
      <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-2xl my-8 overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
          <div>
            <h2 id="register-modal-title" className="text-lg font-semibold text-[#0F172A]">
              {mode === 'donor' ? 'Register as Organ Donor' : 'Create Patient Transplant Request'}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Do not enter phone numbers, emails, or home addresses in public directory fields.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration modal"
            className="p-2 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Segmented control */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F5F9] rounded-lg">
            <button
              type="button"
              onClick={() => setMode('donor')}
              className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'donor'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Organ Donor
            </button>
            <button
              type="button"
              onClick={() => setMode('patient')}
              className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'patient'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Patient in Need
            </button>
          </div>

          {error && (
            <div className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                Privacy-Safe Alias *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.displayAliasMax}
                value={displayAlias}
                onChange={(e) => setDisplayAlias(e.target.value)}
                placeholder={mode === 'donor' ? 'e.g., Donor A.K.' : 'e.g., Patient R.N.'}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                Blood Group *
              </label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              >
                {BLOOD_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {mode === 'donor' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1.5">
                    Donation Type *
                  </label>
                  <select
                    value={donationType}
                    onChange={(e) => setDonationType(e.target.value as DonationType)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
                  >
                    <option value="living">Living Donor</option>
                    <option value="pledge">Organ Donation Pledge</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1.5">
                    Age Range *
                  </label>
                  <select
                    value={ageRange}
                    onChange={(e) => setAgeRange(e.target.value as AgeRange)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
                  >
                    {AGE_RANGES.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-2">
                  Organs / Tissue Available * (select one or more)
                </label>
                <div className="flex flex-wrap gap-2">
                  {ORGANS.map((organ) => {
                    const selected = organs.includes(organ);
                    return (
                      <button
                        key={organ}
                        type="button"
                        onClick={() => toggleOrgan(organ)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                          selected
                            ? 'bg-[#0F766E] text-white border-[#0F766E]'
                            : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#94A3B8]'
                        }`}
                      >
                        {organ}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1.5">
                    Organ Needed *
                  </label>
                  <select
                    value={organNeeded}
                    onChange={(e) => setOrganNeeded(e.target.value as OrganType)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
                  >
                    {ORGANS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1.5">
                    Urgency Level *
                  </label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
                  >
                    <option value="critical">Critical</option>
                    <option value="urgent">Urgent</option>
                    <option value="routine">Routine</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Hospital / Transplant Center *
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.hospitalNameMax}
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  placeholder="e.g., City Transplant & Nephrology Center"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
                />
              </div>
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">City *</label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.cityMax}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Chennai"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                State / Region *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.regionMax}
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="e.g., Tamil Nadu"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-[#334155]">
                {mode === 'donor' ? 'General Health & Readiness Summary' : 'Clinical Context Note'}
              </label>
              <span className="text-xs font-mono tabular-nums text-[#64748B]">
                {(mode === 'donor' ? healthSummary : medicalSummary).length}/
                {FIELD_LIMITS.summaryMax}
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={FIELD_LIMITS.summaryMax}
              value={mode === 'donor' ? healthSummary : medicalSummary}
              onChange={(e) =>
                mode === 'donor'
                  ? setHealthSummary(e.target.value)
                  : setMedicalSummary(e.target.value)
              }
              placeholder={
                mode === 'donor'
                  ? 'Brief non-identifying note (e.g., routine labs completed, non-smoker, available for hospital screening).'
                  : 'Brief non-identifying note (e.g., transplant board approved, family coordinating initial compatibility checks).'
              }
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E] resize-none"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#475569] cursor-pointer">
            <input
              type="checkbox"
              checked={confirmedEthics}
              onChange={(e) => setConfirmedEthics(e.target.checked)}
              className="mt-0.5 rounded border-[#CBD5E1] text-[#0F766E] focus:ring-[#0F766E]"
            />
            <span>
              I confirm this listing is strictly altruistic and unpaid, contains no private phone,
              email, or government ID numbers, and final clearance rests with an accredited hospital.
            </span>
          </label>

          <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {submitting
                ? 'Saving...'
                : mode === 'donor'
                  ? 'Publish Donor Listing'
                  : 'Publish Patient Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
