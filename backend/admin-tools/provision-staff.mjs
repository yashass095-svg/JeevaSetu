import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { stdin as input, stdout as output } from "node:process";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { Timestamp, getFirestore } from "firebase-admin/firestore";

const PROJECT_ID = "jeevasetu-54edd";
const directory = dirname(fileURLToPath(import.meta.url));
const registryDirectory = join(directory, "..", ".staff-provisioning");
const validRoles = new Set(["inspector", "ngo", "recovery", "admin"]);
const staffPlan = [
  { label: "Inspector", name: "JeevaSetu Inspector", role: "inspector" },
  { label: "NGO Partner", name: "JeevaSetu NGO Partner", role: "ngo" },
  { label: "Recovery Partner", name: "JeevaSetu Recovery Partner", role: "recovery" },
  { label: "Administrator", name: "JeevaSetu Administrator", role: "admin" },
];

function usage() {
  console.log("Usage:");
  console.log("  node provision-staff.mjs provision");
  console.log("  node provision-staff.mjs preflight <inspector-email> <ngo-email> <recovery-email> <admin-email>");
  console.log("  node provision-staff.mjs verify <inspector-email> <ngo-email> <recovery-email> <admin-email>");
  console.log("  node provision-staff.mjs verify-donor <email>");
  console.log("  node provision-staff.mjs <audit-unprofiled|test-input>");
  console.log("  node provision-staff.mjs cleanup <operation-id>");
}

function normalizeEmail(value) {
  const email = value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid email address.");
  }
  return email;
}

function temporaryPassword() {
  // 36 characters of cryptographically secure randomness plus all common
  // character classes. It is printed once and is never written to disk.
  return `${randomBytes(27).toString("base64url")}Aa1!`;
}

function getAdminClients() {
  if (!getApps().length) {
    const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    const credential = credentialPath
      ? cert(credentialPath)
      : applicationDefault();
    initializeApp({ credential, projectId: PROJECT_ID });
  }
  return { auth: getAuth(), db: getFirestore() };
}

async function verifyAdminAccess(auth, db) {
  // These reads verify that credentials target a usable Admin SDK context
  // before any account/profile mutation is attempted.
  await auth.listUsers(1);
  await db.doc("users/staff-provisioning-preflight").get();
}

function profileIsValid(profile, account) {
  if (!profile.exists) return false;
  const data = profile.data();
  return (
    typeof data.name === "string" &&
    data.email === account.email &&
    validRoles.has(data.role) &&
    typeof data.phone === "string" &&
    typeof data.location === "string" &&
    data.createdAt instanceof Timestamp
  );
}

