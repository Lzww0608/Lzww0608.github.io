import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
function pythonCheck(code) {
  const result = spawnSync('python3', ['-c', '# -*- coding: utf-8 -*-\n' + code, root], { encoding: 'utf8', maxBuffer: 1024 * 1024 });
  assert.equal(result.status, 0, result.stderr || result.stdout);
}
const setup = `
import copy, hashlib, importlib.util, json, sys
from pathlib import Path
root=Path(sys.argv[1])
spec=importlib.util.spec_from_file_location('archive',root/'scripts/archive-sources.py')
archive=importlib.util.module_from_spec(spec);spec.loader.exec_module(archive)
source=json.loads((root/'content/five-dynasties/sources/wuguogushi-v001.json').read_text())
`;

test('fixed Five Kingdoms source retains the title, author and edition before the complete body', () => {
  pythonCheck(setup + `
blocks=archive.source_blocks(source,with_tags=True)
assert len(blocks)==40
assert blocks[:3]==[('五國故事卷上','h1'),('作者：佚名　北宋','p'),('劍光閣鈔本開雕','p')]
assert sum(len(text) for text,tag in blocks)==6352
assert blocks[3][0]=='僞吳楊氏' and blocks[-1][0]=='《五國故事》卷上'
assert [text for text,tag in blocks]==archive.source_blocks(source)
assert not any('←' in text or 'PD-icon' in text for text,tag in blocks)
`);
});

test('explicit fixed header rejects mismatched parent, rendering or selection instead of dropping it', () => {
  pythonCheck(setup + `
archive.source_blocks(source)
for kind in ['revision','pageid','title','rendering','missing-selection','missing-header','null-policy','extra-selection','edition']:
    changed=copy.deepcopy(source)
    if kind=='revision':changed['response']['parse']['revid']+=1
    elif kind=='pageid':changed['response']['parse']['pageid']+=1
    elif kind=='title':changed['response']['parse']['title']='五國故事/卷下'
    elif kind=='rendering':changed['response']['parse']['text']['*']+=' '
    elif kind=='missing-selection':del changed['selection']
    elif kind=='missing-header':changed['selection']={}
    elif kind=='null-policy':changed['selection']['sourceHeader']=None
    elif kind=='extra-selection':changed['selection']['indexPage']=False
    else:changed['selection']['sourceHeader']['headerEdition']='別本'
    try:archive.source_blocks(changed)
    except ValueError:pass
    else:raise AssertionError('Invalid fixed source accepted: '+kind)
`);
});

test('standalone source captions keep their hierarchy without styling ordinary author or edition lines', () => {
  pythonCheck(setup + `
spec=importlib.util.spec_from_file_location('headings',root/'scripts/index-reading-headings.py')
headings=importlib.util.module_from_spec(spec);spec.loader.exec_module(headings)
expected={1:(2,'五國故事卷上'),4:(3,'僞吳楊氏'),9:(3,'僞唐李氏'),12:(3,'前蜀王氏'),15:(3,'後蜀孟氏'),40:(2,'《五國故事》卷上')}
for position,(level,text) in expected.items():
    paragraph={'id':f'wuguogushi-v001-p{position}','revision':1,'original':text}
    assert headings.fixed_source_paragraph_heading('wuguogushi-v001',paragraph)==level
    assert headings.fixed_source_paragraph_heading('wuguogushi-v002',paragraph) is None
    assert headings.fixed_source_paragraph_heading('wuguogushi-v001',{**paragraph,'revision':2}) is None
    assert headings.fixed_source_paragraph_heading('wuguogushi-v001',{**paragraph,'original':text+'補'}) is None
for position,text in [(2,'作者：佚名　北宋'),(3,'劍光閣鈔本開雕'),(18,'僞吳楊氏')]:
    assert headings.fixed_source_paragraph_heading('wuguogushi-v001',{'id':f'wuguogushi-v001-p{position}','revision':1,'original':text}) is None
`);
});
