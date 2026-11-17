# JeevaSetu database design

## Scope and trust boundaries

The initial deployment is a small pilot at ATME College of Engineering and
nearby collection areas. Firestore is the intended persistence layer; the Week
1 frontend uses browser-local mock data and the FastAPI endpoints are
placeholders.

An authorized human inspector alone records food-suitability decisions.
Neither AI nor an automated system determines that food is safe for human
consumption. An unsuitable decision removes a donation from NGO food listings
and may create an organic-waste recovery referral.

All collection timestamps should be stored as Firestore timestamps in UTC.
`id` is the Firestore document ID. `latitude` and `longitude` are optional
until a validated location is available.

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
| `foodCategory` | string | Example: prepared meal, produce, bakery |
| `quantity` | number | Positive quantity |
| `preparedTime` | timestamp | Time prepared |
| `pickupDeadline` | timestamp | Latest proposed pickup time |
| `location` | string | Pickup location |
| `latitude` | number or null | Optional map coordinate |
| `longitude` | number or null | Optional map coordinate |
| `status` | string | One of the statuses below |
| `createdAt` | timestamp | UTC creation time |

Statuses: `pending_inspection`, `suitable`, `unsuitable`,
`available_for_ngo`, `accepted`, `picked_up`, `distributed`,
`recovery_referred`, `recovered`.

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

## Suggested indexes and access rules (Week 2)

- Query `food_donations` by `status` and `createdAt` for inspection and NGO
  queues.
- Query donations by `donorId` and `createdAt` for donor history.
- Query `recovery_requests` by `status` and `createdAt` for partner queues.
- Require authenticated, role-authorized server rules for every write.
- Permit only authorized inspectors to create inspections and change the
  suitability decision.
- Prevent NGO accounts from reading `pending_inspection` or
  `recovery_referred` food as available donations.
- Do not rely on the Week 1 role selector as an access-control mechanism.
