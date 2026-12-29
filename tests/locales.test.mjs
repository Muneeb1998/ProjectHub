import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { renderAccountEmail } from '../dist/auth/mail.template.js';
import { translate } from '../dist/i18n/translations.js';

const german = JSON.parse(await readFile(new URL('../lang/locales/de.json', import.meta.url)));
const english = JSON.parse(await readFile(new URL('../lang/locales/en.json', import.meta.url)));

test('German and English catalogs have the same translation keys', () => {
  assert.deepEqual(Object.keys(german).sort(), Object.keys(english).sort());
});

test('backend account emails use the shared locale catalogs', () => {
  const germanEmail = renderAccountEmail('verify', 'de', 'https://example.test/verify');
  const englishEmail = renderAccountEmail('verify', 'en', 'https://example.test/verify');

  assert.equal(germanEmail.subject, `ProjectHub — ${german['mail.verify.title']}`);
  assert.equal(englishEmail.subject, `ProjectHub — ${english['mail.verify.title']}`);
  assert.match(germanEmail.html, /<html lang="de">/);
  assert.match(englishEmail.html, /<html lang="en">/);
});

test('invitation emails use localized content and a single-use acceptance link', () => {
  const link = 'http://localhost:5173/accept-invitation/secret-token';
  const germanEmail = renderAccountEmail('invite', 'de', link);
  const englishEmail = renderAccountEmail('invite', 'en', link);

  assert.equal(germanEmail.subject, `ProjectHub — ${german['mail.invite.title']}`);
  assert.equal(englishEmail.subject, `ProjectHub — ${english['mail.invite.title']}`);
  assert.match(germanEmail.text, new RegExp(german['mail.invite.expiry']));
  assert.match(englishEmail.html, new RegExp(`<html lang="en">`));
  assert.ok(germanEmail.html.includes(link));
  assert.ok(englishEmail.html.includes(link));
});

test('unsupported backend language falls back to German', () => {
  assert.equal(translate('fr', 'mail.verify.title'), german['mail.verify.title']);
});
