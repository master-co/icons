import assert from 'node:assert/strict'
import {test,expect} from '@playwright/test'
import {readFile,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {locales,languageOf} from '@master/internal-site/common/locales.js'
import type {CatalogIcon} from '../components/catalog'

const out=fileURLToPath(new URL('../out/',import.meta.url))
const published=(name:string,size=24,corner='soft')=>readFile(new URL(`../../packages/icons/icons/${size}/${corner}/${name}.svg`,import.meta.url),'utf8')

test('built sitemap, canonical URLs, language pairs, sharing images and name indexes agree',async({request,browserName})=>{
 test.skip(browserName!=='chromium','One audit covers the shared static output')
 test.setTimeout(120000)
 const {icons,categories}:{icons:CatalogIcon[];categories:{id:string}[]}=JSON.parse(await readFile(join(out,'catalog.json'),'utf8'))
 const canonicalIcons=icons.filter(icon=>!icon.aliasOf)
 const guideSlugs=(await readdir(join(out,'guide'))).filter(file=>file.endsWith('.html')).map(file=>file.slice(0,-5))
 const robots=await request.get('/robots.txt')
 expect(robots.headers()['content-type']).toContain('text/plain')
 const sitemapAddress=(await robots.text()).match(/^Sitemap: (.+)$/m)?.[1]
 const origin=new URL(sitemapAddress!).origin
 const locations=(xml:string)=>[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1])
 const categoryPaths=categories.map(({id})=>'/icons/category/'+id)
 const index=await request.get('/sitemap.xml')
 expect(index.headers()['content-type']).toContain('xml')
 const indexXml=await index.text()
 expect(indexXml).toContain('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
 expect(locations(indexXml)).toEqual(locales.map(locale=>`${origin}/sitemap-${locale}.xml`))
 const routes=['','/icons',...categoryPaths,...guideSlugs.map(slug=>'/guide/'+slug),...canonicalIcons.map(icon=>'/icons/'+icon.name)]
 const editions=locales.map(locale=>({locale,lang:languageOf(locale),prefix:locale==='en'?'':'/'+locale}))
 for(const {locale,prefix} of editions){
  const sitemap=await request.get(`/sitemap-${locale}.xml`)
  expect(sitemap.headers()['content-type']).toContain('xml')
  const xml=await sitemap.text()
  expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">')
  // A date is a day that has passed; a checkout without its history has none.
  for(const [,date] of xml.matchAll(/<lastmod>([^<]*)<\/lastmod>/g))assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(date)&&Date.parse(date)<=Date.now(),date)
  expect([...xml.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(match=>match[1]).sort()).toEqual(canonicalIcons.map(icon=>`${origin}/svg/${icon.name}.svg`).sort())
  // Each edition's sitemap lists exactly that edition's canonical pages.
  expect(locations(xml).sort()).toEqual(routes.map(route=>origin+((prefix+route)||'/')).sort())
 }

 const redirects=(await readFile(join(out,'_redirects'),'utf8')).split(/\r?\n/)
 const pngs=new Set<string>()
 for(const {prefix} of editions){
  const explorer=await readFile(join(out,prefix,'icons.html'),'utf8')
  const directory=explorer.match(/<details\b[^>]*class="[^"]*\bspecimen-directory\b[^"]*"[^>]*>[\s\S]*?<\/details>/)?.[0]??''
  const links=[...directory.matchAll(/<a [^>]*href="([^"]+)"/g)].map(match=>match[1]).sort()
  expect(links).toEqual([...canonicalIcons.map(icon=>'/icons/'+icon.name),...categoryPaths].map(path=>prefix+path).sort())
  const llms=await readFile(join(out,prefix,'llms.txt'),'utf8')
  assert.ok(llms.startsWith('# '),'A byte order mark would hide the title from a Markdown parser')
  expect(llms).toContain('https://icons.master.co'+prefix+'/icons.md')
  expect(llms).toContain('https://icons.master.co/catalog.json')
  const names=await readFile(join(out,prefix,'icons.md'),'utf8')
  for(const icon of icons){
   const destination=prefix+'/icons/'+(icon.aliasOf??icon.name)
   assert.ok(names.includes(`[${icon.name}](https://icons.master.co${destination}) · \`${icon.component}\``),icon.name)
   if(icon.aliasOf){
    expect(redirects).toContain(`${prefix}/icons/${icon.name} ${destination} 301`)
   }
  }
  const listings=new Set<string>()
  for(const route of routes){
   const path=prefix+route
   const html=await readFile(join(out,(path||'/index')+'.html'),'utf8')
   const head=html.slice(0,html.indexOf('</head>'))
   assert.ok(head.includes(`rel="canonical" href="${origin}${path||'/'}"`),path)
   for(const {lang,prefix:other} of [...editions,{lang:'x-default',prefix:''}]){
    const target=(other+route)||'/'
    assert.ok(head.includes(`hreflang="${lang}" href="${origin}${target}"`),path)
   }
   const image=head.match(/property="og:image" content="([^"]+)"/)?.[1]
   assert.ok(image?.startsWith(origin+'/social/'),path)
   assert.ok(head.includes(`name="twitter:image" content="${image}"`),path)
   pngs.add(new URL(image!).pathname)
   // Two results of one edition never look the same in a search.
   for(const [text] of [head.match(/<title>(?:[^<]+ - Master Icons|Master Icons [^<]+)<\/title>/),head.match(/<meta name="description" content="[^"]+"/)].map(match=>match??[''])){
    assert.ok(text&&!listings.has(text),`${path}: ${text}`)
    listings.add(text)
   }
   for(const field of ['property="og:image:width" content="1200"','property="og:image:height" content="630"','property="og:image:alt"','name="description"'])assert.ok(head.includes(field),path+' '+field)
   if(route.startsWith('/guide/')){
    assert.ok(head.includes(`<link rel="alternate" type="text/markdown" href="${origin}${path}.md">`),path)
    assert.ok(head.includes('property="og:type" content="article"'),path)
   }
   if(route.startsWith('/icons/category/'))assert.ok(html.includes('"@type":"CollectionPage"'),path)
   else if(route.startsWith('/icons/')){
    assert.ok(html.includes('data-icon-preview'),path)
    assert.ok(!(html.includes('class="specimen-license"')),path)
    assert.ok(!html.includes('/catalog.json'),path)
    assert.ok(html.includes(`<img src="/svg/${route.slice('/icons/'.length)}.svg"`),path)
   }
  }
 }
 for(const path of pngs){
  const png=await readFile(join(out,path))
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a',path)
 }
 expect(pngs.size).toBe(canonicalIcons.length+categories.length+guideSlugs.length+1)
 const missing=await request.get('/icons/unknown-icon-for-seo-test')
 expect(missing.status()).toBe(404)
 expect(await missing.text()).toContain('noindex')
})

test('structured data describes the page it is on, in valid JSON',async({page,browserName})=>{
 test.skip(browserName!=='chromium','The structured data is static HTML')
 type Node={'@type':string;[key:string]:unknown}
 const data=async(path:string)=>{
  await page.goto(path)
  const [text]=await page.locator('script[type="application/ld+json"]').allTextContents()
  const parsed:{'@context':string;'@graph':Node[]}=JSON.parse(text)
  expect(parsed['@context']).toBe('https://schema.org')
  return Object.fromEntries(parsed['@graph'].map(node=>[node['@type'],node]))
 }
 const canonical=()=>page.locator('link[rel="canonical"]').getAttribute('href')
 for(const locale of ['en','tw']){
  const prefix=locale==='en'?'':'/'+locale,inLanguage=languageOf(locale)
  const home=await data(prefix||'/')
  expect(home.SoftwareSourceCode).toMatchObject({name:'Master Icons',codeRepository:'https://github.com/master-co/icons'})
  expect(home.WebSite).toMatchObject({name:'Master Icons',inLanguage})

  const {ImageObject:icon}=await data(prefix+'/icons/calendar')
  expect(icon).toMatchObject({url:await canonical(),encodingFormat:'image/svg+xml',inLanguage})
  const file=await page.request.get(new URL(icon.contentUrl as string).pathname)
  expect(file.headers()['content-type']).toContain('image/svg+xml')
  expect(await file.text()).toBe(await published('calendar'))

  // A mark belongs to its owner: no creator and no copyright of ours.
  const {ImageObject:brand}=await data(prefix+'/icons/brand-github')
  expect(brand).not.toHaveProperty('creator')
  expect(brand).not.toHaveProperty('copyrightNotice')

  const {CollectionPage:category}=await data(prefix+'/icons/category/weather')
  const {itemListElement:items,numberOfItems}=category.mainEntity as {numberOfItems:number;itemListElement:{url:string}[]}
  const tiles=page.locator('.specimen-tiles a')
  await expect(tiles).toHaveCount(numberOfItems)
  expect(items.map(item=>new URL(item.url).pathname)).toEqual(await tiles.evaluateAll(links=>links.map(link=>link.getAttribute('href'))))

  const {TechArticle:article,BreadcrumbList:trail}=await data(prefix+'/guide/react')
  expect(article).toMatchObject({url:await canonical(),inLanguage,description:await page.locator('meta[name="description"]').getAttribute('content')})
  expect(await page.title()).toBe(article.headline+' - Master Icons')
  expect((trail.itemListElement as unknown[]).length).toBe(2)
 }
})

test('the guides state counts and filled states the catalog still has',async({browserName})=>{
 test.skip(browserName!=='chromium','One audit covers the sources')
 const {icons}:{icons:CatalogIcon[]}=JSON.parse(await readFile(join(out,'catalog.json'),'utf8'))
 const drawn=icons.filter(icon=>!icon.aliasOf)
 for(const locale of locales)for(const guide of ['faq','comparison']){
  const text=await readFile(join(out,locale==='en'?'':locale,`guide/${guide}.md`),'utf8')
  // The guides give round figures, so a new icon does not make them wrong; past the next round figure they need an edit.
  expect(text,`${locale} ${guide}`).toMatch(/\b960\b/)
  expect(text,`${locale} ${guide}`).toMatch(/\b100\b/)
 }
 expect(drawn.length).toBeGreaterThan(960)
 expect(drawn.length).toBeLessThan(1000)
 expect(drawn.filter(icon=>icon.category==='brands').length).toBeGreaterThan(100)
 for(const name of ['play','pause','heart','star','bookmark'])expect(drawn.some(icon=>icon.name===name+'-filled'),name).toBe(true)
})

test('hashed assets are cached for good and a guide\'s Markdown names its page as canonical',async({browserName})=>{
 test.skip(browserName!=='chromium','Pages reads one headers file')
 const headers=await readFile(join(out,'_headers'),'utf8')
 expect(headers).toMatch(/^\/_astro\/\*\n\s+(?:! Cache-Control\n\s+)?Cache-Control: public, max-age=31536000, immutable$/m)
 expect(headers).toMatch(/^\/guide\/:slug\.md\n\s+Link: <https:\/\/icons\.master\.co\/guide\/:slug>; rel="canonical"$/m)
})

test('localized icon and brand breadcrumbs describe the visible navigation',async({page,browserName})=>{
 test.skip(browserName!=='chromium','The breadcrumb is static HTML')
 for(const locale of locales){
  const prefix=locale==='en'?'':'/'+locale
  for(const [name,category] of [['search','actions'],['brand-github-outline','brands']]){
   const path=prefix+'/icons/'+name
   await page.goto(path)
   const trail=page.locator('nav ol[itemtype="https://schema.org/BreadcrumbList"][itemscope]')
   const items=trail.locator('li[itemprop="itemListElement"][itemtype="https://schema.org/ListItem"][itemscope]')
   await expect(items).toHaveCount(3)
   const destinations=[prefix+'/icons',prefix+'/icons/category/'+category,path]
   for(const [index,target] of destinations.entries()){
    const item=items.nth(index)
    await expect(item.locator('meta[itemprop="position"]')).toHaveAttribute('content',String(index+1))
    const link=item.locator('a[itemprop="item"]')
    await expect(link).toHaveAttribute('href',target)
    await expect(link.locator('[itemprop="name"]')).toHaveText(/\S/)
   }
   await expect(items.last().getByRole('link')).toHaveAttribute('aria-current','page')
  }
 }
})

test('native links and icon details work without JavaScript',async({browser,baseURL})=>{
 const context=await browser.newContext({baseURL,javaScriptEnabled:false})
 try {
  const page=await context.newPage()
  await page.goto('/tw/icons')
  const heading=page.getByRole('heading',{level:1,name:'瀏覽 Master Icons'})
  expect((await heading.boundingBox())?.width).toBeLessThanOrEqual(1)
  const toggle=page.locator('.specimen-directory summary')
  await expect(toggle).toHaveText(/^[\d,]+ 個圖示$/)
  await toggle.focus()
  await page.keyboard.press('Enter')
  await page.locator('.specimen-directory a[href="/tw/icons/search"]').click()
  await expect(page.getByRole('heading',{level:1})).toHaveText('搜尋圖示')
  const trail=page.getByRole('navigation',{name:'麵包屑導覽'}).getByRole('list')
  await expect(trail.getByRole('link')).toHaveCount(3)
  const current=trail.getByRole('link',{name:'搜尋',exact:true})
  await expect(current).toHaveAttribute('aria-current','page')
  await expect(current).toHaveAttribute('href','/tw/icons/search')
  await expect(page.locator('[data-icon-preview] svg')).toHaveAttribute('viewBox','0 0 24 24')
  await expect(page.locator('[data-code]')).toHaveText(/SearchIcon.*@master\/icons-react\/24\/soft/)
  const action=page.waitForEvent('download')
  await page.getByRole('link',{name:'下載 SVG'}).click()
  expect(await readFile((await (await action).path())!,'utf8')).toBe(await published('search'))
 }finally{await context.close()}
})

test('regular click previews, modified click opens a new tab, detail controls copy and download',async({page,context})=>{
 await page.goto('/icons?q=arrow-left')
 const tile=page.locator('.explorer-tile[href="/icons/arrow-left"]')
 await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
 const newPage=context.waitForEvent('page')
 await tile.click({modifiers:[process.platform==='darwin'?'Meta':'Control']})
 const tab=await newPage
 await expect(tab).toHaveURL(/\/icons\/arrow-left$/)
 await tab.close()
 await tile.focus()
 await page.keyboard.press('Enter')
 const dialog=page.getByRole('dialog',{name:'arrow-left'})
 const title=dialog.getByRole('heading',{name:'arrow-left'}).getByRole('link')
 await expect(title).toHaveAttribute('href','/icons/arrow-left')
 await expect(dialog.getByText('Icon details',{exact:true})).toHaveCount(0)
 await title.focus()
 await page.keyboard.press('Enter')
 await expect(page).toHaveURL(/\/icons\/arrow-left$/)
 await page.getByRole('radiogroup',{name:'Display size'}).getByRole('radio',{name:/^16/}).check()
 await page.getByRole('radiogroup',{name:'Corners'}).getByRole('radio',{name:'Rounded'}).check()
 const stroke=page.getByRole('slider',{name:/Stroke width/})
 // The slider waits for the icon's data, and a key pressed before that goes nowhere.
 await expect(stroke).toBeEnabled()
 await stroke.press('End')
 await page.getByRole('tab',{name:'Vue'}).click()
 const text=page.getByRole('tabpanel',{name:'Vue'}).locator('[data-code]')
 await expect(text).toContainText('@master/icons-vue/16/rounded')
 await expect(text).toContainText(':stroke-width="1.5"')
 // Stub the OS clipboard so headless browsers exercise the same copy action.
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:(value:string)=>{document.documentElement.dataset.copied=value;return Promise.resolve()}}}))
 await page.getByRole('button',{name:'Copy Vue'}).click()
 await expect(page.locator('html')).toHaveAttribute('data-copied',(await text.textContent())!)
 const selected=page.waitForEvent('download')
 await page.getByRole('link',{name:'Download SVG'}).click()
 expect(await readFile((await (await selected).path())!,'utf8')).toContain('stroke-width="1.5"')
 await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
 await page.getByRole('combobox',{name:'Language',exact:true}).selectOption('tw')
 await expect(page).toHaveURL(/\/tw\/icons\/arrow-left$/)
 // The address changes before the page has arrived, and half a page has no settled width.
 await page.waitForLoadState()
 for(const theme of ['light','dark'] as const){
  await page.emulateMedia({colorScheme:theme})
  await page.setViewportSize({width:390,height:844})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
 }
})

