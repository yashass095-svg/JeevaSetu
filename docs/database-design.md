# JeevaSetu database design

## Scope and trust boundaries

The initial deployment is a small pilot at ATME College of Engineering and
nearby collection areas. The frontend uses Firebase Authentication and Cloud
Firestore. FastAPI endpoints remain placeholders and are not part of the
donation write path.

An authorized human inspector alone records food-suitability decisions.
Neither AI nor an automated system determines that food is safe for human
consumption. An unsuitable decision removes a donation from NGO food listings
and may create an organic-waste recovery referral.

All collection timestamps should be stored as Firestore timestamps in UTC.
`id` is the Firestore document ID. `latitude` and `longitude` are optional
until a validated location is available; they must both be null or both be
valid coordinates.

## Collections

### `users`

| Field | Type | Notes |
|---|---|---|
| `id` | string | Firebase Auth UID / document ID |
| `name` | string | Display name |
| `email` | string | Sign-in email |
| `role` | string | `donor`, `inspector`, `ngo`, `recovery`, or `admin` |
| `phone` | string | Contact number |
| `location` | string | Pilot-area address or locality |
| `createdAt` | timestamp | UTC creation time |

### `food_donations`

| Field | Type | Notes |
|---|---|---|
| `id` | string | Document ID |
| `donorId` | string | Reference to `users.id` |
| `foodName` | string | Short food description |
| `foodCategory` | string | `Prepared meal`, `Produce`, `Bakery`, `Packaged food`, or `Organic by-product` |
| `quantity` | integer | Whole number from 1 through 10,000 |
| `preparedTime` | timestamp | Time prepared |
| `pickupDeadline` | timestamp | Latest proposed pickup time |
| `location` | string | Pickup location |
| `latitude` | number or null | Optional coordinate from -90 through 90; paired with longitude |
| `longitude` | number or null | Optional coordinate from -180 through 180; paired with latitude |
| `status` | string | One of the statuses below |
| `createdAt` | timestamp | UTC creation time |
| `acceptedBy` | string | NGO account UID that accepted the donation |
| `acceptedAt` | timestamp | UTC acceptance time |
| `pickedUpAt` | timestamp | UTC pickup confirmation time |
| `distributedAt` | timestamp | UTC distribution confirmation time |
| `recoveryPartnerId` | string | Recovery account UID assigned to the referral |
| `updatedAt` | timestamp | UTC time of the latest workflow transition |

Statuses: `pending_inspection`, `available_for_ngo`, `accepted`,
`picked_up`, `distributed`, `recovery_referred`, `recovered`.
Suitability decisions (`suitable` or `unsuitable`) are stored on inspection
records, not as donation statuses.

### `food_donations/{donationId}/tracking/current`

Live GPS sharing is optional and begins only when the assigned NGO confirms
pickup and a valid initial browser location is available. The subcollection
contains only the latest point; it is not a location history.

| Field | Type | Notes |
|---|---|---|
| `volunteerUid` | string | Assigned NGO account UID; immutable |
| `latitude` | number or null | Current coordinate while active; cleared when stopped |
| `longitude` | number or null | Current coordinate while active; cleared when stopped |
| `accuracyM` | number or null | Browser-reported accuracy; cleared when stopped |
| `startedAt` | timestamp | UTC pickup time; immutable |
| `updatedAt` | timestamp | UTC time of the latest location update |
| `isActive` | boolean | Whether location sharing is active |
| `stoppedAt` | timestamp or null | UTC stop time; null only while active |

Only the donation's owning donor, assigned NGO, and an administrator may read
the current tracking document. Only the assigned NGO may update it while the
donation is picked up. Stopping sharing or confirming distribution marks the
record inactive and clears its coordinates. Inspectors, recovery partners,
other donors, and other NGOs cannot read tracking data. No tracking collection
listing or location-history documents are used.

### `inspections`

