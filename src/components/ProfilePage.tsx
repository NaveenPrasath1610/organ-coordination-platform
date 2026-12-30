import React, { useEffect, useState } from 'react';
import { LogOut, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  AccountType,
  DonorListing,
  DonorStatus,
  FIELD_LIMITS,
  PatientRequest,
  PatientStatus,
} from '../types';
import {
  deleteDonorListing,
  deletePatientRequest,
  updateDonorListingStatus,
  updatePatientRequestStatus,
} from '../lib/firestoreService';
import { parseUserFacingError } from '../lib/firebase';

interface ProfilePageProps {
  myDonors: DonorListing[];
  myPatients: PatientRequest[];
  onRefresh: () => Promise<void>;
  onOpenRegister: (mode: 'donor' | 'patient') => void;
}

export function ProfilePage({
  myDonors,
  myPatients,
  onRefresh,
  onOpenRegister,
}: ProfilePageProps) {
  const {
    user,
    isAdmin,
    account,
    contact,
    signInWithGoogle,
    signOutUser,
    saveAccountProfile,
    savePrivateContact,
  } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('donor');
  const [city, setCity] = useState('');
  const [region, setRegion] = useState('');

  const [phone, setPhone] = useState('');
  const [preferredHospital, setPreferredHospital] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  const [savingAccount, setSavingAccount] = useState(false);
  const [savingContact, setSavingContact] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setDisplayName(account?.displayName ?? user?.displayName ?? '');
    setAccountType(account?.accountType ?? 'donor');
    setCity(account?.city ?? '');
    setRegion(account?.region ?? '');
  }, [account, user]);

  useEffect(() => {
    setPhone(contact?.phone ?? '');
    setPreferredHospital(contact?.preferredHospital ?? '');
    setEmergencyContactName(contact?.emergencyContactName ?? '');
    setEmergencyContactPhone(contact?.emergencyContactPhone ?? '');
  }, [contact]);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-10">
          <h1 className="text-2xl font-semibold text-[#0F172A] mb-3">
            Manage your donor or patient profile
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed max-w-md mx-auto mb-6">
            Sign in with Google to manage your private contact details, active donor listings, and
            patient transplant requests.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="px-6 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg whitespace-nowrap cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSavingAccount(true);
    try {
      await saveAccountProfile({ displayName, accountType, city, region });
      setFeedback('Account profile saved.');
    } catch (err) {
      setError(parseUserFacingError(err));
    } finally {
      setSavingAccount(false);
    }
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSavingContact(true);
    try {
      await savePrivateContact({
        phone,
        preferredHospital,
        emergencyContactName,
        emergencyContactPhone,
      });
      setFeedback('Private contact details saved securely.');
    } catch (err) {
      setError(parseUserFacingError(err));
    } finally {
      setSavingContact(false);
    }
  };

  const handleDonorStatus = async (id: string, status: DonorStatus) => {
    setError('');
    try {
      await updateDonorListingStatus(id, status);
      await onRefresh();
    } catch (err) {
      setError(parseUserFacingError(err));
    }
  };

  const handlePatientStatus = async (id: string, status: PatientStatus) => {
    setError('');
    try {
      await updatePatientRequestStatus(id, status);
      await onRefresh();
    } catch (err) {
      setError(parseUserFacingError(err));
    }
  };

  const handleDeleteDonor = async (id: string) => {
    setError('');
    try {
      await deleteDonorListing(id);
      await onRefresh();
    } catch (err) {
      setError(parseUserFacingError(err));
    }
  };

  const handleDeletePatient = async (id: string) => {
    setError('');
    try {
      await deletePatientRequest(id);
      await onRefresh();
    } catch (err) {
      setError(parseUserFacingError(err));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-3xl font-semibold text-[#0F172A] tracking-tight">My Profile</h1>
          <p className="text-sm text-[#475569] mt-1">
            {user.email}
            {isAdmin ? ' · Coordinator Admin' : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={signOutUser}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#475569] border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded-lg whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      {feedback && (
        <div className="text-sm text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] rounded-lg px-4 py-3">
          {feedback}
        </div>
      )}
      {error && (
        <div className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {/* Forms grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveAccount}
          className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Account Settings</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Stored privately in your member record.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1.5">Display Name</label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.displayNameMax}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1.5">
              Primary Role on Platform
            </label>
            <select
              value={accountType}
              onChange={(e) => setAccountType(e.target.value as AccountType)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F766E]"
            >
              <option value="donor">Organ Donor</option>
              <option value="patient">Patient / Family Member</option>
              {isAdmin && <option value="coordinator">Coordinator Admin</option>}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">City</label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.cityMax}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                State / Region
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.regionMax}
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingAccount}
            className="px-5 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {savingAccount ? 'Saving...' : 'Save Account Settings'}
          </button>
        </form>

        <form
          onSubmit={handleSaveContact}
          className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Isolated Contact Sheet</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Never visible in the directory. Accessible only to you and verified coordinators.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                maxLength={FIELD_LIMITS.phoneMax}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 ..."
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                Preferred Hospital
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.hospitalNameMax}
                value={preferredHospital}
                onChange={(e) => setPreferredHospital(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                Emergency Contact Name
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.displayNameMax}
                value={emergencyContactName}
                onChange={(e) => setEmergencyContactName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                Emergency Contact Phone
              </label>
              <input
                type="tel"
                maxLength={FIELD_LIMITS.phoneMax}
                value={emergencyContactPhone}
                onChange={(e) => setEmergencyContactPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingContact}
            className="px-5 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {savingContact ? 'Saving...' : 'Save Private Contact'}
          </button>
        </form>
      </div>

      {/* My Listings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#0F172A]">
              My Donor Listings ({myDonors.length})
            </h2>
            <button
              type="button"
              onClick={() => onOpenRegister('donor')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:text-[#115E59] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Listing
            </button>
          </div>

          {myDonors.length === 0 ? (
            <p className="text-sm text-[#64748B] py-4">
              You have not registered any donor listings yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {myDonors.map((d) => (
                <div key={d.id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{d.displayAlias}</p>
                    <p className="text-xs text-[#475569] font-mono tabular-nums">
                      {d.bloodGroup} · {d.organs.join(', ')} · {d.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Status for ${d.displayAlias}`}
                      value={d.status}
                      onChange={(e) => handleDonorStatus(d.id, e.target.value as DonorStatus)}
                      className="text-xs px-2.5 py-1.5 border border-[#CBD5E1] rounded-md bg-white"
                    >
                      <option value="available">Available</option>
                      <option value="paused">Paused</option>
                      <option value="matched">Matched</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteDonor(d.id)}
                      aria-label={`Delete ${d.displayAlias}`}
                      className="p-1.5 text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#0F172A]">
              My Patient Requests ({myPatients.length})
            </h2>
            <button
              type="button"
              onClick={() => onOpenRegister('patient')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:text-[#115E59] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Request
            </button>
          </div>

          {myPatients.length === 0 ? (
            <p className="text-sm text-[#64748B] py-4">
              You have not published any patient transplant requests yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {myPatients.map((p) => (
                <div key={p.id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{p.displayAlias}</p>
                    <p className="text-xs text-[#475569] font-mono tabular-nums">
                      {p.bloodGroup} · {p.organNeeded} · {p.urgency}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Status for ${p.displayAlias}`}
                      value={p.status}
                      disabled={p.status === 'fulfilled' && !isAdmin}
                      onChange={(e) => handlePatientStatus(p.id, e.target.value as PatientStatus)}
                      className="text-xs px-2.5 py-1.5 border border-[#CBD5E1] rounded-md bg-white disabled:opacity-60"
                    >
                      <option value="seeking">Seeking</option>
                      <option value="paused">Paused</option>
                      <option value="matched">Matched</option>
                      <option value="fulfilled">Fulfilled</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeletePatient(p.id)}
                      aria-label={`Delete ${p.displayAlias}`}
                      className="p-1.5 text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