test('a brand alias and outline expose their own component and artwork capabilities',async({page})=>{
 await page.goto('/tw/icons/brand-openai')
 await expect(page).toHaveURL(/\/tw\/icons\/brand-openai$/)
 await expect(page.getByText('BrandChatgptIcon',{exact:true})).toBeVisible()
 await expect(page.getByRole('slider')).toHaveCount(0)
 await page.goto('/icons/brand-github-outline')
 await expect(page.getByRole('slider',{name:/Stroke width/})).toBeEnabled()
 await expect(page.locator('[data-code]')).toContainText('BrandGithubOutlineIcon')
 await page.getByRole('link',{name:/GitHub · Monochrome mark/}).click()
 await expect(page).toHaveURL(/\/icons\/brand-github$/)
})

test('a filled state and its outline link to each other by the name in the page language',async({page})=>{
 for(const [path,link,target] of [
  ['/icons/play-filled','Play · Outline','/icons/play'],
  ['/icons/play','Play · Filled','/icons/play-filled'],
  ['/tw/icons/heart-filled','喜歡 · 線條版','/tw/icons/heart'],
  ['/ja/icons/play-filled','再生 · アウトライン','/ja/icons/play'],
  ['/ko/icons/pause','일시 정지 · 채움','/ko/icons/pause-filled'],
 ]){
  await page.goto(path)
  await page.getByRole('link',{name:link,exact:true}).click()
  await expect(page).toHaveURL(new RegExp(target.replaceAll('/','\\/')+'$'))
 }
})