| Field | Type | Notes |
|---|---|---|
| `id` | string | Document ID |
| `donationId` | string | Reference to `food_donations.id` |
| `inspectorId` | string | Reference to authorized `users.id` |
| `decision` | string | `suitable` or `unsuitable`; human recorded |
| `notes` | string | Inspection notes |
| `inspectedAt` | timestamp | UTC inspection time |

### `recovery_requests`

| Field | Type | Notes |
|---|---|---|
| `id` | string | Document ID |
| `donationId` | string | Reference to an unsuitable donation |
| `recoveryPartnerId` | string or null | Assigned recovery partner |
| `recoveryMethod` | string | `composting`, `biodegradable_processing`, or `farming` |
| `status` | string | Suggested workflow: `pending`, `accepted`, `recovered` |
| `createdAt` | timestamp | UTC referral time |
| `acceptedAt` | timestamp | UTC time a recovery partner accepts the request |
| `recoveredAt` | timestamp | UTC recovery completion time |

Each recovery request uses the related donation ID as its document ID, allowing
at most one request per donation. A recovery partner can claim only an
unassigned referral; subsequent transitions are restricted to that partner.

### `ngo_declines`

| Field | Type | Notes |
|---|---|---|
| `donationId` | string | Reference to `food_donations.id` |
| `ngoId` | string | Firebase Auth UID of the declining NGO |
| `createdAt` | timestamp | UTC decline time |

Document IDs are the authoritative record IDs and are mapped to `id` by the
frontend. Donation submission uses `addDoc` on `food_donations`; all workflow
timestamps are Firestore `Timestamp` values, with server timestamps for
creation and transitions.

## Authentication and access rules

The root `firestore.rules` file is the deployable ruleset, configured through
`firebase.json`. It denies unmatched reads and writes, permits self-registration
only as a donor, and checks all other operations against `users/{uid}.role`.
Do not grant public access or let clients modify their own role. Create
Firebase Authentication accounts for staff and provision their `users/{uid}`
profiles using a trusted Firebase Console/admin workflow.

Enable the Email/Password sign-in provider in Firebase Authentication before
using the login form. Deploy the included rules with the Firebase CLI or publish
them in the Firestore Rules console. Donor, inspector, NGO, recovery, and admin
queries are filtered to satisfy the role-specific rules. No composite query
indexes are required by the current frontend queries.

### Trusted administrator provisioning

Use this workflow only for an existing Firebase Authentication account that
has no `users/{uid}` document, has an incomplete profile, or is an approved
staff account. The application does not infer a role from the email address
and does not create or repair profiles for existing accounts during sign-in.

1. In Firebase Console → Authentication → Users, find the account and verify
   its identity. Copy the Firebase Auth UID; do not use the email as the
   Firestore document ID.
2. In Cloud Firestore → Data → `users`, create a document whose ID is exactly
   that UID, or edit the existing document if repairing it.
3. Add all of these fields with the indicated types:

   | Field | Type | Requirement |
   |---|---|---|
   | `name` | string | 1–100 characters |
   | `email` | string | Must match the account's Firebase Auth email |
   | `role` | string | Explicitly assign `donor`, `inspector`, `ngo`, `recovery`, or `admin` |
   | `phone` | string | Use the verified contact value or an empty string |
   | `location` | string | Use the verified location or an empty string |
   | `createdAt` | timestamp | Firestore Timestamp |

4. For an ordinary existing participant, assign `donor` only after verifying
   the account. Assign a staff role only after the project administrator has
   approved that account for the role. Never accept role selection from the
   client or copy a role from user-controlled input. Do not change a valid
   existing role just to repair unrelated profile fields.
5. Have the user sign out and sign in again. The app reads the profile at
   `users/{Auth UID}` and routes to the dashboard for the stored, validated
   lowercase role.

Creating or changing profiles through Firebase Console is a privileged
administrative operation; Firestore client rules intentionally deny profile
updates and restrict client-side profile creation to the signed-in user's own
donor profile. Limit Console access to trusted project administrators. Do not
put service-account credentials in the frontend.
