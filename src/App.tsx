/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppView, Navbar } from './components/Navbar';
import { OverviewPage } from './components/OverviewPage';
import { DirectoryPage } from './components/DirectoryPage';
import { MatchesPage } from './components/MatchesPage';
import { InquiryBotPage } from './components/InquiryBotPage';
import { ProfilePage } from './components/ProfilePage';
import { RegisterModal } from './components/RegisterModal';
import { ConnectModal } from './components/ConnectModal';
import { DonorListing, MatchRequest, PatientRequest } from './types';
import {
  fetchAvailableDonors,
  fetchMyDonorListings,
  fetchMyMatches,
  fetchMyPatientRequests,
  fetchSeekingPatients,
} from './lib/firestoreService';

function PlatformShell() {
  const { user, authReady, isAdmin, authError, clearAuthError, signInWithGoogle } = useAuth();
  const [activeView, setActiveView] = useState<AppView>('home');

  const [donors, setDonors] = useState<DonorListing[]>([]);
  const [patients, setPatients] = useState<PatientRequest[]>([]);
  const [myDonors, setMyDonors] = useState<DonorListing[]>([]);
  const [myPatients, setMyPatients] = useState<PatientRequest[]>([]);
  const [matches, setMatches] = useState<MatchRequest[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [registerOpen, setRegisterOpen] = useState(false);
  const [registerMode, setRegisterMode] = useState<'donor' | 'patient'>('donor');

  const [connectDonor, setConnectDonor] = useState<DonorListing | null>(null);
  const [connectPatient, setConnectPatient] = useState<PatientRequest | null>(null);

  const refreshAll = useCallback(async () => {
    if (!authReady || !user) {
      setDonors([]);
      setPatients([]);
      setMyDonors([]);
      setMyPatients([]);
      setMatches([]);
      return;
    }

    setLoadingData(true);
    try {
      const [dirDonors, dirPatients, ownDonors, ownPatients, ownMatches] = await Promise.all([
        fetchAvailableDonors(isAdmin),
        fetchSeekingPatients(isAdmin),
        fetchMyDonorListings(user.uid),
        fetchMyPatientRequests(user.uid),
        fetchMyMatches(user.uid, isAdmin),
      ]);
      setDonors(dirDonors);
      setPatients(dirPatients);
      setMyDonors(ownDonors);
      setMyPatients(ownPatients);
      setMatches(ownMatches);
    } finally {
      setLoadingData(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const openRegister = async (mode: 'donor' | 'patient' = 'donor') => {
    if (!user) {
      const ok = await signInWithGoogle();
      if (!ok) return;
    }
    setRegisterMode(mode);
    setRegisterOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Navbar
        activeView={activeView}
        onNavigate={setActiveView}
        onOpenRegister={() => openRegister('donor')}
      />

      {authError && (
        <div className="max-w-7xl w-full mx-auto px-6 pt-4">
          <div className="flex items-center justify-between gap-4 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3">
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              className="text-xs font-medium underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeView === 'home' && (
          <OverviewPage
            donorCount={donors.length}
            patientCount={patients.length}
            matchCount={matches.length}
            onNavigate={setActiveView}
            onOpenRegister={openRegister}
          />
        )}

        {activeView === 'directory' && (
          <DirectoryPage
            donors={donors}
            patients={patients}
            loading={loadingData}
            onRefresh={refreshAll}
            onOpenRegister={openRegister}
            onConnectDonor={(donor) => setConnectDonor(donor)}
            onConnectPatient={(patient) => setConnectPatient(patient)}
          />
        )}

        {activeView === 'matches' && (
          <MatchesPage
            matches={matches}
            loading={loadingData}
            onRefresh={refreshAll}
            onGoDirectory={() => setActiveView('directory')}
          />
        )}

        {activeView === 'bot' && <InquiryBotPage />}

        {activeView === 'profile' && (
          <ProfilePage
            myDonors={myDonors}
            myPatients={myPatients}
            onRefresh={refreshAll}
            onOpenRegister={openRegister}
          />
        )}
      </main>

      <footer className="bg-white border-t border-[#E2E8F0] mt-16">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <p>© {new Date().getFullYear()} Organ Donation Platform · Altruistic transplant coordination</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveView('directory')}
              className="hover:text-[#0F172A] cursor-pointer"
            >
              Directory
            </button>
            <button
              type="button"
              onClick={() => setActiveView('bot')}
              className="hover:text-[#0F172A] cursor-pointer"
            >
              Inquiry Bot
            </button>
            <button
              type="button"
              onClick={() => setActiveView('profile')}
              className="hover:text-[#0F172A] cursor-pointer"
            >
              Privacy Profile
            </button>
          </div>
        </div>
      </footer>

      <RegisterModal
        open={registerOpen}
        initialMode={registerMode}
        onClose={() => setRegisterOpen(false)}
        onSuccess={async () => {
          await refreshAll();
          setActiveView('directory');
        }}
      />

      <ConnectModal
        open={Boolean(connectDonor || connectPatient)}
        targetDonor={connectDonor}
        targetPatient={connectPatient}
        myDonors={myDonors}
        myPatients={myPatients}
        onClose={() => {
          setConnectDonor(null);
          setConnectPatient(null);
        }}
        onOpenRegister={openRegister}
        onCreated={async () => {
          await refreshAll();
          setActiveView('matches');
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PlatformShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
