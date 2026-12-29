import {locales} from '@master/internal-site/common/locales.js'
import {product} from '../i18n/translations'
import { readFile, readdir, cp, rm, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join, dirname } from 'node:path'
import {buildStrokes} from '../../scripts/lib/build-strokes.mjs'
import {contentCache, writeIfChanged} from '../../scripts/lib/content-cache.mjs'
import {lockGeneration} from '../../scripts/lib/generation-lock.mjs'
import {generateSocialImages} from './social-images.ts'
import {generateLlms,llmsOutputs,type GuidePage} from './llms.ts'
import type {CatalogIcon} from '../components/catalog.ts'

const started=performance.now()
const site=fileURLToPath(new URL('../',import.meta.url))
const repo=join(site,'..')
const icons=join(repo,'packages/icons')
const force=Boolean(process.env.TURBO_HASH)||process.argv.includes('--force')
await lockGeneration(repo)
const catalog=JSON.parse(await readFile(join(icons,'dist/catalog.json'),'utf8'))
const strokes=process.env.TURBO_HASH?join(repo,'work/stroke-assets'):await buildStrokes({force})
const common=['site/scripts/prepare.ts','scripts/lib/content-cache.mjs','bun.lock'].map(path=>join(repo,path))

// The stroke key covers geometry, metadata, generator code and licenses. Don't rehash the stroke sets.
const assets=await contentCache({
 inputs:[...common,...['dist/catalog.json','LICENSE','THIRD_PARTY_NOTICES.md','licenses'].map(path=>join(icons,path)),join(strokes,'key')],
 outputs:['data','svg','catalog.json','THIRD_PARTY_NOTICES.md','LICENSE.txt','licenses'].map(path=>join(site,'public',path)),
 file:join(repo,'work/cache/site-assets.json'),force
})
// The explorer renders and downloads every SVG from data/ and download sets are GitHub release assets; older
// checkouts copied SVG trees and archives into public/, and none of them may be published again. svg/ holds one
// file per icon, the default 24 px soft drawing, so image search and a drag into a design tool have a file to take.
for(const retired of ['icons','strokes','downloads'])await rm(join(site,'public',retired),{recursive:true,force:true})
if(!assets.hit){
 for(const [target,source] of [['data',join(strokes,'data')],['licenses',join(icons,'licenses')]]){
  await rm(join(site,'public',target),{recursive:true,force:true})
  await cp(source,join(site,'public',target),{recursive:true})
 }
 await rm(join(site,'public/svg'),{recursive:true,force:true})
 await mkdir(join(site,'public/svg'),{recursive:true})
 const drawings=(catalog.icons as CatalogIcon[]).filter(icon=>!icon.aliasOf)
 for(let index=0;index<drawings.length;index+=64)await Promise.all(drawings.slice(index,index+64).map(({name})=>
  cp(join(icons,'icons/24/soft',name+'.svg'),join(site,'public/svg',name+'.svg'))))
 await writeIfChanged(join(site,'public/catalog.json'),JSON.stringify(catalog)+'\n')
 await writeIfChanged(join(site,'public/THIRD_PARTY_NOTICES.md'),await readFile(join(icons,'THIRD_PARTY_NOTICES.md')))
 await writeIfChanged(join(site,'public/LICENSE.txt'),await readFile(join(icons,'LICENSE')))
 await assets.commit()
}
console.log(`Site assets: ${assets.hit?'content cache hit':'copied'}`)

const guideSlugs=(await readdir(join(site,'content/guide'),{withFileTypes:true})).filter(entry=>entry.isDirectory()).map(entry=>entry.name)
const guides=await contentCache({
 inputs:[...common,join(site,'components/catalog.ts'),join(site,'scripts/llms.ts'),join(site,'scripts/social-images.ts'),join(icons,'dist/catalog.json'),join(strokes,'key'),join(site,'assets/brand'),join(site,'content'),join(site,'i18n')],
 outputs:[join(site,'public/social'),join(site,'.categories/guide.json'),...locales.map(locale=>join(site,`public/search/${locale}.json`)),...llmsOutputs(guideSlugs).map(path=>join(site,'public',path))],
 file:join(repo,'work/cache/site-guides.json'),force
})
if(!guides.hit){
 // Every guide folder is a page; its metadata names the sidebar group and its order there.
 const groups=['Getting started','Frameworks','Design','Reference']
 const pages:GuidePage[]=[]
 for(const entry of await readdir(join(site,'content/guide'),{withFileTypes:true})){
  if(!entry.isDirectory())continue
  const {default:metadata}=await import(new URL(`../content/guide/${entry.name}/metadata.ts`,import.meta.url).href)
  if(!groups.includes(metadata.category))throw new Error(`Guide ${entry.name} has an unknown category: ${metadata.category}`)
  pages.push({...metadata,slug:entry.name})
 }
 const categories=groups.map(name=>({name,pages:pages.filter(page=>page.category===name).sort((a,b)=>a.order-b.order)}))
 await writeIfChanged(join(site,'.categories/guide.json'),JSON.stringify(categories,null,2)+'\n')
 const {generateSearchPages}=await import('@master/internal-site/utils/search-pages')
 const search=await generateSearchPages({cwd:site,defaultLocale:'en',locales,dictionariesDir:join(site,'i18n'),write:false})
 for(const locale of locales)await writeIfChanged(join(site,`public/search/${locale}.json`),JSON.stringify(search[locale]))
 // llms.txt and each guide as Markdown for coding agents; see scripts/llms.ts.
 await Promise.all(locales.map(locale=>rm(join(site,'public',locale==='en'?'':locale,'guide'),{recursive:true,force:true})))
 await generateSocialImages(site,catalog.icons,catalog.categories,categories.flatMap(group=>group.pages))
 await generateLlms(site,catalog,categories,async(path,content)=>{
  const target=join(site,'public',path)
  await mkdir(dirname(target),{recursive:true})
  await writeIfChanged(target,content)
 },(locale,text)=>(product[locale] as Record<string,string>)[text]??text)
 await guides.commit()
}
// Tracked Master brand sources and the Pages redirects live outside the generated/ignored public tree.
const redirects=await readFile(join(site,'assets/_redirects'),'utf8')
const aliases=catalog.icons.filter((icon:{aliasOf?:string})=>icon.aliasOf)
const prefixes=locales.map(locale=>locale==='en'?'':'/'+locale)
const aliasRedirects=aliases.flatMap((icon:{name:string;aliasOf:string})=>prefixes.map(prefix=>`${prefix}/icons/${icon.name} ${prefix}/icons/${icon.aliasOf} 301`))
await writeIfChanged(join(site,'public/_redirects'),[redirects.trimEnd(),...aliasRedirects,''].join('\n'))
for(const name of [
 '_headers','favicon.svg','favicon.ico',
 'brand/v2/logo/mark/master-mark-small-on-dark.svg',
 'brand/v2/logo/master-css/master-css-horizontal-on-dark.svg',
 'brand/v2/logo/master-css/master-css-horizontal-on-light.svg'
])await writeIfChanged(join(site,'public',name),await readFile(join(site,'assets',name)))
console.log(`Guides: ${guides.hit?'content cache hit':'generated'}`)
console.log(`Prepared ${catalog.iconCount} icons and guides in ${locales.length} languages in ${((performance.now()-started)/1000).toFixed(2)}s`)