test('detail SVG copy and download preserve just the applicable artwork notice',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
  writeText:async(text:string)=>{document.documentElement.dataset.copied=text}
 }}))
 for(const name of ['plus','battery-full','saw','teapot','brand-vue-js','brand-openai']){
  await page.goto('/icons/'+name)
  await page.getByRole('tab',{name:'SVG'}).click()
  const original=await published(name)
  const copy=page.getByRole('button',{name:'Copy SVG',exact:true})
  await copy.click()
  await expect(page.locator('html')).toHaveAttribute('data-copied',original.trimEnd())
  const link=page.getByRole('link',{name:'Download SVG',exact:true})
  expect(decodeURIComponent((await link.getAttribute('href'))!.split(',')[1])).toBe(original)
  if(name.startsWith('brand-'))continue
  const stroke=page.getByRole('slider',{name:/Stroke width/})
  await expect(stroke).toBeEnabled()
  await stroke.press('End')
  await copy.click()
  const custom=await page.locator('html').getAttribute('data-copied')
  expect(custom).toContain('stroke-width="2.5"')
  expect(custom!.slice(0,custom!.indexOf('<svg'))).toBe(original.slice(0,original.indexOf('<svg')))
  expect(decodeURIComponent((await link.getAttribute('href'))!.split(',')[1])).toBe(custom+'\n')
 }
})

