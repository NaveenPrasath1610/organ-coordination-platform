# Security Specification — Organ Donation Platform

## 1. Data Invariants
1. **Strict PII Isolation**: Email addresses, phone numbers, and emergency contacts reside exclusively in `/contact_details/{userId}`, readable and writable only by `userId` (owner) or a verified admin. Directory collections (`/donor_listings`, `/patient_requests`) never store email, phone, or home address fields.
2. **Identity Integrity**: Every document created in `/users`, `/contact_details`, `/donor_listings`, `/patient_requests`, and `/bot_inquiries` must bind its `uid` / `ownerId` strictly to `request.auth.uid` and preserve it immutably on update.
3. **No Self-Verification / No Self-Admin**: Users cannot create or update `verified: true` on donor listings or patient requests, cannot assign themselves `accountType: 'coordinator'`, and cannot write to `/admins/{userId}`.
4. **Master Gate for Coordination Threads**: Messages in `/match_requests/{matchId}/messages/{messageId}` are only readable by `donorUid`, `patientUid`, or a verified admin from the parent `/match_requests/{matchId}` document, and new messages can only be created when the parent match status is `pending` or `accepted`.
5. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time` on creation and `updatedAt == request.time` on updates.
6. **Terminal State Locking**: Once a `match_requests` document reaches `declined`, `cancelled`, or `completed`, non-admin clients cannot perform further updates. Once a `patient_requests` document reaches `fulfilled`, non-admin clients cannot reopen or alter it.
7. **Email Verification Gate**: All standard authenticated writes require `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Donor Listing**: `POST /donor_listings/d1` with `ownerId: "victim-uid"` when `request.auth.uid == "attacker-uid"`.
2. **Self-Verification Escalation**: `POST /donor_listings/d2` with `verified: true` by a non-admin user.
3. **Shadow Ghost Field Injection**: `POST /donor_listings/d3` including `"isAdmin": true` or `"internalScore": 99`.
4. **PII Cross-Read**: `GET /contact_details/victim-uid` by `attacker-uid`.
5. **Blanket Query Scraping on Match Requests**: `LIST /match_requests` without scoping to `donorUid == auth.uid` or `patientUid == auth.uid`.
6. **Path ID Poisoning**: `POST /donor_listings/<1500-char-invalid-id$!>` with symbols and length > 128.
7. **Orphaned Match Creation**: `POST /match_requests/m1` referencing non-existent `donorListingId` or `patientRequestId`.
8. **Counterparty Forgery on Match Creation**: `POST /match_requests/m2` where `initiatorUid == "attacker-uid"` but `donorUid` and `patientUid` belong to two unrelated users.
9. **State Shortcutting on Match Update**: Initiator attempts to update their own `pending` match request directly to `status: "accepted"`.
10. **Terminal State Tampering**: Participant attempts to change `status` from `"declined"` back to `"accepted"`.
11. **Unverified Admin Email Spoof**: Request with `request.auth.token.email == "naveenprasath862@gmail.com"` and `email_verified: false` reading `/contact_details/other-uid`.
12. **Oversized Array / String Poisoning**: `POST /donor_listings/d4` with `organs` containing 8 items or `healthSummary` exceeding 500 characters.
