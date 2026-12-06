import test from 'node:test';
import assert from 'node:assert/strict';
import { eraForChapter } from '../src/eras.ts';
import { ownerReviewRoute, resolveOwnerReviewRoute } from '../src/owner-review-route.ts';
import { parseOwnerReviewItem } from '../src/owner-review-api.ts';

test('Five Kingdoms Story belongs to the Five Dynasties era and keeps exact private book filters', () => {
  assert.equal(eraForChapter({ id: 'wuguogushi-v001', bookId: 'wuguogushi' }), 'five-dynasties');
  const filters = { personId: '', bookId: 'wuguogushi', status: 'retained', category: 'translation', offset: 0 };
  assert.deepEqual(resolveOwnerReviewRoute(ownerReviewRoute(filters)), filters);
  for (const route of ['owner-review?bookId=Wuguogushi', 'owner-review?bookId=wuguogushi&bookId=old', 'owner-review?bookId=wuguogushilower']) {
    assert.equal(resolveOwnerReviewRoute(route), null);
  }
});

test('private response schema accepts the new book and rejects an unregistered spelling', () => {
  // Schema-only fixture: not a finding, historical attribution or database row.
  const item = { id: 'schema-only', personId: 'li-bian', personName: '结构测试', bookId: 'wuguogushi',
    chapterId: 'wuguogushi-v001', paragraphId: 'wuguogushi-v001-p1', category: 'source-note', status: 'retained',
    severity: 'info', title: '结构测试', detail: '', evidence: [], originalRevision: 1, originalSha256: 'a'.repeat(64),
    translationId: null, translationVersion: null, translationSha256: null, checkedAt: null,
    resolution: '', batchId: 'schema-only', version: 1, currentBinding: false };
  assert.equal(parseOwnerReviewItem(item).bookId, 'wuguogushi');
  assert.throws(() => parseOwnerReviewItem({ ...item, bookId: 'wuguogushilower' }));
});
