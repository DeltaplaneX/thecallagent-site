/* Contract test for the voice assistant language (js/main.js).
 *
 * FR, EN and ZH pages each use their own Dograh workflow (speech recognition
 * set to the page language). The page language is read on <html lang> and its
 * name is sent to the agent as {{initial_context.site_language}}.
 *
 * Run: node --test tests/
 */
const { test } = require('node:test');
const assert = require('node:assert');

const { voiceLanguage } = require('../js/main.js');

test('French pages -> fr / French', () => {
  assert.deepStrictEqual(voiceLanguage('fr'), { code: 'fr', name: 'French' });
});

test('English pages -> en / English', () => {
  assert.deepStrictEqual(voiceLanguage('en'), { code: 'en', name: 'English' });
});

test('Chinese pages use lang="zh-CN" -> zh / Simplified Chinese', () => {
  assert.deepStrictEqual(voiceLanguage('zh-CN'), { code: 'zh', name: 'Simplified Chinese' });
});

test('region subtags and case are ignored', () => {
  assert.deepStrictEqual(voiceLanguage('EN-gb'), { code: 'en', name: 'English' });
});

test('missing or unknown lang -> French (main site)', () => {
  assert.deepStrictEqual(voiceLanguage(''), { code: 'fr', name: 'French' });
  assert.deepStrictEqual(voiceLanguage(undefined), { code: 'fr', name: 'French' });
  assert.deepStrictEqual(voiceLanguage('de'), { code: 'fr', name: 'French' });
});
