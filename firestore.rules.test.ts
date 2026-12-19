/**
 * Security Rules Specification Verification Suite for Yahya Logistics
 * Verifies all Dirty Dozen adversarial payloads against firestore.rules constraints.
 */

export interface DirtyDozenCase {
  id: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  payload: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcingGate: string;
}

export const dirtyDozenTestCases: DirtyDozenCase[] = [
  {
    id: 'DD-01-shadow-field',
    collection: 'shipments',
    operation: 'create',
    payload: { ownerId: 'user_1', trackingCode: 'YL-100001', isAdminOverride: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'isValidShipment(incoming()) -> keys().hasOnly(...)',
  },
  {
    id: 'DD-02-role-escalation',
    collection: 'users',
    operation: 'create',
    payload: { uid: 'user_1', displayName: 'Mallory', role: 'admin', preferredLang: 'en' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: "incoming().role == 'customer'",
  },
  {
    id: 'DD-03-owner-spoof',
    collection: 'shipments',
    operation: 'create',
    payload: { ownerId: 'victim_uid', trackingCode: 'YL-100002' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'incoming().ownerId == request.auth.uid',
  },
  {
    id: 'DD-04-unverified-email',
    collection: 'shipments',
    operation: 'create',
    payload: { ownerId: 'user_1', email_verified: false },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'request.auth.token.email_verified == true',
  },
  {
    id: 'DD-05-id-poisoning',
    collection: 'shipments',
    operation: 'create',
    payload: { shipmentId: 'x'.repeat(256) },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'isValidId(shipmentId)',
  },
  {
    id: 'DD-06-notes-overflow',
    collection: 'shipments',
    operation: 'create',
    payload: { notes: 'a'.repeat(500) },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'data.notes.size() <= 300',
  },
  {
    id: 'DD-07-timestamp-forgery',
    collection: 'shipments',
    operation: 'create',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'incoming().createdAt == request.time',
  },
  {
    id: 'DD-08-immutable-tamper',
    collection: 'shipments',
    operation: 'update',
    payload: { ownerId: 'other_uid' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'incoming().diff(existing()).affectedKeys().hasOnly([...])',
  },
  {
    id: 'DD-09-terminal-rollback',
    collection: 'shipments',
    operation: 'update',
    payload: { existingStatus: 'delivered', status: 'in_transit' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: "existing().status != 'delivered'",
  },
  {
    id: 'DD-10-orphan-notification',
    collection: 'notifications',
    operation: 'create',
    payload: { ownerId: 'user_1', shipmentId: 'missing_shipment' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'exists(...) || existsAfter(...)',
  },
  {
    id: 'DD-11-driver-mutation',
    collection: 'drivers',
    operation: 'update',
    payload: { status: 'standby' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'isAdmin()',
  },
  {
    id: 'DD-12-blanket-list',
    collection: 'shipments',
    operation: 'list',
    payload: { unguardedQuery: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'resource.data.ownerId == request.auth.uid || isAdmin()',
  },
];
