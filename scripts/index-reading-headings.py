"""Derive display-only heading metadata from the existing, verified source snapshots."""
import importlib.util
import json
import re
from urllib.parse import unquote
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('archive_sources', ROOT / 'scripts/archive-sources.py')
archive = importlib.util.module_from_spec(spec)
spec.loader.exec_module(archive)


def heading_level(tag, text, book_id):
    if tag == 'h1':
        # The reading page already has its own h1; a source-level title starts
        # the internal hierarchy below it without being dropped.
        return 2
    if tag in {'h2', 'h3', 'h4', 'h5', 'h6'}:
        return int(tag[1])
    # Some archived books also use explicit textual title markers.
    if book_id == 'nantanglu' and tag == 'p' and text == '雜藝方士節義列傳第十七':
        return 2
    # Whole source captions also appear inside paragraph-based poem blocks.
    if tag == 'p' and book_id in {'nantanglu', 'nantangma'}:
        caption = re.sub(r'\s+', '', text)
        captions = {
            'nantanglu': {'南唐書卷一宋陸游撰烈祖本紀第一',
                         '南唐書卷十六宋陸㳺撰后妃諸王列傳第十三',
                         '南唐書卷三宋陸游撰後主本紀第三', '南唐書卷三',
                         '南唐書卷十三宋陸㳺撰劉潘李嚴張龔列傳第十', '南唐書卷十三'},
            'nantangma': {'南唐書卷六', '女憲𫝊第一', '南唐書卷五', '後主書第五'},
        }
        if caption in captions[book_id]:
            return 2
    if book_id == 'quewen' and text.startswith('◇') and '\n' not in text:
        return 4
    if book_id == 'old' and re.fullmatch(r'◎[^\n。！？；]{1,30}', text):
        return 3
    if book_id == 'tongjian':
        if re.fullmatch(r'資治通鑑\s*第\d+卷', text) or re.match(r'^【後[梁唐晉漢周]紀[^】]+】', text):
            return 2
        if tag == 'pre' and re.fullmatch(r'[^\n]+年[（(][^\n]*公元[^\n]*年[）)]', text):
            return 3
    return None


def marked_titles(html, book_id):
    # These Four Treasuries pages mark titles as self-linked spans in a poem,
    # rather than HTML headings. Only the explicit source anchors count.
    if book_id not in {'beimeng', 'kaoyi'}:
        return set()
    titles = set()
    def visit(node):
        if archive.excluded(node):
            return
        anchor_id = node.attrs.get('id')
        if node.tag == 'span' and anchor_id:
            for child in node.children:
                if isinstance(child, archive.Node) and child.tag == 'a' and unquote(child.attrs.get('href', '')) == '#' + anchor_id:
                    titles.add(archive.clean_text(child).strip())
        for child in node.children:
            if isinstance(child, archive.Node):
                visit(child)
    visit(archive.Document(html).root)
    return titles


def fixed_source_paragraph_heading(chapter_id, paragraph):
    # Standalone captions in this fixed source are <p> elements. Bind them to
    # their exact original and position; similar prose must keep paragraph style.
    if chapter_id != 'wuguogushi-v001' or paragraph.get('revision') != 1:
        return None
    titles = {
        'wuguogushi-v001-p1': (2, '五國故事卷上'),
        'wuguogushi-v001-p4': (3, '僞吳楊氏'),
        'wuguogushi-v001-p9': (3, '僞唐李氏'),
        'wuguogushi-v001-p12': (3, '前蜀王氏'),
        'wuguogushi-v001-p15': (3, '後蜀孟氏'),
        'wuguogushi-v001-p40': (2, '《五國故事》卷上'),
    }
    selected = titles.get(paragraph.get('id'))
    return selected[0] if selected and paragraph.get('original') == selected[1] else None


def build_index():
    root = ROOT / 'content/five-dynasties'
    catalog = json.loads((root / 'catalog.json').read_text(encoding='utf-8'))
    headings = {}
    for summary in catalog['chapters']:
        chapter_id = summary['id']
        chapter = json.loads((root / 'chapters' / f'{chapter_id}.json').read_text(encoding='utf-8'))
        source = json.loads((root / 'sources' / f'{chapter_id}.json').read_text(encoding='utf-8'))
        html = source['response']['parse']['text']['*']
        blocks = archive.source_blocks(source, with_tags=True)
        titles = marked_titles(html, summary['bookId'])
        if [text for text, _ in blocks] != [p['original'] for p in chapter['paragraphs']]:
            raise ValueError(f'Source blocks no longer match archived originals: {chapter_id}')
        for paragraph, (text, tag) in zip(chapter['paragraphs'], blocks):
            level = heading_level(tag, text, summary['bookId'])
            fixed_level = fixed_source_paragraph_heading(chapter_id, paragraph)
            if fixed_level is not None:
                level = fixed_level
            if text in titles:
                level = 2 if re.fullmatch(r'(?:北夢瑣言|資治通鑑考異)卷[一二三四五六七八九十]+', text) else 3
            # Fixed new volume: complete standalone source titles, including attached captions.
            # Exact paragraph text prevents applying this layout to a changed original.
            if summary['id'] == 'beimeng-v012' and text == {"beimeng-v012-p6":"楊𭣣不學仙","beimeng-v012-p10":"栁大夫不受潤筆〈李徳陽附〉","beimeng-v012-p12":"楊寅疑相術〈李暠附〉","beimeng-v012-p14":"楊鑣偶大姑神〈史光澤附〉","beimeng-v012-p16":"栁氏子幞頭腳〈許承傑李思益附〉","beimeng-v012-p18":"鐵𥙷闕貞澹","beimeng-v012-p22":"沈尚書非命〈劉建封附〉","beimeng-v012-p24":"王潛司徒燒紙錢〈秦威儀附〉","beimeng-v012-p26":"崔從事為廟神賜藥〈李氏土地神附〉","beimeng-v012-p32":"塹杜氏山岡事〈鮮于仲通唐氏嚴氏附〉"}.get(paragraph['id']):
                level = 3
            if summary['id'] == 'beimeng-v000' and (text == '北夢瑣言序' or text.startswith('北夢瑣言') and text.endswith('提要')):
                level = 2
            if level:
                headings[paragraph['id']] = dict(level=level, revision=paragraph['revision'], original=text)
    return headings


if __name__ == '__main__':
    index = build_index()
    output = ROOT / 'frontend/src/reading-headings.json'
    contents = json.dumps(index, ensure_ascii=False, indent=2) + '\n'
    if not output.exists() or output.read_text(encoding='utf-8') != contents:
        output.write_text(contents, encoding='utf-8')
    print(f'Prepared {len(index)} source-backed reading headings.')
