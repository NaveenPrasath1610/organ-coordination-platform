import React, { useState } from 'react';
import { ArrowRight, MessageSquareText, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BLOOD_GROUPS, BloodGroup } from '../types';
import { getCompatibleDonors, getCompatibleRecipients } from '../lib/compatibility';
import { AppView } from './Navbar';

interface OverviewPageProps {
  donorCount: number;
  patientCount: number;
  matchCount: number;
  onNavigate: (view: AppView) => void;
  onOpenRegister: (mode: 'donor' | 'patient') => void;
}

const HERO_IMG = '/src/assets/images/hero_transplant_coordination_1798599216604.jpg';
const CONSULT_IMG = '/src/assets/images/donor_care_consultation_1798599215437.jpg';
const SUPPORT_IMG = '/src/assets/images/medical_care_support_1798599217066.jpg';

export function OverviewPage({
  donorCount,
  patientCount,
  matchCount,
  onNavigate,
  onOpenRegister,
}: OverviewPageProps) {
  const { user, signInWithGoogle } = useAuth();
  const [selectedBloodGroup, setSelectedBloodGroup] = useState<BloodGroup>('O+');
  const [heroImgError, setHeroImgError] = useState(false);
  const [consultImgError, setConsultImgError] = useState(false);
  const [supportImgError, setSupportImgError] = useState(false);

  const compatibleRecipients = getCompatibleRecipients(selectedBloodGroup);
  const compatibleDonors = getCompatibleDonors(selectedBloodGroup);

  const handleRegisterClick = async (mode: 'donor' | 'patient') => {
    if (!user) {
      await signInWithGoogle();
    } else {
      onOpenRegister(mode);
    }
  };

  return (
    <div className="bg-[#F8FAFC]">
      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-[#0F766E] mb-4">
              Transplant Coordination Network · Privacy-First Directory
            </p>
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-[#0F172A] leading-[1.12] headline-balance mb-6">
              Connecting organ donors with patients in need of transplants
            </h1>
            <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl mb-8">
              Register as a living donor or organ pledge, publish a verified transplant request,
              screen blood-group compatibility, and ask the built-in inquiry assistant any question
              about eligibility, recovery, or safety.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleRegisterClick('donor')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Register as Donor
              </button>
              <button
                type="button"
                onClick={() => onNavigate('bot')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-[#0F172A] bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-[#F1F5F9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquareText className="w-4 h-4 text-[#0F766E]" />
                Ask Inquiry Bot
              </button>
            </div>
            <div className="mt-8 pt-6 border-t border-[#E2E8F0] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#64748B]">
              <span>Altruistic donations only</span>
              <span aria-hidden="true">·</span>
              <span>Contact details kept private</span>
              <span aria-hidden="true">·</span>
              <span>Hospital board clearance required</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden bg-[#E2E8F0] border border-[#E2E8F0]">
              {!heroImgError ? (
                <img
                  src={HERO_IMG}
                  alt="Transplant specialists coordinating donor compatibility in a sunlit medical center"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#F0FDFA] via-[#E2E8F0] to-[#CCFBF1] flex flex-col items-center justify-center p-8 text-center">
                  <ShieldCheck className="w-10 h-10 text-[#0F766E] mb-3" />
                  <p className="text-sm font-medium text-[#0F172A]">
                    Organ Donation Coordination Center
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 4-column structured strip below hero */}
        <div className="mt-12 bg-white border border-[#E2E8F0] rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
          {user ? (
            <>
              <div className="p-6">
                <p className="text-xs text-[#64748B] mb-1">Active Donor Listings</p>
                <p className="text-2xl font-semibold font-mono tabular-nums text-[#0F172A]">
                  {donorCount}
                </p>
              </div>
              <div className="p-6">
                <p className="text-xs text-[#64748B] mb-1">Seeking Patients</p>
                <p className="text-2xl font-semibold font-mono tabular-nums text-[#0F172A]">
                  {patientCount}
                </p>
              </div>
              <div className="p-6">
                <p className="text-xs text-[#64748B] mb-1">Your Match Threads</p>
                <p className="text-2xl font-semibold font-mono tabular-nums text-[#0F172A]">
                  {matchCount}
                </p>
              </div>
              <div className="p-6 flex flex-col justify-between">
                <p className="text-xs text-[#64748B] mb-2">Need to list a patient?</p>
                <button
                  type="button"
                  onClick={() => handleRegisterClick('patient')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F766E] hover:text-[#115E59] whitespace-nowrap cursor-pointer"
                >
                  Submit Patient Request
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="p-6">
                <p className="text-xs text-[#64748B] mb-1">01. Register</p>
                <p className="text-sm font-medium text-[#0F172A]">
                  Publish a privacy-safe donor or patient listing
                </p>
              </div>
              <div className="p-6">
                <p className="text-xs text-[#64748B] mb-1">02. Match</p>
                <p className="text-sm font-medium text-[#0F172A]">
                  Screen ABO/Rh blood group and organ compatibility
                </p>
              </div>
              <div className="p-6">
                <p className="text-xs text-[#64748B] mb-1">03. Coordinate</p>
                <p className="text-sm font-medium text-[#0F172A]">
                  Communicate inside private match-request threads
                </p>
              </div>
              <div className="p-6">
                <p className="text-xs text-[#64748B] mb-1">04. Verify</p>
                <p className="text-sm font-medium text-[#0F172A]">
                  Complete clinical cross-matching at an accredited hospital
                </p>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Two-Column Editorial Process */}
      <section className="bg-white border-y border-[#E2E8F0] py-16">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="flex flex-col">
            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#F1F5F9] border border-[#E2E8F0] mb-6">
              {!consultImgError ? (
                <img
                  src={CONSULT_IMG}
                  alt="Doctor discussing organ donation safety with an adult donor"
                  referrerPolicy="no-referrer"
                  onError={() => setConsultImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-[#F1F5F9]" />
              )}
            </div>
            <p className="text-xs font-medium text-[#0F766E] mb-2">
              Donors & Recipients · Separate Private Records
            </p>
            <h2 className="text-2xl font-semibold text-[#0F172A] mb-3 headline-balance">
              Register without exposing personal contact information
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed mb-5 max-w-prose">
              Your email address, phone number, and emergency contact stay isolated inside your
              private profile. The shared directory only displays an alias, blood type, organ,
              urgency level, and city so families can initiate safe coordination requests.
            </p>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('directory')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F766E] hover:text-[#115E59] whitespace-nowrap cursor-pointer"
              >
                Explore Directory
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-col">
            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#F1F5F9] border border-[#E2E8F0] mb-6">
              {!supportImgError ? (
                <img
                  src={SUPPORT_IMG}
                  alt="Healthcare coordinator preparing reassuring care materials in a calm modern clinic"
                  referrerPolicy="no-referrer"
                  onError={() => setSupportImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-[#F1F5F9]" />
              )}
            </div>
            <p className="text-xs font-medium text-[#0F766E] mb-2">
              24/7 Inquiry Bot · Plain-Language Guidance
            </p>
            <h2 className="text-2xl font-semibold text-[#0F172A] mb-3 headline-balance">
              Get immediate, clear answers to your donation doubts
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed mb-5 max-w-prose">
              Unsure about living donor age limits, recovery windows after kidney donation, or how
              hospital cross-matching works? Ask our inquiry bot anytime and optionally save key
              answers privately to your account.
            </p>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('bot')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F766E] hover:text-[#115E59] whitespace-nowrap cursor-pointer"
              >
                Open Inquiry Bot
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Blood Group Compatibility Reference */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-medium text-[#0F766E] mb-2">
            Preliminary Screening Reference
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#0F172A] headline-balance mb-3">
            ABO/Rh Blood Group Compatibility Guide
          </h2>
          <p className="text-sm text-[#475569] leading-relaxed">
            Select a blood group below to inspect general red-cell compatibility. Final organ
            transplant clearance always requires HLA tissue typing and cross-match testing by a
            transplant center.
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8">
          <div
            role="group"
            aria-label="Select blood group"
            className="flex flex-wrap gap-2 pb-6 border-b border-[#E2E8F0]"
          >
            {BLOOD_GROUPS.map((group) => {
              const active = selectedBloodGroup === group;
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => setSelectedBloodGroup(group)}
                  className={`px-4 py-2 text-sm font-mono font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#F1F5F9] text-[#0F172A] hover:bg-[#E2E8F0]'
                  }`}
                >
                  {group}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6">
            <div>
              <p className="text-xs font-medium text-[#64748B] mb-2">
                {selectedBloodGroup} donors can generally give to
              </p>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                {compatibleRecipients.map((g, i) => (
                  <React.Fragment key={g}>
                    <span className="text-xl font-mono font-semibold tabular-nums text-[#0F766E]">
                      {g}
                    </span>
                    {i < compatibleRecipients.length - 1 && (
                      <span className="text-[#CBD5E1]" aria-hidden="true">
                        /
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
              <p className="text-xs text-[#64748B] mt-3">
                {selectedBloodGroup === 'O-'
                  ? 'Universal red-cell donor profile across all eight ABO/Rh groups.'
                  : `${compatibleRecipients.length} of 8 blood groups are generally ABO/Rh compatible.`}
              </p>
            </div>

            <div className="md:border-l md:border-[#E2E8F0] md:pl-8">
              <p className="text-xs font-medium text-[#64748B] mb-2">
                {selectedBloodGroup} patients can generally receive from
              </p>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                {compatibleDonors.map((g, i) => (
                  <React.Fragment key={g}>
                    <span className="text-xl font-mono font-semibold tabular-nums text-[#0F172A]">
                      {g}
                    </span>
                    {i < compatibleDonors.length - 1 && (
                      <span className="text-[#CBD5E1]" aria-hidden="true">
                        /
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
              <p className="text-xs text-[#64748B] mt-3">
                {selectedBloodGroup === 'AB+'
                  ? 'Universal red-cell recipient profile across all eight ABO/Rh groups.'
                  : `${compatibleDonors.length} of 8 donor blood groups are generally ABO/Rh compatible.`}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
