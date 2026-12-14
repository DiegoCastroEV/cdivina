# Security Specification — Conversa Divina

## 1. Data Invariants
1. **Default Deny**: All unmatched paths deny read and write (`match /{document=**} { allow read, write: if false; }`).
2. **Mural Visibility Isolation**: Public `list` and `get` on `/letters/{letterId}` and `/letters/{letterId}/comforts/{comfortId}` only return documents with `status == 'approved'`. Pending (including crisis-flagged) and rejected content is strictly restricted to verified administrators (`isAdmin()`) or the signed-in owner.
3. **Envelope Non-Enumeration**: `/envelopes/{token}` strictly forbids public `list` queries (`allow list: if isAdmin()`). Envelopes can only be retrieved by exact `get` using an unpredictable token of length >= 18 matching `^[a-zA-Z0-9_\-]+$`.
4. **Master Gate on Comforts**: A comfort message in `/letters/{letterId}/comforts/{comfortId}` can only be created when the parent letter exists, has `status == 'approved'`, and has `repliesOpen == true`.
5. **Atomic Comfort Counter**: Incrementing `comfortCount` on `/letters/{letterId}` requires `incoming().comfortCount == existing().comfortCount + 1` AND `existsAfter(/databases/$(database)/documents/letters/$(letterId)/comforts/$(incoming().lastComfortId))` in the same atomic batch.
6. **Guest Ownership Without Secret Leak**: Guest letters store their random secret in `/letterKeys/{letterId}` (`allow read: if false`). Guest deletion or reply-toggling requires atomically writing `/letterProofs/$(token)` (`allow read: if false`) in the same batch, verified via `existsAfter`.
7. **Strict Private Corner Isolation**: `/users/{userId}/journal/{entryId}` and `/users/{userId}/favorites/{favId}` require `isVerifiedUser() && request.auth.uid == userId` for every operation.
8. **Admin Verification**: `isAdmin()` mandates `request.auth != null && request.auth.token.email_verified == true` alongside either the bootstrapped owner email or a document in `/admins/{uid}` (which is non-writable from clients).
9. **Temporal Integrity & Immutability**: `createdAt == request.time` on create; `createdAt` and `authorUid` are immutable on update; `updatedAt == request.time` on update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Letter Create**: Adding `isAdmin: true` or `verified: true` to a `/letters/{id}` payload -> DENIED by `hasOnly(...)`.
2. **Oversized Message (Denial of Wallet)**: Submitting a 501+ character letter or 401+ character comfort message -> DENIED by `.size() <= 500` / `.size() <= 400`.
3. **ID Poisoning**: Attempting to create `/letters/../../etc/passwd` or a 200-char document ID -> DENIED by `isValidId(letterId)`.
4. **Identity Spoofing on Letter Create**: Signed-in user `uidA` setting `authorUid: "uidB"` -> DENIED by `incoming().authorUid == request.auth.uid`.
5. **Unverified Admin Email Spoofing**: Auth token with owner email but `email_verified: false` attempting to list `/reports` -> DENIED by `isVerifiedUser()`.
6. **Unauthorized Envelope Enumeration**: Public user executing `list` on `/envelopes` -> DENIED by `allow list: if isAdmin()`.
7. **Predictable Short Envelope Token**: Creating `/envelopes/1234` (length < 18) -> DENIED by `token.size() >= 18`.
8. **Comfort on Closed or Pending Letter**: Creating `/letters/{id}/comforts/{cid}` when parent has `repliesOpen: false` or `status: 'pending'` -> DENIED by Master Gate `get()`.
9. **Phantom Comfort Count Inflation**: Updating `comfortCount` from `0` to `10` or without an accompanying comfort doc in the batch -> DENIED by `+ 1` and `existsAfter`.
10. **Forged Guest Letter Deletion**: Random user attempting to delete another guest's letter without knowing the unreadable `/letterKeys/{id}.token` -> DENIED by `hasGuestLetterProof`.
11. **Cross-User Journal Read**: Authenticated `uidA` attempting to read `/users/uidB/journal/entry1` -> DENIED by `request.auth.uid == userId`.
12. **Client-Spoofed Timestamp & Self-Promotion**: Creating a letter with backdated `createdAt` or writing `/admins/{uid}` -> DENIED by `incoming().createdAt == request.time` and `/admins` write-deny.