test('the workbench is driven from the keyboard, and remembers the code format',async({page})=>{
 await page.goto('/icons/calendar')
 await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
 const sizes=page.getByRole('radiogroup',{name:'Display size'}),preview=page.locator('[data-icon-preview] svg')
 await sizes.getByRole('radio',{name:/^24/}).focus()
 await page.keyboard.press('ArrowLeft')
 await expect(sizes.getByRole('radio',{name:/^20/})).toBeChecked()
 await expect(preview).toHaveAttribute('viewBox','0 0 20 20')

 // One master in the matrix sets both the size and the corners.
 const master=page.getByRole('button',{name:'16 px · Sharp',exact:true})
 await master.focus()
 await page.keyboard.press('Enter')
 await expect(master).toHaveAttribute('aria-pressed','true')
 await expect(page.getByRole('radio',{name:'Sharp'})).toBeChecked()
 await expect(preview).toHaveAttribute('viewBox','0 0 16 16')

 // Resetting the stroke disables its own button, so the focus returns to the slider.
 const stroke=page.getByRole('slider',{name:/Stroke width/}),native=await stroke.inputValue()
 await expect(stroke).toBeEnabled()
 await stroke.press('ArrowRight')
 await expect(stroke).not.toHaveValue(native)
 await page.getByRole('button',{name:'Reset stroke'}).press('Enter')
 await expect(stroke).toHaveValue(native)
 await expect(stroke).toBeFocused()

 const tab=(name:string)=>page.getByRole('tab',{name,exact:true})
 await tab('React').focus()
 await page.keyboard.press('End')
 await expect(tab('SVG')).toBeFocused()
 await expect(tab('SVG')).toHaveAttribute('aria-selected','true')
 await page.keyboard.press('ArrowRight')
 await expect(tab('React')).toBeFocused()
 await page.keyboard.press('ArrowRight')
 await expect(page.locator('[data-code]')).toContainText('@master/icons-vue/16/sharp')
 await page.goto('/icons/bell')
 await expect(tab('Vue')).toHaveAttribute('aria-selected','true')
 await expect(page.locator('[data-code]')).toContainText('BellIcon')
})
