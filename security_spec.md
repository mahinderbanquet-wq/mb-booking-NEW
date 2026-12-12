# Security Specification — Mahinder Banquet Booking & Receipt Desk

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: Every booking (`/users/{userId}/bookings/{bookingId}`) and firm setting (`/users/{userId}/settings/{settingId}`) contains customer or business contact PII (`mobileNumber`, `customerAddress`, `firmPhone`, `email`) and is strictly readable and writable only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) or verified admin (`mahinderbanquet@gmail.com`).
2. **Path Variable Hardening**: Every document ID (`userId`, `settingId`, `bookingId`) on single-doc operations must match `^[a-zA-Z0-9_-]+$` and be `<= 128` characters.
3. **Immutable Ownership & Creation Timestamps**: `ownerId` (or `uid`) and `createdAt` must be set to `request.auth.uid` and `request.time` on creation and cannot be modified on update.
4. **Strict Payload Blueprints**: Every `create` and `update` call enforces `keys().hasAll(...)`, `keys().hasOnly(...)`, exact field types, `bookingType in ['AC', 'Non-AC']`, and string `.size()` bounds to prevent shadow fields and resource exhaustion.
5. **No Blanket List Reads**: `allow list` explicitly checks `resource.data.ownerId == request.auth.uid`.

## 2. Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated read or write to `/users/u1/bookings/bk_1`.
2. Unverified email (`email_verified: false`) attempting to create `/users/u1/bookings/bk_1`.
3. Cross-user `get` on `/users/u2/bookings/bk_1` by authenticated user `u1`.
4. Cross-user `list` on `/users/u2/bookings` by authenticated user `u1`.
5. Identity spoofing on create: user `u1` creating `/users/u1/bookings/bk_1` with `ownerId: "u2"`.
6. Shadow field injection on create: including `isVerified: true` or `adminOverride: true` in booking payload.
7. Oversized ID poisoning: writing to `/users/u1/bookings/${'a'.repeat(200)}`.
8. Oversized string DoS: creating a booking with `notes` exceeding 1000 characters.
9. Invalid enum value: creating a booking with `bookingType: "Deluxe"`.
10. Client-forged timestamp: creating a booking with `createdAt` not equal to `request.time`.
11. Mutating immutable fields on update: changing `ownerId` or `createdAt` on an existing booking.
12. Email spoofing as admin: token with `email: "mahinderbanquet@gmail.com"` and `email_verified: false`.
