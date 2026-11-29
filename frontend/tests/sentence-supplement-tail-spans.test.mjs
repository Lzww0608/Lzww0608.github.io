import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { validatePublishedSentenceTranslations } from '../../content/sentence-translations.mjs';
import { currentPublishedSentenceTranslations } from '../src/published-sentence-translations.ts';
import { readSentenceTranslationParts } from '../src/sentence-translations-loader.ts';
import { splitReadingSpans, splitPeriodSpans } from '../src/sentence-alignment.ts';
const hash = text => createHash('sha256').update(text).digest('hex');
// Local test identities only; these fixtures assign no formal translation IDs.
const paragraph = { id: 'new-v999-p1', revision: 1, original: '𠀀來。嗚呼！廢立之際，顧不重與？',
  translation: { id: '9001', version: 1, text: '某人来了。唉！废立之间难道不应慎重吗？' } };
const parts = splitReadingSpans(paragraph.original), texts = ['某人来了。', '唉！', '废立之间难道不应慎重吗？'];
const entry = (span, text, id) => ({ id, paragraphId: paragraph.id, originalRevision: 1,
  originalSha256: hash(paragraph.original), originalStart: span.start, originalEnd: span.end,
  parentTranslationId: '9001', parentTranslationVersion: 1, parentTranslationSha256: hash(paragraph.translation.text),
  version: 1, text, textSha256: hash(text), origin: 'ai', humanReviewed: false,
  reviewNotes: ['本句保留史家的疑问语气。'] });
const document = { schemaVersion: 1, status: 'published', chapterId: 'new-v999',
  entries: parts.map((span, i) => entry(span, texts[i], `sentence-tail-fixture-${i}`)) };
const chapters = [{ id: 'new-v999', paragraphs: [paragraph] }];
const refs = doc => doc.entries.map(({ id, version, textSha256 }) => ({ id, version, textSha256 }));
const makeFetcher = doc => {
  const index = { schemaVersion: 1, chapterId: 'new-v999', paragraphs: [{ paragraphId: paragraph.id,
    originalRevision: 1, originalSha256: hash(paragraph.original), translationId: '9001', translationVersion: 1,
    translationSha256: hash(paragraph.translation.text), groups: [{ originalStart: 0, originalEnd: [...paragraph.original].length,
      translationStart: 0, translationEnd: [...paragraph.translation.text].length, kind: 'paragraph' }],
    supplementalTranslations: refs(doc) }] };
  return async url => new Response(JSON.stringify(String(url).includes('/sentence-alignments/') ? index : doc),
    { status: 200, headers: { 'content-type': 'application/json' } });
};
test('tail supplements validate and reach each actual click with their own notes', async () => {
  assert.equal(parts.length, 3);
  assert.doesNotThrow(() => validatePublishedSentenceTranslations(document, chapters));
  assert.equal((await currentPublishedSentenceTranslations(document, paragraph, refs(document))).length, 3);
  const loaded = await readSentenceTranslationParts({ paragraph, displayedOriginal: paragraph.original, fetcher: makeFetcher(document) });
  assert.deepEqual(loaded.map(part => part.translation), texts);
  assert.ok(loaded.every(part => part.kind === 'sentence' && part.reviewNotes.length === 1));
});
test('partial, cross-unit, UTF-16 and fractional spans remain rejected', async () => {
  for (const [start, end] of [[parts[2].start + 1, parts[2].end], [parts[2].start, parts[2].end - 1],
    [parts[0].start, parts[1].end], [1, parts[0].end], [parts[1].start + 1, parts[1].end + 1], [0.5, 3]]) {
    const changed = structuredClone(document);
    changed.entries = [{ ...document.entries[2], originalStart: start, originalEnd: end }];
    assert.throws(() => validatePublishedSentenceTranslations(changed, chapters));
    assert.deepEqual(await currentPublishedSentenceTranslations(changed, paragraph, refs(changed)), []);
  }
  const stale = structuredClone(document); stale.entries[2].parentTranslationVersion++;
  assert.equal((await currentPublishedSentenceTranslations(stale, paragraph, refs(stale))).length, 2);
});
test('legacy whole-period tails stay valid without replacing smaller clicks', async () => {
  const span = splitPeriodSpans(paragraph.original).at(-1);
  const legacy = { ...document, entries: [entry(span, '旧有整尾段记录。', 'sentence-legacy-tail-fixture')] };
  assert.doesNotThrow(() => validatePublishedSentenceTranslations(legacy, chapters));
  assert.equal((await currentPublishedSentenceTranslations(legacy, paragraph, refs(legacy))).length, 1);
  const loaded = await readSentenceTranslationParts({ paragraph, displayedOriginal: paragraph.original, fetcher: makeFetcher(legacy) });
  assert.ok(loaded.slice(1).every(part => part.translation === null));
});
