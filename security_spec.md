# Yahya Logistics Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Integrity**: Every user profile (`/users/{userId}`) may only be read or written by the authenticated owner (`request.auth.uid == userId`) or a verified admin. Self-registration is strictly locked to `role == 'customer'` so no user can escalate to `'admin'` or `'driver'`.
2. **Shipment Ownership & Terminal Locking**: Every `/shipments/{shipmentId}` document must have `ownerId == request.auth.uid` on creation, `createdAt == request.time`, `updatedAt == request.time`, and valid bounded strings. Once `status == 'delivered'`, non-admin users cannot revert or alter the shipment.
3. **Notification Scoping & Atomicity**: Notifications (`/notifications/{notificationId}`) must reference an existing or atomically created shipment (`exists(/databases/$(database)/documents/shipments/$(incoming().shipmentId)) || existsAfter(...)`) and belong to the authenticated owner (`ownerId == request.auth.uid`), with `read` being the only user-mutable field on update.
4. **Admin & Fleet Telemetry Isolation**: Only verified administrators (`admins/{uid}` or verified bootstrap admin email `mohammedjabbar78699@gmail.com` with `email_verified == true`) can create/modify `/drivers/{driverId}` or `/admins/{userId}` documents, or list all shipments across customers.
5. **Zero Blanket List Queries**: Every `allow list` explicitly checks `resource.data.ownerId == request.auth.uid` or `isAdmin()`, never delegating filtering to the client.

## 2. The Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on Shipment Create**: Adding `"isAdminOverride": true` to a shipment payload -> blocked by `keys().hasOnly(...)`.
2. **Self-Assigned Admin Role on User Profile**: Creating `/users/{uid}` with `"role": "admin"` -> blocked by `incoming().role == 'customer'`.
3. **Owner Spoofing on Shipment Create**: Setting `ownerId: "victim_uid"` while authenticated as `"attacker_uid"` -> blocked by `incoming().ownerId == request.auth.uid`.
4. **Unverified Email Bypass**: Attempting write with `email_verified: false` -> blocked by `isVerifiedUser()`.
5. **1MB String Poisoning in Document ID**: Creating `/shipments/{1500_char_id}` -> blocked by `isValidId(shipmentId)`.
6. **1MB String Poisoning in Notes**: Sending a 5000-char `notes` string -> blocked by `data.notes.size() <= 300`.
7. **Timestamp Forgery**: Sending client-side `createdAt` or `updatedAt` != `request.time` -> blocked by `incoming().createdAt == request.time`.
8. **Immutable Field Tampering**: Updating `ownerId`, `trackingCode`, or `createdAt` on an existing shipment -> blocked by `affectedKeys().hasOnly(...)` & immutability assertions.
9. **Terminal State Rollback**: Non-admin attempting to update a shipment whose `existing().status == 'delivered'` -> blocked by terminal state lock.
10. **Orphan Notification Creation**: Creating a notification referencing a non-existent `shipmentId` -> blocked by `exists(...) || existsAfter(...)`.
11. **Unauthorized Fleet Driver Mutation**: Non-admin attempting to edit `/drivers/drv_1` -> blocked by `isAdmin()`.
12. **Blanket Shipment Scrape**: Non-admin running `getDocs(collection(db, 'shipments'))` without `where('ownerId', '==', uid)` -> blocked by `allow list: if isAdmin() || (isSignedIn() && resource.data.ownerId == request.auth.uid)`.
