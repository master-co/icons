import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

test('catalog search resolves real commands and table directions to their public names',()=>{
  const terms={
    'drag':'grip-vertical','discount':'percent','separator':'minus','regenerate':'refresh',
    'toggle list':'list-collapse','fullscreen exit':'minimize','merge records':'workflow-join',
    'table-row-insert-below':'table-row-add','table-column-insert-right':'table-column-add',
    '勞務報酬':'hand-coins','報價單':'file-dollar','ios share':'square-arrow-up',
    '支出':'banknote-out','新增請款單':'receipt-plus','no results':'search-x',
    'alert octagon':'octagon-alert','圖片載入失敗':'image-off','Google 試算表':'brand-google-sheets',
  };
  for(const [query,name] of Object.entries(terms)){
    const matches=JSON.parse(execFileSync(process.execPath,[
      'skills/master-icons/scripts/search.mjs',query,'--catalog','packages/icons/dist/catalog.json','--limit','1','--json',
    ]));
    assert.equal(matches[0]?.name,name,query);
  }
});
