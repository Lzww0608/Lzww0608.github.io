import type { TextRange, SearchField, ParagraphSearchMatch } from '../../content/passage-search.mts';
export type { TextRange, SearchField, ParagraphSearchMatch };
export type Era = '先秦' | '秦汉' | '魏晋南北朝' | '隋唐' | '五代' | '宋元' | '明清';
export type EraId = 'five-dynasties' | 'southern-northern';
export type FiveDynasty = '后梁' | '后唐' | '后晋' | '后汉' | '后周';
export type TenKingdomDynasty = '吴' | '南唐' | '吴越' | '前蜀' | '后蜀' | '南汉' | '楚' | '闽' | '南平' | '北汉';
export type SouthernDynasty = '刘宋' | '南齐' | '南梁' | '南陈';
export type Dynasty = FiveDynasty | TenKingdomDynasty | SouthernDynasty | '宋';
export type EventId = 'liang' | 'tang' | 'jin' | 'han' | 'zhou' | 'song';
export type BookId = 'old' | 'new' | 'tongjian' | 'quewen' | 'shibu' | 'chunqiu' | 'huiyao' | 'beimeng' | 'kaoyi' | 'shiguochunqiu' | 'nantanglu' | 'nantangma' | 'nantangjinshi' | 'quantangwen' | 'jiuguozhi' | 'shutaowu' | 'wuguogushi' | 'songshu' | 'nanshi';
export type OriginalScript = 'traditional' | 'simplified';
export type PageTheme = 'paper' | 'jade' | 'night';
export type SidebarId = 'home-sources' | 'reader-directory' | 'map-places' | 'timeline-years' | 'comparison-stages';
export type PersonTopicId = 'thirteen-taibao' | 'zhu-wen-generals' | 'li-keyong-generals' | 'southern-tang-officials' | 'civil-officials' | 'palace-people' | 'military-people' | 'southern-emperors';
export type PersonGroupId = 'all' | 'emperors' | 'ten-kingdoms-rulers' | PersonTopicId;
export type Route = 'eras' | 'people' | 'people/southern-northern' | 'owner-review' | `owner-review?${string}` | `read-${BookId}` | `read-${BookId}/${string}` | `person-sources/${string}` | `person-timeline/${string}` | `event-comparison/${string}`;

export type ReviewStatus = 'open' | 'resolved' | 'retained' | 'checked';
export type ReviewCategory = 'translation' | 'association' | 'relationship' | 'source-note';
export interface OwnerReviewItem {
  id: string;
  personId: string;
  personName: string;
  bookId: BookId;
  chapterId: string;
  paragraphId: string;
  category: ReviewCategory;
  status: ReviewStatus;
  severity: 'info' | 'warning' | 'error';
  title: string;
  detail: string;
  evidence: { chapterId: string; paragraphId: string; excerpt: string }[];
  originalRevision: number;
  originalSha256: string;
  translationId: string | null;
  translationVersion: number | null;
  translationSha256: string | null;
  checkedAt: string | null;
  resolution: string;
  batchId: string;
  version: number;
  currentBinding: boolean;
}
export interface OwnerReviewResponse {
  schemaVersion: 1;
  subjects: { id: string; name: string }[];
  total: number;
  summary: Record<ReviewStatus | 'stale', number>;
  items: OwnerReviewItem[];
  nextOffset: number | null;
  resultSetRevision: string;
}
export interface OwnerReviewDetail { item: OwnerReviewItem; paragraph: ChapterParagraph | null }

export interface HistoryEvent {
  id: EventId;
  year: number;
  end: number;
  dynasty: Dynasty;
  title: string;
  person: string;
  description: string;
  context: string;
  color: string;
}

export interface HistoryPerson {
  id: string;
  name: string;
  dynasty: Dynasty;
  role: string;
  sovereignTitle?: string;
  rulerCategory?: 'contested';
  statusNote?: string;
  sourceNotes?: string[];
  lifespan?: string;
  birthYear?: number;
  deathYear?: number;
  event?: EventId;
  aliases: string;
  intro: string;
  periodLabel?: string;
  relation?: string;
  reign?: string;
  reignStart?: number;
  reignEnd?: number;
  sources?: HistoricalSourceReference[];
  readingStarts?: Partial<Record<BookId, string>>;
  serviceEvidence?: { chapterId: string; paragraphId: string; title: string; excerpt: string }[];
}

export interface HistoricalSourceReference {
  title: string;
  url: string;
}

export interface ReigningEmperor extends HistoryPerson {
  dynasty: FiveDynasty;
  event: Exclude<EventId, 'song'>;
  reign: string;
  reignStart: number;
  reignEnd: number;
  sources: HistoricalSourceReference[];
  readingStarts: Partial<Record<BookId, string>>;
}

