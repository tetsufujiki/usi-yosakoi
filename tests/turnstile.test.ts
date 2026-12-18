import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verifyTurnstile } from '../lib/turnstile.ts';

const host = 'yosakoi.united-studio.com';
const reply = (value: unknown): typeof fetch => async (_url, options) => {
  assert.equal(String(_url), 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.equal(options?.redirect, 'manual');
  assert.equal(options?.method, 'POST');
  assert.equal(options?.cache, 'no-store');
  assert.deepEqual(JSON.parse(String(options?.body)), { secret: 'test-secret', response: 'token' });
  return Response.json(value);
};
test('accepts only successful challenges for this host and contact action', async () => {
  assert.equal(await verifyTurnstile('token', 'test-secret', [host], reply({success:true,hostname:host,action:'contact'})), 'valid');
  for (const result of [
    {success:false,'error-codes':['timeout-or-duplicate']},
    {success:true,hostname:'other.example',action:'contact'},
    {success:true,hostname:host,action:'other'},
    {success:'true',hostname:host,action:'contact'},
    null,
  ]) assert.equal(await verifyTurnstile('token', 'test-secret', [host], reply(result)), 'invalid');
});
test('rejects missing and oversized tokens without contacting provider', async () => {
  const noRequest: typeof fetch = async () => { throw new Error('must not call'); };
  for (const token of ['', 'a'.repeat(2049)]) assert.equal(await verifyTurnstile(token,'test-secret',[host],noRequest),'invalid');
});
test('fails closed on provider outages and malformed responses', async () => {
  for (const request of [
    async () => new Response('', {status:503}),
    async () => new Response('not json'),
    async () => { throw new Error('network timeout'); },
  ]) assert.equal(await verifyTurnstile('token','test-secret',[host],request),'unavailable');
});
