import { test, expect } from '@playwright/test';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { unzipSync, strFromU8 } from 'fflate';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { catalog as sourceCatalog } from '../../packages/icons/src/catalog.mjs';
const exportCount=sourceCatalog.length;
const cardCount=sourceCatalog.filter(entry=>!entry.aliasOf).length;

test('search, presets, accessible detail, downloads, keyboard and responsive layouts',async({page},info)=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');await expect(page.locator('.icon-card')).toHaveCount(Math.min(96,cardCount));
  await expect(page.locator('#pagination')).toBeVisible();
  await expect(page.locator('#concept-count')).toHaveText(await page.evaluate(count=>count.toLocaleString(),cardCount));
  await page.getByRole('searchbox').fill('通知');await expect(page.locator('.icon-card')).toHaveCount(4);
  expect(await page.locator('.icon-card').evaluateAll(cards=>cards.map(c=>c.dataset.icon).sort())).toEqual(['bell','bell-off','bell-ring','bell-snooze']);
  await page.getByRole('searchbox').fill('搜尋');await expect(page.locator('.icon-card')).toHaveCount(12);
  expect(await page.locator('.icon-card').evaluateAll(cards=>cards.map(c=>c.dataset.icon).sort())).toEqual(['brand-google','brand-perplexity','calendar-search','database-search','file-search','folder-search','list-search','mail-search','message-search','search','search-x','selection']);
  await page.locator('input[name="size"][value="16"]').check();
  await page.locator('input[name="corner"][value="rounded"]').check();
  await page.locator('.icon-card[data-icon="search"]').click();await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#detail-large svg')).toHaveAttribute('viewBox','0 0 16 16');
  const downloaded=page.waitForEvent('download');await page.locator('#download-icon').click();
  const file=await downloaded;expect(file.suggestedFilename()).toBe('search-16-rounded.svg');
  const svg=await readFile(await file.path(),'utf8');expect(svg).toContain('Copyright (c) 2025 Hugeicons');expect(svg).toContain('viewBox="0 0 16 16"');
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('searchbox').fill('');
  await page.locator('#tab-library').focus();await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tab-optical')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('.optical-card svg')).toHaveCount(216);
  await page.locator('#page-next').click();await expect(page.locator('#page-info')).toContainText('第 2');
  await expect(page.locator('.optical-card')).toHaveCount(24);
  await page.locator('#page-previous').click();await expect(page.locator('#page-info')).toContainText('第 1');
  await page.locator('#tab-reference').click();await expect(page.locator('.reference-table tbody tr')).toHaveCount(12);
  await expect(page.locator('.reference-table tbody svg')).toHaveCount(48);
  await page.locator('#tab-context').click();await page.locator('.scenario-picker [data-scenario=files]').click();await page.getByRole('button',{name:'新增草稿'}).click();
  await expect(page.locator('#demo-files tr')).toHaveCount(4);
  await page.locator('#tab-library').click();
  const zipDownload=page.waitForEvent('download');await page.locator('#download-set').click();
  const zip=unzipSync(await readFile(await (await zipDownload).path()));
  expect(Object.keys(zip).filter(x=>x.endsWith('.svg'))).toHaveLength(exportCount);
  expect(strFromU8(zip.LICENSE)).toContain('MIT License');
  for(const width of [390,768,1440]){
    await page.setViewportSize({width,height:1000});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.locator('#theme-toggle').click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.screenshot({path:info.outputPath('gallery-dark.png'),fullPage:true});
  expect(errors).toEqual([]);
});

