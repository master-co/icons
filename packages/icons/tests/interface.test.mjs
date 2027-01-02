import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {renderMasterSvg,renderSvg,resolveIcon} from '@master/icons/runtime';
import {ArrowLeft,SearchX} from '@master/icons';
import {master as left} from '@master/icons/data/native/20/sharp/arrow-left';
import {master as noResults} from '@master/icons/data/native/16/soft/search-x';
import {catalog} from '../src/catalog.mjs';
import scope from '../src/interface-scope.json' with {type:'json'};

test('native SVG strings retain display defaults, XML escaping and directional policy',()=>{
  assert.equal(renderMasterSvg(noResults),renderSvg(SearchX,{size:16}));
  const options={size:18,label:'A" < B',color:'var(--ink, "red")',direction:'rtl'};
  const dynamic={...options,opticalSize:20,corner:'sharp'};
  assert.equal(renderMasterSvg(left,options),renderSvg(ArrowLeft,dynamic));
  assert.equal(renderMasterSvg(resolveIcon(ArrowLeft,dynamic),options),renderSvg(ArrowLeft,dynamic));
  assert.match(renderMasterSvg(left,options),/translate\(20 0\) scale\(-1 1\)/);
  assert.match(renderMasterSvg(left,options),/aria-label="A&quot; &lt; B"/);
  assert.doesNotMatch(renderMasterSvg(noResults,options),/scale\(-1/);
  assert.throws(()=>renderMasterSvg(left,{size:0}),RangeError);
  assert.throws(()=>renderMasterSvg(left,{direction:'auto'}),RangeError);
});

test('rendering one native leaf bundles no other drawings or selectors',async()=>{
  const {metafile,outputFiles}=await build({stdin:{contents:`
    import {master} from '@master/icons/data/native/16/soft/search-x';
    import {renderMasterSvg} from '@master/icons/runtime';
    export const svg=renderMasterSvg(master);
  `,resolveDir:process.cwd()},bundle:true,write:false,metafile:true,format:'esm'});
  const inputs=Object.keys(Object.values(metafile.outputs)[0].inputs);
  assert.deepEqual(inputs.filter(p=>p.includes('/data/')).map(p=>p.split('/data/')[1]),['native/16/soft/search-x.js']);
  assert.doesNotMatch(outputFiles[0].text,/getOpticalSize|Unavailable strokeWidth|variants/);
});

test('each new native drawing matches its public definition across sizes and corners',async()=>{
  for(const {name} of scope){
    const {component}=catalog.find(e=>e.name===name);
    const definition=(await import('@master/icons/data/'+name))[component.slice(0,-4)];
    for(const size of [16,20,24])for(const corner of ['sharp','soft','rounded']){
      const {master}=await import(`@master/icons/data/native/${size}/${corner}/${name}`);
      assert.equal(renderMasterSvg(master),renderSvg(definition,{size,corner}),name);
    }
  }
});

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