function writeRegistry(operation) {
  mkdirSync(registryDirectory, { recursive: true, mode: 0o700 });
  const path = join(registryDirectory, `${operation.id}.json`);
  writeFileSync(path, `${JSON.stringify(operation, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
  return path;
}

function readRegistry(operationId) {
  if (!/^[A-Za-z0-9_-]+$/.test(operationId)) {
    throw new Error("Invalid operation ID.");
  }
  const path = join(registryDirectory, `${operationId}.json`);
  if (!existsSync(path)) {
    throw new Error("No matching local provisioning registry was found.");
  }
  return { path, operation: JSON.parse(readFileSync(path, "utf8")) };
}

function createPrompt() {
  if (!input.isTTY || !output.isTTY) {
    throw new Error(
      `An interactive terminal is required (stdin TTY: ${Boolean(input.isTTY)}, stdout TTY: ${Boolean(output.isTTY)}). Run this command directly in a terminal without piping or redirecting input.`,
    );
  }
  const readline = createInterface({ input, output, terminal: true });
  const lines = readline[Symbol.asyncIterator]();
  return {
    async ask(message) {
      output.write(message);
      const { value, done } = await lines.next();
      if (done) throw new Error("Terminal input ended before the prompt was answered.");
      return value;
    },
    close() {
      readline.close();
    },
  };
}

async function testInput() {
  const prompt = createPrompt();
  try {
    await prompt.ask("Interactive input check — press Enter to continue: ");
    console.log("Interactive terminal input verified; no Firebase changes were made.");
  } finally {
    prompt.close();
  }
}

async function promptForPlan(ask) {
  const accounts = [];
  for (const staff of staffPlan) {
    const email = normalizeEmail(await ask(`${staff.label} email address: `));
    accounts.push({ ...staff, email });
  }
  if (new Set(accounts.map((account) => account.email)).size !== accounts.length) {
    throw new Error("All four staff email addresses must be unique.");
  }
  return accounts;
}

async function preflight(emails) {
  if (emails.length !== staffPlan.length) {
    throw new Error("Preflight requires exactly four staff email addresses.");
  }
  const accounts = staffPlan.map((staff, index) => ({
    ...staff,
    email: normalizeEmail(emails[index]),
  }));
  if (new Set(accounts.map((account) => account.email)).size !== accounts.length) {
    throw new Error("All four staff email addresses must be unique.");
  }

  const { auth, db } = getAdminClients();
  await verifyAdminAccess(auth, db);
  await ensureAccountsEligible(auth, db, accounts);

  console.log("\nRead-only preflight succeeded; no matching Auth accounts or Firestore profiles exist.");
  for (const account of accounts) console.log(`- ${account.role}: ${account.email}`);
  console.log("No accounts or profiles were created.");
}

function profileFieldStatus(data, field, isValid) {
  if (!Object.prototype.hasOwnProperty.call(data, field)) return "missing";
  return isValid(data[field]) ? "present" : "invalid";
}

async function verifyStaffAccounts(emails) {
  if (emails.length !== staffPlan.length) {
    throw new Error("Verification requires exactly four staff email addresses.");
  }
  const accounts = staffPlan.map((staff, index) => ({
    ...staff,
    email: normalizeEmail(emails[index]),
  }));
  if (new Set(accounts.map((account) => account.email)).size !== accounts.length) {
    throw new Error("All four staff email addresses must be unique.");
  }

  const { auth, db } = getAdminClients();
  await verifyAdminAccess(auth, db);
  let allVerified = true;

  console.log("Read-only staff account verification:");
  for (const account of accounts) {
    console.log(`\n- Expected role: ${account.role} | ${account.email}`);
    let user;
    try {
      user = await auth.getUserByEmail(account.email);
    } catch (error) {
      if (error?.code !== "auth/user-not-found") throw error;
      console.log("  Firebase Authentication: MISSING");
      console.log("  Firestore users/{uid}: not checked (Auth UID unavailable)");
      allVerified = false;
      continue;
    }

    const authEmailStatus = user.email === account.email ? "match" : "MISMATCH";
    console.log(`  Firebase Authentication: exists; UID ${user.uid}; email ${authEmailStatus}`);
    if (authEmailStatus !== "match") allVerified = false;

    const profile = await db.doc(`users/${user.uid}`).get();
    if (!profile.exists) {
      console.log(`  Firestore users/${user.uid}: MISSING`);
      allVerified = false;
      continue;
    }

    const data = profile.data();
    const emailStatus = data.email === account.email ? "match" : "MISMATCH";
    const roleStatus = data.role === account.role ? "match" : "MISMATCH";
    const fields = {
      name: profileFieldStatus(
        data,
        "name",
        (value) => typeof value === "string" && value.trim().length > 0,
      ),
      phone: profileFieldStatus(data, "phone", (value) => typeof value === "string"),
      location: profileFieldStatus(data, "location", (value) => typeof value === "string"),
      createdAt: profileFieldStatus(data, "createdAt", (value) => value instanceof Timestamp),
    };

    console.log(`  Firestore users/${user.uid}: exists`);
    console.log(`    email: ${emailStatus}; role: ${roleStatus}`);
    console.log(
      `    fields: name=${fields.name}, phone=${fields.phone}, location=${fields.location}, createdAt=${fields.createdAt}`,
    );
    if (
      emailStatus !== "match" ||
      roleStatus !== "match" ||
      Object.values(fields).some((status) => status !== "present")
    ) {
      allVerified = false;
    }
  }

  console.log(
    `\nRead-only verification ${allVerified ? "passed" : "found issues"}; no Firebase data was modified.`,
  );
  if (!allVerified) process.exitCode = 1;
}

async function verifyDonor(emailArgument) {
  if (!emailArgument) {
    throw new Error("Donor verification requires exactly one email address.");
  }
  const email = normalizeEmail(emailArgument);
  const { auth, db } = getAdminClients();
  await verifyAdminAccess(auth, db);

  console.log(`Read-only current-state donor check: ${email}`);
  let user;
  try {
    user = await auth.getUserByEmail(email);
  } catch (error) {
    if (error?.code !== "auth/user-not-found") throw error;
    console.log("Firebase Authentication: MISSING");
    const profiles = await db
      .collection("users")
      .where("email", "==", email)
      .limit(2)
      .get();
    if (profiles.empty) {
      console.log("Firestore profiles matching email: MISSING");
    } else {
      console.log(`Firestore profiles matching email: ${profiles.size}`);
      for (const profile of profiles.docs) {
        const roleStatus =
          profile.data().role === "donor" ? "donor" : "MISMATCH (expected donor)";
        console.log(`  users/${profile.id}: role ${roleStatus}`);
      }
    }
    console.log("No Firebase data was modified.");
    process.exitCode = 1;
    return;
  }

  const authEmailStatus = user.email === email ? "match" : "MISMATCH";
  console.log(`Firebase Authentication: exists; UID ${user.uid}; email ${authEmailStatus}`);
  const profile = await db.doc(`users/${user.uid}`).get();
  if (!profile.exists) {
    console.log(`Firestore users/${user.uid}: MISSING`);
    console.log("No Firebase data was modified.");
    process.exitCode = 1;
    return;
  }

  const data = profile.data();
  const profileEmailStatus = data.email === email ? "match" : "MISMATCH";
  const roleStatus = data.role === "donor" ? "donor" : "MISMATCH (expected donor)";
  console.log(`Firestore users/${user.uid}: exists; email ${profileEmailStatus}; role ${roleStatus}`);
  console.log(
    "No Firebase data was modified. No pre-provision baseline was supplied; this confirms current state only.",
  );
  if (
    authEmailStatus !== "match" ||
    profileEmailStatus !== "match" ||
    roleStatus !== "donor"
  ) {
    process.exitCode = 1;
  }
}

async function ensureAccountsEligible(auth, db, accounts) {
  const conflicts = [];
  for (const account of accounts) {
    try {
      const user = await auth.getUserByEmail(account.email);
      conflicts.push(`${account.email} (Auth UID ${user.uid})`);
    } catch (error) {
      if (error?.code !== "auth/user-not-found") throw error;
    }

    const profiles = await db
      .collection("users")
      .where("email", "==", account.email)
      .limit(1)
      .get();
    if (!profiles.empty) {
      conflicts.push(`${account.email} (Firestore profile ${profiles.docs[0].id})`);
    }
  }
  if (conflicts.length) {
    throw new Error(
      `No accounts were created. These emails already have an Auth account or Firestore profile: ${conflicts.join(", ")}. Existing accounts, profiles, and roles are never modified by this utility.`,
    );
  }
}

async function provision() {
  const { auth, db } = getAdminClients();
  await verifyAdminAccess(auth, db);
  const prompt = createPrompt();
  let accounts;
  try {
    accounts = await promptForPlan(prompt.ask);
    await ensureAccountsEligible(auth, db, accounts);

    console.log("\nCreation plan (no accounts exist yet):");
    for (const account of accounts) console.log(`- ${account.role}: ${account.email}`);

    const confirmation = await prompt.ask(
      "Type CREATE FOUR STAFF ACCOUNTS to continue: ",
    );
    if (confirmation !== "CREATE FOUR STAFF ACCOUNTS") {
      console.log("Cancelled. No accounts or profiles were created.");
      return;
    }
  } finally {
    prompt.close();
  }

  const operation = {
    id: `staff-${Date.now()}`,
    projectId: PROJECT_ID,
    createdAt: new Date().toISOString(),
    accounts: [],
  };
  const summaries = [];

  for (const planned of accounts) {
    const password = temporaryPassword();
    let user;
    try {
      user = await auth.createUser({
        email: planned.email,
        password,
        displayName: planned.name,
        emailVerified: false,
      });
      // Record the Auth account before the Firestore write. If a later step
      // fails, cleanup can still identify this exact account without ever
      // touching pre-existing users.
      operation.accounts.push({
        email: planned.email,
        uid: user.uid,
        role: planned.role,
      });
      writeRegistry(operation);
      await db.doc(`users/${user.uid}`).create({
        name: planned.name,
        email: planned.email,
        role: planned.role,
        phone: "",
        location: "",
        createdAt: Timestamp.now(),
      });

      const [verifiedUser, verifiedProfile] = await Promise.all([
        auth.getUser(user.uid),
        db.doc(`users/${user.uid}`).get(),
      ]);
      if (
        verifiedUser.email !== planned.email ||
        !profileIsValid(verifiedProfile, planned) ||
        verifiedProfile.data().role !== planned.role
      ) {
        throw new Error("Post-create verification failed.");
      }

      // Persist after each verified account so the cleanup command can safely
      // handle a partial operation if a later API call fails.
      writeRegistry(operation);
      summaries.push({ ...planned, uid: user.uid, password, result: "created" });
    } catch (error) {
      summaries.push({ ...planned, uid: user?.uid ?? "not-created", result: error.message });
      break;
    }
  }

  if (operation.accounts.length) {
    const registryPath = writeRegistry(operation);
    console.log(`\nLocal cleanup registry: ${registryPath}`);
    console.log(`Cleanup command: npm run cleanup:staff -- ${operation.id}`);
  }

  console.log("\nAccount summary — save these temporary passwords now; they are not stored locally:");
  for (const summary of summaries) {
    console.log(`- ${summary.role} | ${summary.email} | ${summary.uid} | ${summary.password ?? "no password created"} | ${summary.result}`);
  }

  if (operation.accounts.length !== accounts.length) {
    process.exitCode = 1;
    console.error("Provisioning stopped before all accounts were created. Use the recorded cleanup command only after reviewing the summary.");
  }
}

async function auditUnprofiled() {
  const { auth, db } = getAdminClients();
  await verifyAdminAccess(auth, db);
  let pageToken;
  const missing = [];
  do {
    const page = await auth.listUsers(1000, pageToken);
    const profiles = await db.getAll(...page.users.map((user) => db.doc(`users/${user.uid}`)));
    page.users.forEach((user, index) => {
      if (!profiles[index].exists) {
        missing.push({ uid: user.uid, email: user.email ?? "(no email)" });
      }
    });
    pageToken = page.pageToken;
  } while (pageToken);

  if (!missing.length) {
    console.log("Every Firebase Auth account has a Firestore profile.");
    return;
  }
  console.log("Auth accounts with no users/{uid} profile — review manually; no role was assigned:");
  for (const account of missing) console.log(`- ${account.email} | ${account.uid}`);
}

async function cleanup(operationId) {
  const { path, operation } = readRegistry(operationId);
  if (operation.projectId !== PROJECT_ID || !Array.isArray(operation.accounts)) {
    throw new Error("Registry does not describe a JeevaSetu staff provisioning operation.");
  }
  const { auth, db } = getAdminClients();
  await verifyAdminAccess(auth, db);

  console.log("The following accounts were created by this local operation:");
  for (const account of operation.accounts) {
    console.log(`- ${account.role} | ${account.email} | ${account.uid}`);
  }
  const prompt = createPrompt();
  try {
    const confirmation = await prompt.ask(
      `Type DELETE ${operation.id} to permanently remove only these accounts: `,
    );
    if (confirmation !== `DELETE ${operation.id}`) {
      console.log("Cancelled. No accounts or profiles were removed.");
      return;
    }
  } finally {
    prompt.close();
  }

  for (const account of operation.accounts) {
    const [user, profile] = await Promise.all([
      auth.getUser(account.uid).catch(() => null),
      db.doc(`users/${account.uid}`).get(),
    ]);
    if (
      !user ||
      user.email !== account.email ||
      (profile.exists &&
        (profile.data().email !== account.email ||
          profile.data().role !== account.role))
    ) {
      throw new Error(
        `Refusing to delete ${account.uid}: its current Auth/profile identity no longer matches this local operation.`,
      );
    }
    if (profile.exists) await db.doc(`users/${account.uid}`).delete();
    await auth.deleteUser(account.uid);
    console.log(`Removed ${account.role} account ${account.uid}.`);
  }
  console.log(`Cleanup completed for ${path}. Keep or remove the local registry manually after review.`);
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === "provision") await provision();
  else if (command === "preflight") await preflight(args);
  else if (command === "verify") await verifyStaffAccounts(args);
  else if (command === "verify-donor" && args.length === 1) await verifyDonor(args[0]);
  else if (command === "audit-unprofiled") await auditUnprofiled();
  else if (command === "cleanup" && args.length === 1) await cleanup(args[0]);
  else if (command === "test-input") await testInput();
  else {
    usage();
    process.exitCode = 1;
  }
} catch (error) {
  console.error(`Provisioning utility failed: ${error.message}`);
  process.exitCode = 1;
}
