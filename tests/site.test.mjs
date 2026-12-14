import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const css = readFileSync(join(root, 'style.css'), 'utf8');
const js = readFileSync(join(root, 'script.js'), 'utf8');
const scene = readFileSync(join(root, 'src/scene.js'), 'utf8');

test('one h1', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
});

test('title and description lengths', () => {
  const title = html.match(/<title>([^<]*)<\/title>/)[1];
  assert.ok(title.length >= 30 && title.length <= 60, `title is ${title.length}`);
  const desc = html.match(/<meta name="description" content="([^"]*)"/)[1];
  assert.ok(desc.length >= 120 && desc.length <= 160, `description is ${desc.length}`);
});

test('canonical matches og:url', () => {
  const canon = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  const og = html.match(/<meta property="og:url" content="([^"]+)"/)[1];
  assert.equal(canon, og);
});

test('every image has alt, width and height', () => {
  const imgs = html.match(/<img\b[^>]*>/g) || [];
  assert.ok(imgs.length >= 15);
  for (const tag of imgs) {
    assert.match(tag, /\salt="/, tag);
    assert.match(tag, /\swidth="\d+"/, tag);
    assert.match(tag, /\sheight="\d+"/, tag);
  }
});

test('local asset paths exist', () => {
  const refs = [...html.matchAll(/(?:src|href)="([^"#:?]+)(?:\?[^"]*)?"/g), ...css.matchAll(/url\("([^"]+)"\)/g)]
    .map((m) => m[1]).filter((p) => !p.startsWith('http') && !p.startsWith('mailto') && p !== '');
  for (const p of refs) assert.ok(existsSync(join(root, p)), `missing ${p}`);
  assert.ok(existsSync(join(root, 'assets/js/lift.min.js')));
  assert.ok(existsSync(join(root, 'assets/og.jpg')));
});

test('no placeholder text or invented contacts', () => {
  const all = html + js;
  assert.doesNotMatch(all, /lorem ipsum|TODO|FIXME|example\.com\/|555-/i);
  const emails = [...all.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)].map((m) => m[0]).filter((e) => !e.startsWith('you@'));
  for (const e of emails) assert.equal(e, 'info@compassdigital.space');
  assert.match(js, /whatsapp: '94763651998'/);
});

test('says it is a concept and a request, not a booking', () => {
  assert.match(html, /fictional/i);
  assert.match(html, /request, not a booking/i);
  assert.match(js, /request, not a booking/i);
});

test('JSON-LD parses', () => {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(blocks.length > 0);
  for (const b of blocks) JSON.parse(b[1]);
});

test('3D starts after every const it uses', () => {
  const startCall = js.lastIndexOf('\nstart();');
  assert.ok(startCall > 0, 'start() call missing');
  const lastConst = [...js.matchAll(/^const /gm)].map((m) => m.index).pop();
  assert.ok(startCall > lastConst, 'start() must come after the last top-level const');
  assert.equal(js.slice(startCall).trim(), 'start();');
});

test('liftState walks the floors in order', async () => {
  const src = scene.slice(scene.indexOf('const clamp01'), scene.indexOf('function canvasTex'));
  const mod = await import('data:text/javascript,' + encodeURIComponent(src.replace('export function liftState', 'export function liftState')));
  const stops = [0, 8, 15, 18, 1, 0].map((level) => ({ level }));
  const at = (p) => mod.liftState(p, stops);
  assert.equal(at(0).level, 0);
  assert.equal(at(0).doors, 0);
  assert.equal(Math.round(at(1.6 / 6).level), 8);
  assert.ok(at(1.6 / 6).doors > 0.9);
  assert.equal(Math.round(at(3.6 / 6).level), 18);
  assert.equal(Math.round(at(4.6 / 6).level), 1);
  assert.ok(at(0.999).doors > 0.9, 'doors stay open at the last stop');
  assert.ok(at(1.05 / 6).moving);
});
