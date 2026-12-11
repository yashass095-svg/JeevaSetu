import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  after,
  before,
  beforeEach,
  test,
} from "node:test";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  query,
} from "firebase/firestore";

const PROJECT_ID = "demo-jeevasetu";
const DONATION_ID = "rules-test-donation";
const DONATIONS = "food_donations";
const USER_IDS = {
  donor: "rules-test-donor",
  otherDonor: "rules-test-other-donor",
  inspector: "rules-test-inspector",
  ngo: "rules-test-ngo",
  otherNgo: "rules-test-other-ngo",
  recovery: "rules-test-recovery",
  otherRecovery: "rules-test-other-recovery",
  admin: "rules-test-admin",
};
const fixtureTimestamp = Timestamp.fromDate(
  new Date("2026-12-09T10:00:00.000Z"),
);
const rules = readFileSync(
  fileURLToPath(new URL("../../firestore.rules", import.meta.url)),
  "utf8",
);

let testEnvironment;

before(async () => {
  testEnvironment = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules },
  });
});

beforeEach(async () => {
  await testEnvironment.clearFirestore();
});

after(async () => {
  await testEnvironment?.cleanup();
});

function databaseFor(role) {
  const uid = USER_IDS[role];
  return testEnvironment
    .authenticatedContext(uid, { email: `${uid}@rules.test` })
    .firestore();
}

function donationReference(database, donationId = DONATION_ID) {
  return doc(database, DONATIONS, donationId);
}

function trackingReference(database, donationId = DONATION_ID) {
  return doc(database, ...[DONATIONS, donationId, "tracking", "current"]);
}

function activeTrackingData(volunteerUid = USER_IDS.ngo, useServerTimestamps = false) {
  return {
    volunteerUid,
    latitude: 12.9716,
    longitude: 77.5946,
    accuracyM: 18,
    startedAt: useServerTimestamps ? serverTimestamp() : fixtureTimestamp,
    updatedAt: useServerTimestamps ? serverTimestamp() : fixtureTimestamp,
    isActive: true,
    stoppedAt: null,
  };
}

function baseDonationData({
  status = "picked_up",
  donorId = USER_IDS.donor,
  acceptedBy = USER_IDS.ngo,
} = {}) {
  return {
    donorId,
    foodName: "Prepared meal",
    foodCategory: "Prepared meal",
    quantity: 12,
    preparedTime: fixtureTimestamp,
    pickupDeadline: Timestamp.fromDate(
      new Date("2026-12-09T16:00:00.000Z"),
    ),
    location: "Campus dining hall",
    latitude: null,
    longitude: null,
    status,
    createdAt: fixtureTimestamp,
    acceptedBy,
    acceptedAt: fixtureTimestamp,
    recoveryPartnerId: null,
  };
}

async function seed({
  status = "picked_up",
  withTracking = true,
  donorId = USER_IDS.donor,
  acceptedBy = USER_IDS.ngo,
} = {}) {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const database = context.firestore();
    for (const [role, uid] of Object.entries(USER_IDS)) {
      const profileRole = role === "otherDonor" ? "donor" :
        role === "otherNgo" ? "ngo" :
          role === "otherRecovery" ? "recovery" : role;
      await setDoc(doc(database, "users", uid), { role: profileRole });
    }
    await setDoc(
      donationReference(database),
      baseDonationData({ status, donorId, acceptedBy }),
    );
    if (withTracking) {
      await setDoc(
        trackingReference(database),
        activeTrackingData(acceptedBy),
      );
    }
  });
}

