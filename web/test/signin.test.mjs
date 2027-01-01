// What the sign-in screen says is missing when Sign in or Create account is tapped. SignInTest.kt has the same cases.
import test from 'node:test';
import assert from 'node:assert/strict';
import { signInProblems } from '../js/ui.js';

test('create account asks for a password when only the email is filled in', () => {
  assert.deepEqual(signInProblems('me@example.com', '', true), { password: 'Choose a password with at least 6 characters.' });
});
test('sign in asks for the password when only the email is filled in', () => {
  assert.deepEqual(signInProblems('me@example.com', '', false), { password: 'Enter your password.' });
});
test('a short password is named as too short', () => {
  assert.deepEqual(signInProblems('me@example.com', '12345', true), { password: 'The password needs at least 6 characters.' });
});
test('an empty form names both boxes', () => {
  assert.deepEqual(Object.keys(signInProblems('  ', '', true)), ['email', 'password']);
});
test('an email without a full address is caught', () => {
  for (const e of ['me', 'me@', '@example.com', 'me you@example.com'])
    assert.deepEqual(signInProblems(e, '123456', true), { email: 'Check the email address. It should look like name@example.com.' }, e);
});
test('a filled-in form has no problems, even with spaces around the email', () => {
  assert.equal(signInProblems(' me@example.com ', '123456', true), null);
});
