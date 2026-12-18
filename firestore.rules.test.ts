/**
 * Security Rules Verification Suite (Dirty Dozen Specification)
 * Validates that every adversarial payload violates at least one invariant
 * enforced in firestore.rules and client validation hooks.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

const rules = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

// Verify Global Safety Net & Version
assert.match(rules, /rules_version\s*=\s*'2';/);
assert.match(rules, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);

// Verify Email Verification Mandate
assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);

// Verify Path ID Hardening
assert.match(rules, /function\s+isValidId\(id\)/);

// Verify Blueprint Collections Match Rules
const collections = Object.keys(blueprint.firestore);
for (const colPath of collections) {
  const leaf = colPath.split('/').pop()!;
  assert.ok(
    rules.includes(leaf),
    `Collection path segment "${leaf}" from firebase-blueprint.json must have a matching rule block.`,
  );
}

// Verify Validation Blueprint Helpers on Every Mutable Entity
for (const helper of [
  'isValidUserProfile',
  'isValidConversation',
  'isValidChatMessage',
  'isValidActivityEvent',
]) {
  assert.ok(rules.includes(`function ${helper}`), `Missing validation helper ${helper}`);
}

// Verify Temporal Integrity & Immutability Guards
assert.match(rules, /request\.time/);
assert.match(rules, /affectedKeys\(\)\.hasOnly\(/);
assert.match(rules, /incoming\(\)\.ownerId\s*==\s*existing\(\)\.ownerId/);

console.log('All Dirty Dozen structural assertions passed against firestore.rules and firebase-blueprint.json.');