async function confirmPickupWithoutTracking(database, donationId = DONATION_ID) {
  const donationRef = donationReference(database, donationId);
  const trackingRef = trackingReference(database, donationId);
  await runTransaction(database, async (transaction) => {
    const [donation, tracking] = await Promise.all([
      transaction.get(donationRef),
      transaction.get(trackingRef),
    ]);
    assert.equal(donation.data()?.status, "accepted");
    assert.equal(tracking.exists(), false);
    transaction.update(donationRef, {
      status: "picked_up",
      pickedUpAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
}

async function confirmPickupWithTracking(database) {
  const donationRef = donationReference(database);
  const trackingRef = trackingReference(database);
  await runTransaction(database, async (transaction) => {
    const [donation, tracking] = await Promise.all([
      transaction.get(donationRef),
      transaction.get(trackingRef),
    ]);
    assert.equal(donation.data()?.status, "accepted");
    assert.equal(tracking.exists(), false);
    transaction.update(donationRef, {
      status: "picked_up",
      pickedUpAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    transaction.set(
      trackingRef,
      activeTrackingData(USER_IDS.ngo, true),
    );
  });
}

async function distribute(database, includeTracking = true) {
  const donationRef = donationReference(database);
  const trackingRef = trackingReference(database);
  await runTransaction(database, async (transaction) => {
    const [donation, tracking] = await Promise.all([
      transaction.get(donationRef),
      transaction.get(trackingRef),
    ]);
    assert.equal(donation.data()?.status, "picked_up");
    transaction.update(donationRef, {
      status: "distributed",
      distributedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (includeTracking && tracking.exists()) {
      transaction.update(trackingRef, {
        latitude: null,
        longitude: null,
        accuracyM: null,
        isActive: false,
        updatedAt: serverTimestamp(),
        stoppedAt: serverTimestamp(),
      });
    }
  });
}

async function seedUsersOnly() {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const database = context.firestore();
    for (const [role, uid] of Object.entries(USER_IDS)) {
      const profileRole = role === "otherDonor" ? "donor" :
        role === "otherNgo" ? "ngo" :
          role === "otherRecovery" ? "recovery" : role;
      await setDoc(doc(database, "users", uid), { role: profileRole });
    }
  });
}

function donationSubmission() {
  return {
    donorId: USER_IDS.donor,
    foodName: "Prepared meal",
    foodCategory: "Prepared meal",
    quantity: 12,
    preparedTime: fixtureTimestamp,
    pickupDeadline: Timestamp.fromDate(
      new Date("2026-12-09T16:00:00.000Z"),
    ),
    location: "Campus dining hall",
    latitude: null,
    longitude: null,
    status: "pending_inspection",
    createdAt: serverTimestamp(),
  };
}

test("donor reads only their own donation tracking", async () => {
  await seed();
  const donorDatabase = databaseFor("donor");
  const otherDonorDatabase = databaseFor("otherDonor");

  await assertSucceeds(getDoc(trackingReference(donorDatabase)));
  await assertFails(getDoc(trackingReference(otherDonorDatabase)));
});

test("assigned NGO reads and updates its active tracking record", async () => {
  await seed();
  const ngoDatabase = databaseFor("ngo");

  await assertSucceeds(getDoc(trackingReference(ngoDatabase)));
  await assertSucceeds(
    updateDoc(trackingReference(ngoDatabase), {
      latitude: 12.972,
      longitude: 77.595,
      accuracyM: 12,
      updatedAt: serverTimestamp(),
    }),
  );
});

test("administrator can read tracking", async () => {
  await seed();
  await assertSucceeds(
    getDoc(trackingReference(databaseFor("admin"))),
  );
});

test("unassigned NGO, inspector, and recovery partner cannot read tracking", async () => {
  await seed();
  for (const role of ["otherNgo", "inspector", "recovery", "otherDonor"]) {
    await assertFails(
      getDoc(trackingReference(databaseFor(role))),
    );
  }
});

test("tracking cannot be listed, including by otherwise authorized users", async () => {
  await seed();
  for (const role of ["donor", "ngo", "admin", "inspector", "recovery"]) {
    await assertFails(
      getDocs(
        collection(
          databaseFor(role),
          DONATIONS,
          DONATION_ID,
          "tracking",
        ),
      ),
    );
  }
});

test("tracking documents outside the current document are inaccessible", async () => {
  await seed();
  const ngoDatabase = databaseFor("ngo");
  const historyReference = doc(
    ngoDatabase,
    DONATIONS,
    DONATION_ID,
    "tracking",
    "history",
  );
  await assertFails(getDoc(historyReference));
  await assertFails(
    setDoc(
      historyReference,
      activeTrackingData(USER_IDS.ngo, true),
    ),
  );
});

test("pickup without GPS is allowed and creates no tracking record", async () => {
  await seed({ status: "accepted", withTracking: false });
  const ngoDatabase = databaseFor("ngo");

  await assertSucceeds(confirmPickupWithoutTracking(ngoDatabase));
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const snapshot = await getDoc(
      trackingReference(context.firestore()),
    );
    assert.equal(snapshot.exists(), false);
  });
});

test("valid tracking creation is allowed only with the pickup transition", async () => {
  await seed({ status: "accepted", withTracking: false });
  const ngoDatabase = databaseFor("ngo");

  await assertSucceeds(confirmPickupWithTracking(ngoDatabase));

  await testEnvironment.clearFirestore();
  await seed({ status: "picked_up", withTracking: false });
  await assertFails(
    setDoc(
      trackingReference(ngoDatabase),
      activeTrackingData(USER_IDS.ngo, true),
    ),
  );
});

test("invalid coordinates and unauthorized tracking fields are rejected", async () => {
  await seed();
  const ngoDatabase = databaseFor("ngo");
  const trackingRef = trackingReference(ngoDatabase);

  for (const invalidUpdate of [
    { latitude: 91, longitude: 77.5, accuracyM: 10 },
    { latitude: 12, longitude: -181, accuracyM: 10 },
    { latitude: 12, longitude: 77, accuracyM: -1 },
    { volunteerUid: USER_IDS.otherNgo },
    { isActive: false },
    { extraField: "not allowed" },
  ]) {
    await assertFails(
      updateDoc(trackingRef, {
        ...invalidUpdate,
        updatedAt: serverTimestamp(),
      }),
    );
  }
  for (const role of ["otherNgo", "inspector", "recovery"]) {
    await assertFails(
      updateDoc(trackingReference(databaseFor(role)), {
        latitude: 12,
        longitude: 77,
        accuracyM: 10,
        updatedAt: serverTimestamp(),
      }),
    );
  }
});

test("stopped tracking cannot be restarted", async () => {
  await seed();
  const ngoDatabase = databaseFor("ngo");
  const trackingRef = trackingReference(ngoDatabase);

  await assertSucceeds(
    updateDoc(trackingRef, {
      latitude: null,
      longitude: null,
      accuracyM: null,
      isActive: false,
      updatedAt: serverTimestamp(),
      stoppedAt: serverTimestamp(),
    }),
  );
  await assertFails(
    updateDoc(trackingRef, {
      latitude: 12.972,
      longitude: 77.595,
      accuracyM: 12,
      isActive: true,
      updatedAt: serverTimestamp(),
      stoppedAt: null,
    }),
  );
});

test("distribution atomically stops tracking and clears current coordinates", async () => {
  await seed();
  await assertSucceeds(distribute(databaseFor("ngo")));

  const adminDatabase = databaseFor("admin");
  const [donation, tracking] = await Promise.all([
    getDoc(donationReference(adminDatabase)),
    getDoc(trackingReference(adminDatabase)),
  ]);
  assert.equal(donation.data()?.status, "distributed");
  assert.equal(tracking.data()?.isActive, false);
  assert.equal(tracking.data()?.latitude, null);
  assert.equal(tracking.data()?.longitude, null);
  assert.equal(tracking.data()?.accuracyM, null);
  await assertFails(
    updateDoc(trackingReference(databaseFor("ngo")), {
      latitude: 12,
      longitude: 77,
      accuracyM: 10,
      updatedAt: serverTimestamp(),
    }),
  );
});

test("distribution succeeds when tracking does not exist", async () => {
  await seed({ status: "picked_up", withTracking: false });
  await assertSucceeds(distribute(databaseFor("ngo"), false));
});

test("NGO can refresh dashboard and distribute after manually stopping tracking", async () => {
  await seed();
  const ngoDatabase = databaseFor("ngo");
  const trackingRef = trackingReference(ngoDatabase);
  const donationRef = donationReference(ngoDatabase);

  await assertSucceeds(
    updateDoc(trackingRef, {
      latitude: null,
      longitude: null,
      accuracyM: null,
      isActive: false,
      updatedAt: serverTimestamp(),
      stoppedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(getDoc(trackingRef));
  await assertSucceeds(
    getDocs(
      query(
        collection(ngoDatabase, DONATIONS),
        where("acceptedBy", "==", USER_IDS.ngo),
      ),
    ),
  );
  await assertSucceeds(
    getDocs(
      query(
        collection(ngoDatabase, DONATIONS),
        where("status", "==", "available_for_ngo"),
      ),
    ),
  );
  await assertSucceeds(
    getDocs(
      query(
        collection(ngoDatabase, "ngo_declines"),
        where("ngoId", "==", USER_IDS.ngo),
      ),
    ),
  );

  await assertSucceeds(
    runTransaction(ngoDatabase, async (transaction) => {
      const [donationSnapshot, trackingSnapshot] = await Promise.all([
        transaction.get(donationRef),
        transaction.get(trackingRef),
      ]);
      assert.equal(donationSnapshot.data()?.status, "picked_up");
      assert.equal(trackingSnapshot.data()?.isActive, false);
      transaction.update(donationRef, {
        status: "distributed",
        distributedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }),
  );
  await assertSucceeds(getDoc(donationRef));
  await assertSucceeds(getDoc(trackingRef));
});

test("donor submission, inspector review, and NGO acceptance remain permitted", async () => {
  await seedUsersOnly();
  const donationId = "workflow-suitable";
  const donorDatabase = databaseFor("donor");
  const inspectorDatabase = databaseFor("inspector");
  const ngoDatabase = databaseFor("ngo");
  const donationRef = donationReference(donorDatabase, donationId);

  await assertSucceeds(setDoc(donationRef, donationSubmission()));

  const inspectionBatch = writeBatch(inspectorDatabase);
  inspectionBatch.update(
    donationReference(inspectorDatabase, donationId),
    {
      status: "available_for_ngo",
      recoveryPartnerId: null,
      updatedAt: serverTimestamp(),
    },
  );
  inspectionBatch.set(doc(inspectorDatabase, "inspections", donationId), {
    donationId,
    inspectorId: USER_IDS.inspector,
    decision: "suitable",
    notes: "Packaging and temperature checked.",
    inspectedAt: serverTimestamp(),
  });
  await assertSucceeds(inspectionBatch.commit());
  assert.equal(
    (await getDoc(donationRef)).data()?.recoveryPartnerId,
    null,
  );

  await assertSucceeds(
    updateDoc(donationReference(ngoDatabase, donationId), {
      status: "accepted",
      acceptedBy: USER_IDS.ngo,
      acceptedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );
});

test("unsuitable inspection and recovery-partner workflow remain permitted", async () => {
  await seedUsersOnly();
  const donationId = "workflow-recovery";
  const donorDatabase = databaseFor("donor");
  const inspectorDatabase = databaseFor("inspector");
  const recoveryDatabase = databaseFor("recovery");
  const donationRef = donationReference(donorDatabase, donationId);

  await assertSucceeds(setDoc(donationRef, donationSubmission()));

  const referralBatch = writeBatch(inspectorDatabase);
  referralBatch.update(
    donationReference(inspectorDatabase, donationId),
    {
      status: "recovery_referred",
      recoveryPartnerId: null,
      updatedAt: serverTimestamp(),
    },
  );
  referralBatch.set(doc(inspectorDatabase, "inspections", donationId), {
    donationId,
    inspectorId: USER_IDS.inspector,
    decision: "unsuitable",
    notes: "Food is not suitable for distribution.",
    inspectedAt: serverTimestamp(),
  });
  referralBatch.set(doc(inspectorDatabase, "recovery_requests", donationId), {
    donationId,
    recoveryPartnerId: null,
    recoveryMethod: "composting",
    status: "pending",
    createdAt: serverTimestamp(),
  });
  await assertSucceeds(referralBatch.commit());
  assert.equal(
    (await getDoc(donationRef)).data()?.recoveryPartnerId,
    null,
  );

  const acceptBatch = writeBatch(recoveryDatabase);
  acceptBatch.update(donationReference(recoveryDatabase, donationId), {
    recoveryPartnerId: USER_IDS.recovery,
    updatedAt: serverTimestamp(),
  });
  acceptBatch.update(
    doc(recoveryDatabase, "recovery_requests", donationId),
    {
      status: "accepted",
      recoveryPartnerId: USER_IDS.recovery,
      acceptedAt: serverTimestamp(),
    },
  );
  await assertSucceeds(acceptBatch.commit());

  const recoveredBatch = writeBatch(recoveryDatabase);
  recoveredBatch.update(donationReference(recoveryDatabase, donationId), {
    status: "recovered",
    updatedAt: serverTimestamp(),
  });
  recoveredBatch.update(
    doc(recoveryDatabase, "recovery_requests", donationId),
    {
      status: "recovered",
      recoveredAt: serverTimestamp(),
    },
  );
  await assertSucceeds(recoveredBatch.commit());
});

test("NGO can decline an available donation", async () => {
  await seed({
    status: "available_for_ngo",
    withTracking: false,
    acceptedBy: null,
  });
  const ngoDatabase = databaseFor("ngo");
  await assertSucceeds(
    addDoc(collection(ngoDatabase, "ngo_declines"), {
      donationId: DONATION_ID,
      ngoId: USER_IDS.ngo,
      createdAt: serverTimestamp(),
    }),
  );
});

test("user profiles cannot self-assign roles or be read across accounts", async () => {
  await seedUsersOnly();
  const newUserDatabase = testEnvironment
    .authenticatedContext("rules-test-new-user", {
      email: "rules-test-new-user@rules.test",
    })
    .firestore();
  const ownProfile = doc(newUserDatabase, "users", "rules-test-new-user");
  const profile = {
    name: "New donor",
    email: "rules-test-new-user@rules.test",
    role: "donor",
    phone: "",
    location: "",
    createdAt: serverTimestamp(),
  };

  await assertFails(setDoc(ownProfile, { ...profile, role: "admin" }));
  await assertSucceeds(setDoc(ownProfile, profile));
  await assertFails(updateDoc(ownProfile, { role: "admin" }));
  await assertFails(deleteDoc(ownProfile));
  await assertFails(
    setDoc(doc(newUserDatabase, "users", USER_IDS.admin), profile),
  );
  await assertSucceeds(getDoc(ownProfile));
  await assertFails(
    getDoc(doc(databaseFor("otherDonor"), "users", "rules-test-new-user")),
  );
  await assertFails(getDocs(collection(databaseFor("donor"), "users")));
  await assertSucceeds(getDocs(collection(databaseFor("admin"), "users")));
});

test("donation reads and writes stay within each role's workflow", async () => {
  await seed({ status: "accepted", withTracking: false });

  await assertSucceeds(getDoc(donationReference(databaseFor("donor"))));
  await assertFails(
    getDoc(donationReference(databaseFor("otherDonor"))),
  );
  await assertSucceeds(getDoc(donationReference(databaseFor("inspector"))));
  await assertSucceeds(getDoc(donationReference(databaseFor("ngo"))));
  await assertFails(getDoc(donationReference(databaseFor("otherNgo"))));
  await assertFails(getDoc(donationReference(databaseFor("recovery"))));
  await assertSucceeds(getDoc(donationReference(databaseFor("admin"))));

  for (const role of [
    "donor",
    "inspector",
    "otherNgo",
    "recovery",
    "admin",
  ]) {
    await assertFails(
      updateDoc(donationReference(databaseFor(role)), {
        status: "distributed",
        updatedAt: serverTimestamp(),
      }),
    );
  }
  await assertFails(deleteDoc(donationReference(databaseFor("donor"))));
  await assertFails(
    setDoc(
      donationReference(databaseFor("otherDonor"), "forged-donation"),
      donationSubmission(),
    ),
  );
});

test("inspection and NGO-decline documents enforce their role boundaries", async () => {
  await seed({
    status: "available_for_ngo",
    withTracking: false,
    acceptedBy: null,
  });
  const inspectionRef = doc(
    databaseFor("inspector"),
    "inspections",
    DONATION_ID,
  );
  const declineRef = doc(
    databaseFor("ngo"),
    "ngo_declines",
    "rules-test-decline",
  );
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const database = context.firestore();
    await setDoc(doc(database, "inspections", DONATION_ID), {
      donationId: DONATION_ID,
      inspectorId: USER_IDS.inspector,
      decision: "suitable",
      notes: "Checked.",
      inspectedAt: fixtureTimestamp,
    });
    await setDoc(doc(database, "ngo_declines", "rules-test-decline"), {
      donationId: DONATION_ID,
      ngoId: USER_IDS.ngo,
      createdAt: fixtureTimestamp,
    });
  });

  for (const role of ["inspector", "admin"]) {
    await assertSucceeds(
      getDoc(doc(databaseFor(role), "inspections", DONATION_ID)),
    );
  }
  for (const role of ["donor", "otherDonor", "ngo", "recovery"]) {
    await assertFails(
      getDoc(doc(databaseFor(role), "inspections", DONATION_ID)),
    );
  }
  await assertFails(
    updateDoc(inspectionRef, { notes: "Changed after review." }),
  );
  await assertFails(deleteDoc(inspectionRef));

  await assertSucceeds(getDoc(declineRef));
  await assertSucceeds(
    getDoc(doc(databaseFor("admin"), "ngo_declines", "rules-test-decline")),
  );
  for (const role of ["otherNgo", "donor", "inspector", "recovery"]) {
    await assertFails(
      getDoc(doc(databaseFor(role), "ngo_declines", "rules-test-decline")),
    );
  }
  await assertFails(
    addDoc(collection(databaseFor("donor"), "ngo_declines"), {
      donationId: DONATION_ID,
      ngoId: USER_IDS.donor,
      createdAt: serverTimestamp(),
    }),
  );
  await assertFails(
    updateDoc(declineRef, { ngoId: USER_IDS.otherNgo }),
  );
  await assertFails(deleteDoc(declineRef));
});

test("recovery requests are visible only to authorized workflow roles", async () => {
  await seedUsersOnly();
  const pendingRequestId = "rules-test-pending-request";
  const assignedRequestId = "rules-test-assigned-request";
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const database = context.firestore();
    await setDoc(doc(database, "recovery_requests", pendingRequestId), {
      donationId: pendingRequestId,
      recoveryPartnerId: null,
      recoveryMethod: "composting",
      status: "pending",
      createdAt: fixtureTimestamp,
    });
    await setDoc(doc(database, "recovery_requests", assignedRequestId), {
      donationId: assignedRequestId,
      recoveryPartnerId: USER_IDS.recovery,
      recoveryMethod: "composting",
      status: "accepted",
      createdAt: fixtureTimestamp,
      acceptedAt: fixtureTimestamp,
    });
  });

  for (const role of ["inspector", "admin", "recovery", "otherRecovery"]) {
    await assertSucceeds(
      getDoc(
        doc(databaseFor(role), "recovery_requests", pendingRequestId),
      ),
    );
  }
  for (const role of ["donor", "otherDonor", "ngo", "otherNgo"]) {
    await assertFails(
      getDoc(
        doc(databaseFor(role), "recovery_requests", pendingRequestId),
      ),
    );
  }
  await assertSucceeds(
    getDoc(doc(databaseFor("recovery"), "recovery_requests", assignedRequestId)),
  );
  await assertFails(
    getDoc(
      doc(databaseFor("otherRecovery"), "recovery_requests", assignedRequestId),
    ),
  );
  await assertSucceeds(
    getDocs(
      query(
        collection(databaseFor("recovery"), "recovery_requests"),
        where("status", "==", "pending"),
      ),
    ),
  );
  for (const role of ["donor", "ngo"]) {
    await assertFails(
      getDocs(
        query(
          collection(databaseFor(role), "recovery_requests"),
          where("status", "==", "pending"),
        ),
      ),
    );
  }
  for (const role of [
    "donor",
    "inspector",
    "ngo",
    "recovery",
    "admin",
  ]) {
    await assertFails(
      getDoc(doc(databaseFor(role), "unlisted_collection", "probe")),
    );
    await assertFails(
      setDoc(doc(databaseFor(role), "unlisted_collection", "probe"), {
        value: true,
      }),
    );
  }
});

test("recovery assignment and completion require matching atomic updates", async () => {
  await seedUsersOnly();
  const donationId = "rules-test-atomic-recovery";
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const database = context.firestore();
    await setDoc(
      donationReference(database, donationId),
      baseDonationData({
        status: "recovery_referred",
        acceptedBy: null,
      }),
    );
    await setDoc(doc(database, "recovery_requests", donationId), {
      donationId,
      recoveryPartnerId: null,
      recoveryMethod: "composting",
      status: "pending",
      createdAt: fixtureTimestamp,
    });
  });

  const recoveryDatabase = databaseFor("recovery");
  const donationRef = donationReference(recoveryDatabase, donationId);
  const requestRef = doc(
    recoveryDatabase,
    "recovery_requests",
    donationId,
  );
  await assertFails(
    updateDoc(donationRef, {
      recoveryPartnerId: USER_IDS.recovery,
      updatedAt: serverTimestamp(),
    }),
  );
  await assertFails(
    updateDoc(requestRef, {
      status: "accepted",
      recoveryPartnerId: USER_IDS.recovery,
      acceptedAt: serverTimestamp(),
    }),
  );

  const acceptBatch = writeBatch(recoveryDatabase);
  acceptBatch.update(donationRef, {
    recoveryPartnerId: USER_IDS.recovery,
    updatedAt: serverTimestamp(),
  });
  acceptBatch.update(requestRef, {
    status: "accepted",
    recoveryPartnerId: USER_IDS.recovery,
    acceptedAt: serverTimestamp(),
  });
  await assertSucceeds(acceptBatch.commit());

  const competingDatabase = databaseFor("otherRecovery");
  const competingBatch = writeBatch(competingDatabase);
  competingBatch.update(
    donationReference(competingDatabase, donationId),
    {
      recoveryPartnerId: USER_IDS.otherRecovery,
      updatedAt: serverTimestamp(),
    },
  );
  competingBatch.update(
    doc(competingDatabase, "recovery_requests", donationId),
    {
      status: "accepted",
      recoveryPartnerId: USER_IDS.otherRecovery,
      acceptedAt: serverTimestamp(),
    },
  );
  await assertFails(competingBatch.commit());

  await assertFails(
    updateDoc(donationRef, {
      status: "recovered",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertFails(
    updateDoc(requestRef, {
      status: "recovered",
      recoveredAt: serverTimestamp(),
    }),
  );

  const recoveredBatch = writeBatch(recoveryDatabase);
  recoveredBatch.update(donationRef, {
    status: "recovered",
    updatedAt: serverTimestamp(),
  });
  recoveredBatch.update(requestRef, {
    status: "recovered",
    recoveredAt: serverTimestamp(),
  });
  await assertSucceeds(recoveredBatch.commit());
});

test("unsuitable referral cannot be committed without its recovery request", async () => {
  await seedUsersOnly();
  const donationId = "rules-test-referral-without-request";
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await setDoc(
      donationReference(context.firestore(), donationId),
      baseDonationData({ status: "pending_inspection", acceptedBy: null }),
    );
  });

  const inspectorDatabase = databaseFor("inspector");
  const referralBatch = writeBatch(inspectorDatabase);
  referralBatch.update(
    donationReference(inspectorDatabase, donationId),
    {
      status: "recovery_referred",
      recoveryPartnerId: null,
      updatedAt: serverTimestamp(),
    },
  );
  referralBatch.set(doc(inspectorDatabase, "inspections", donationId), {
    donationId,
    inspectorId: USER_IDS.inspector,
    decision: "unsuitable",
    notes: "Not suitable for distribution.",
    inspectedAt: serverTimestamp(),
  });
  await assertFails(referralBatch.commit());
});
