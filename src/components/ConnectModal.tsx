import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { DonorListing, FIELD_LIMITS, PatientRequest } from '../types';
import { getCompatibility } from '../lib/compatibility';
import { createMatchRequest } from '../lib/firestoreService';
import { parseUserFacingError } from '../lib/firebase';

interface ConnectModalProps {
  open: boolean;
  targetDonor?: DonorListing | null;
  targetPatient?: PatientRequest | null;
  myDonors: DonorListing[];
  myPatients: PatientRequest[];
  onClose: () => void;
  onOpenRegister: (mode: 'donor' | 'patient') => void;
  onCreated: () => void;
}

export function ConnectModal({
  open,
  targetDonor,
  targetPatient,
  myDonors,
  myPatients,
  onClose,
  onOpenRegister,
  onCreated,
}: ConnectModalProps) {
  const [selectedOwnId, setSelectedOwnId] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const availableOptions = useMemo(() => {
    if (targetDonor) {
      return myPatients.filter((p) => p.status !== 'fulfilled');
    }
    if (targetPatient) {
      return myDonors.filter((d) => d.status !== 'paused');
    }
    return [];
  }, [targetDonor, targetPatient, myDonors, myPatients]);

  const effectiveOwnId = selectedOwnId || availableOptions[0]?.id || '';

  const previewPair = useMemo(() => {
    if (targetDonor) {
      const patient = myPatients.find((p) => p.id === effectiveOwnId) ?? null;
      return { donor: targetDonor, patient };
    }
    if (targetPatient) {
      const donor = myDonors.find((d) => d.id === effectiveOwnId) ?? null;
      return { donor, patient: targetPatient };
    }
    return { donor: null, patient: null };
  }, [targetDonor, targetPatient, effectiveOwnId, myDonors, myPatients]);

  if (!open || (!targetDonor && !targetPatient)) return null;

  const compatibility =
    previewPair.donor && previewPair.patient
      ? getCompatibility(previewPair.donor.bloodGroup, previewPair.patient.bloodGroup)
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!previewPair.donor || !previewPair.patient) {
      setError('Please select or register your matching profile first.');
      return;
    }

    setSubmitting(true);
    try {
      await createMatchRequest({
        donor: previewPair.donor,
        patient: previewPair.patient,
        note:
          note.trim() ||
          'Requesting to coordinate preliminary hospital evaluation and compatibility screening.',
      });
      setNote('');
      onCreated();
      onClose();
    } catch (err) {
      setError(parseUserFacingError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-modal-title"
    >
      <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
          <h2 id="connect-modal-title" className="text-lg font-semibold text-[#0F172A]">
            Request Coordination Match
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4">
            <p className="text-xs text-[#64748B] mb-1">Connecting with</p>
            <p className="text-base font-semibold text-[#0F172A]">
              {targetDonor ? targetDonor.displayAlias : targetPatient?.displayAlias}
            </p>
            <p className="text-xs text-[#475569] mt-1 font-mono tabular-nums">
              {targetDonor
                ? `${targetDonor.bloodGroup} · ${targetDonor.organs.join(', ')} · ${targetDonor.city}`
                : `${targetPatient?.bloodGroup} · ${targetPatient?.organNeeded} · ${targetPatient?.city}`}
            </p>
          </div>

          {availableOptions.length === 0 ? (
            <div className="border border-[#E2E8F0] rounded-lg p-5 text-center space-y-3">
              <p className="text-sm text-[#475569]">
                {targetDonor
                  ? 'You need an active patient transplant request before connecting with a donor.'
                  : 'You need an active donor listing before connecting with a patient.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRegister(targetDonor ? 'patient' : 'donor');
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
              >
                {targetDonor ? 'Create Patient Request' : 'Register as Donor'}
              </button>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  {targetDonor ? 'Select Your Patient Request' : 'Select Your Donor Listing'}
                </label>
                <select
                  value={effectiveOwnId}
                  onChange={(e) => setSelectedOwnId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
                >
                  {availableOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.displayAlias} ({opt.bloodGroup})
                    </option>
                  ))}
                </select>
              </div>

              {compatibility && previewPair.donor && previewPair.patient && (
                <div className="flex items-center justify-between text-xs px-4 py-3 rounded-lg bg-[#F0FDFA] border border-[#CCFBF1]">
                  <span className="text-[#475569]">
                    Preliminary screen:{' '}
                    <span className="font-mono font-semibold text-[#0F172A]">
                      {previewPair.donor.bloodGroup} → {previewPair.patient.bloodGroup}
                    </span>
                  </span>
                  <span
                    className={`font-semibold ${
                      compatibility.compatible ? 'text-[#0F766E]' : 'text-[#B45309]'
                    }`}
                  >
                    {compatibility.label}
                  </span>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#334155]">Coordination Note</label>
                  <span className="text-xs font-mono tabular-nums text-[#64748B]">
                    {note.length}/{FIELD_LIMITS.matchNoteMax}
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.matchNoteMax}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Share preferred hospital, general availability, or next steps for screening."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E] resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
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
                  className="px-5 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Send Match Request'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
