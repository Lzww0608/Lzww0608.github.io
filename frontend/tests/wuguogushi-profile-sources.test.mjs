import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogPeople } from '../src/person-catalog.ts';
import { libraryChapters, preferredChapterForPerson, resolveReadingRoute, personSourcesRoute, resolvePersonSourcesRoute, personPassageBooks } from '../src/library.ts';

test('all people actually attributed to the new book have a reachable profile source entry', () => {
  const chapter = libraryChapters.find(c => c.id === 'wuguogushi-v001');
  assert(chapter);
  assert.equal(chapter.subjects.length, 22);
  assert.equal(catalogPeople.length, 506, 'source roles must not increase canonical people');
  for (const id of chapter.subjects) {
    const person = catalogPeople.find(p => p.id === id);
    assert(person, id);
    assert.equal(person.readingStarts?.wuguogushi, chapter.id, id);
    const source = person.sources.find(s => {
      const url = new URL(s.url);
      return url.hostname === 'zh.wikisource.org' && url.searchParams.get('title') === '五國故事/卷上' && url.searchParams.get('oldid') === '2516086';
    });
    assert(source, `fixed source entry for ${id}`);
    assert(personPassageBooks(id).some(b => b.bookId === 'wuguogushi' && b.chapterCount === 1 && b.passageCount > 0), `visible person source selector for ${id}`);
    assert.equal(preferredChapterForPerson('wuguogushi', id)?.id, chapter.id);
    const from = personSourcesRoute(id, 'wuguogushi');
    assert.equal(resolvePersonSourcesRoute(from)?.person.id, id);
    const target = resolveReadingRoute(`read-wuguogushi/${chapter.id}?return=${encodeURIComponent(from)}`);
    assert.equal(target?.book.id, 'wuguogushi');
    assert.equal(target?.returnTo, from);
  }
});