test('review presets share a row and the stroke readout stays aligned on phones',async({page})=>{
  await page.setViewportSize({width:320,height:844});
  await page.goto('/');
  await expect(page.locator('.icon-card').first()).toBeVisible();
  await page.locator('#theme-toggle').click();
  const corner=(await page.locator('fieldset:has(input[name="corner"])').boundingBox());
  const size=(await page.locator('fieldset:has(input[name="size"])').boundingBox());
  expect(corner.y).toBeCloseTo(size.y,0);
  expect(size.x).toBeGreaterThan(corner.x+corner.width);
  const slider=page.getByRole('slider',{name:'線寬',exact:true});
  const readout=page.locator('#stroke-output');
  await slider.press('End');
  await expect(readout).toHaveText('2.50 px');
  const width=(await readout.boundingBox()).width;
  await slider.press('ArrowLeft');
  await expect(readout).toHaveText('2.25 px');
  expect((await readout.boundingBox()).width).toBeCloseTo(width,0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});

test('all SVG presets parse and rasterize without clipping at this DPR',async({page},info)=>{
  test.setTimeout(300000);
  await page.goto('/');
  const result=await page.evaluate(async()=>{
    const {definitions,catalog}=await fetch('/dist/preview/data.json').then(r=>r.json());
    const {renderSvg,renderMasterSvg,strokeRanges}=await import('/dist/runtime.js');
    const failures=[],metrics=[];const ratio=devicePixelRatio,pad=4;
    async function raster(svg,size,path){
      const doc=new DOMParser().parseFromString(svg,'image/svg+xml');
      if(doc.querySelector('parsererror')){failures.push(path+': parse');return;}
      // Extend the viewBox to reveal strokes that a normal SVG viewport clips.
      const outer=doc.documentElement;outer.setAttribute('viewBox',`-${pad} -${pad} ${size+pad*2} ${size+pad*2}`);
      outer.setAttribute('width',String((size+pad*2)*ratio));outer.setAttribute('height',String((size+pad*2)*ratio));outer.setAttribute('color','#000');
      const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(doc));await img.decode();
      const canvas=document.createElement('canvas');canvas.width=canvas.height=(size+pad*2)*ratio;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;let count=0,minX=Infinity,minY=Infinity,maxX=-1,maxY=-1;
      for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(pixels[(y*canvas.width+x)*4+3]>8){count++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
      if(!count||minX<pad*ratio||minY<pad*ratio||maxX>=(size+pad)*ratio||maxY>=(size+pad)*ratio)failures.push({path,bounds:[minX,minY,maxX,maxY],count});
      return {bounds:[minX/ratio-pad,minY/ratio-pad,(maxX+1)/ratio-pad,(maxY+1)/ratio-pad],inkPixels:count};
    }
    for(const {name,opticalSize:size,corner,path} of catalog.inventory){
      const definition=definitions[name];
      metrics.push({name,size,corner,...await raster(renderSvg(definition,{size,corner}),size,path)});
      // At the heaviest weight the square arrow cap and the fingertip can
      // extend beyond the right edge even when the default drawing fits.
      if(name==='banknote-out'||name==='hand-coins'){
        const width=strokeRanges[size][1];
        const master=definition.strokes[width][size][corner];
        await raster(renderMasterSvg({...master,size,opticalSize:size,corner}),size,path+' @ '+width);
      }
    }
    return {dpr:ratio,count:catalog.inventory.length,failures,metrics};
  });
  await mkdir('work/quality',{recursive:true});
  await writeFile(`work/quality/${info.project.name}-raster.json`,JSON.stringify(result));
  await info.attach('raster-metrics',{body:JSON.stringify(result,null,2),contentType:'application/json'});
  expect(result.count).toBe(exportCount*9);expect(result.failures).toEqual([]);
});

test('standalone review works without a server and retains comparison / ZIP export',async({page})=>{
  await page.goto(pathToFileURL(resolve('dist/preview.html')).href);
  await expect(page.locator('.icon-card')).toHaveCount(Math.min(96,cardCount));
  await page.locator('#tab-reference').click();await expect(page.locator('.reference-table tbody svg')).toHaveCount(48);
  const downloaded=page.waitForEvent('download');await page.locator('#download-set').click();
  const zip=unzipSync(await readFile(await (await downloaded).path()));
  expect(Object.keys(zip).filter(x=>x.endsWith('.svg'))).toHaveLength(exportCount);
});

test('adapted redraw downloads preserve upstream notices in valid SVG and ZIP files',async({page})=>{
 for(const url of ['/',pathToFileURL(resolve('dist/preview.html')).href]){
  await page.goto(url);
  // Wait for initialization before typing: the static HTML search field exists
  // before the module loads its catalog and attaches the input listener.
  await expect(page.locator('.icon-card')).toHaveCount(Math.min(96,cardCount));
  for(const name of['megaphone','handshake']){
   await page.getByRole('searchbox').fill(name);await page.locator(`.icon-card[data-icon="${name}"]`).click();
   const pending=page.waitForEvent('download');await page.locator('#download-icon').click();
   const source=await readFile(await(await pending).path(),'utf8');
   expect(source).toContain('ISC License');expect(source).toContain('Copyright (c) 2026 Lucide Icons and Contributors');
   expect(await page.evaluate(svg=>new DOMParser().parseFromString(svg,'image/svg+xml').querySelector('parsererror')?.textContent||'',source)).toBe('');
   await page.keyboard.press('Escape');
  }
  const pending=page.waitForEvent('download');await page.locator('#download-set').click();
  const zip=unzipSync(await readFile(await(await pending).path()));
  expect(strFromU8(zip['README.md'])).toContain('OpenAI Blossom');
  expect(strFromU8(zip['brand-openai.svg'])).toMatch(/^<svg/);
  expect(strFromU8(zip['licenses/lucide.txt'])).toContain('ISC License');
  for(const name of['megaphone','handshake'])expect(strFromU8(zip[name+'.svg'])).toMatch(/^<svg/);
  expect(strFromU8(zip['README.md'])).toContain('Copyright (c) 2026 Lucide Icons and Contributors');
  expect(strFromU8(zip['saw.svg'])).toContain('Modified by Master Icons.');
 }
});

test('brand aliases are deduplicated and outlines are listed directly in the offline gallery',async({page})=>{
 await page.goto(pathToFileURL(resolve('dist/preview.html')).href+'?category=brands&q=chatgpt');
 await expect(page.locator('.icon-card')).toHaveCount(1);
 await expect(page.locator('.icon-card')).toHaveAttribute('data-icon','brand-openai');
 for(const name of ['github','telegram','discord','line']){
  await page.getByRole('searchbox').fill(`brand-${name}-outline`);
  await expect(page.locator('.icon-card')).toHaveCount(1);
  await expect(page.locator('.icon-card')).toHaveAttribute('data-icon',`brand-${name}-outline`);
  await page.locator('.icon-card').click();
  await page.locator('#brand-artwork').selectOption('outline');
  await expect(page.locator('#detail-code')).toContainText('fill-rule="evenodd"');
  const pending=page.waitForEvent('download');await page.locator('#download-icon').click();
  const file=await pending;
  expect(file.suggestedFilename()).toBe(`brand-${name}-outline-24-soft.svg`);
  const svg=await readFile(await file.path(),'utf8');
  expect(svg).toContain((await page.locator('#detail-code').textContent()).replaceAll('>\n<','><'));
  if(name==='github')expect(svg).toContain('Paweł Kuna');
  await page.locator('#brand-artwork').selectOption('mark');
  await expect(page.locator('#download-icon')).toHaveAttribute('download',`brand-${name}-24-soft.svg`);
  await page.keyboard.press('Escape');
 }
});