export interface EmperorCatalog {
  schemaVersion: 1;
  scope: 'five-dynasties-reigning-emperors';
  people: ReigningEmperor[];
}

export interface TenKingdomRuler extends HistoryPerson {
  dynasty: TenKingdomDynasty;
  reign: string;
  reignStart: number;
  reignEnd: number;
  sources: HistoricalSourceReference[];
  readingStarts: Partial<Record<BookId, string>>;
}

export interface TenKingdomRulerCatalog {
  schemaVersion: 1;
  scope: 'ten-kingdoms-rulers';
  people: TenKingdomRuler[];
}

export interface HistoricalLeaderCatalog {
  schemaVersion: 1;
  scope: 'historical-leaders';
  people: HistoryPerson[];
}

export interface HistoricalPersonGroup {
  schemaVersion: 1;
  id: PersonTopicId;
  title: string;
  filterLabel?: string;
  relationshipSubject?: string;
  memberRelationshipSubjects?: Record<string, string>;
  description: string;
  sourceNote: string;
  sources: HistoricalSourceReference[];
  memberIds: string[];
  memberRelations?: Record<string, string>;
  memberServiceEvidence?: Record<string, { chapterId: string; paragraphId: string; originalRevision: number; originalSha256: string; title: string; excerpt: string }[]>;
  people: HistoryPerson[];
}

export interface Book {
  id: BookId;
  title: string;
  author: string;
  image: string;
  kind: string;
  description: string;
  url: string;
  defaultChapter: string;
}

export interface ChapterSummary {
  id: string;
  bookId: BookId;
  title: string;
  volume: number;
  position: number;
  years?: string;
  subjects: string[];
  scope: 'full';
  paragraphCount: number;
  characterCount: number;
  provenance: {
    pageTitle: string;
    sourceUrl: string;
    revisionId: number;
    fetchedAt: string;
    license: string;
    licenseUrl: string;
    contributorsUrl: string;
    sourceSha256: string;
    chapterSha256: string;
  };
}

export interface LibraryCatalog {
  schemaVersion: number;
  title: string;
  license: string;
  licenseUrl: string;
  books: Book[];
  chapters: ChapterSummary[];
}

export interface HistoricalPlace {
  name: string;
  coords: [latitude: number, longitude: number];
  detail: string;
}

interface SearchDetails {
  name: string;
  summary: string;
  keywords: string;
}

export type SearchItem = HistoryPerson & SearchDetails & { type: 'person'; category: '人物' };

export type SearchFilter = 'all' | SearchItem['type'];

export interface PublishedTranslation {
  id: string;
  text: string;
  language: string;
  version: number;
  translator: string;
  origin?: 'ai' | 'human';
  reviewStatus?: 'pending' | 'owner-edited' | 'reviewed';
  reviewNotes?: string[];
}

export interface ChapterParagraph {
  id: string;
  position: number;
  revision: number;
  original: string;
  translation: PublishedTranslation | null;
}

export interface ChapterResponse {
  id: string;
  title: string;
  position: number;
  scope: string;
  sourceUrl: string;
  notes: string[];
  bookId: BookId;
  bookTitle: string;
  author: string;
  editionId: string;
  edition: string;
  paragraphs: ChapterParagraph[];
}

export type PersonPassageKind = 'biography' | 'record' | 'mention';

export interface PassageSpan {
  paragraphId: string;
  originalRevision: number;
  originalSha256: string;
  start: number;
  end: number;
}

export interface PersonPassage {
  id: string;
  title: string;
  kind: PersonPassageKind;
  bookId: BookId;
  bookTitle: string;
  chapterId: string;
  chapterTitle: string;
  chapterPosition: number;
  edition: string;
  sourceUrl: string;
  spans: PassageSpan[];
  paragraphs: ChapterParagraph[];
  searchMatches?: ParagraphSearchMatch[];
}

export interface PersonPassagesResponse {
  schemaVersion: 1;
  scope: 'current-archive';
  personId: string;
  bookId: BookId | null;
  coverage: { bookCount: number; chapterCount: number; paragraphCount: number };
  total: number;
  unavailableCount: number;
  resultSetRevision: string;
  nextCursor: string | null;
  items: PersonPassage[];
  search?: { query: string; field: SearchField; normalizedQuery: string };
}

export interface PersonPassageIndex {
  schemaVersion: 1;
  scope: 'current-archive';
  coverage: PersonPassagesResponse['coverage'];
  people: { id: string; name: string }[];
  passages: { id: string; chapterId: string; title: string; spans: PassageSpan[]; people: { personId: string; kind: PersonPassageKind }[] }[];
}

export interface PersonPassageSummary {
  schemaVersion: 1;
  people: { id: string; books: { bookId: BookId; passageCount: number; chapterCount: number }[] }[];
}
