import type {AstroIntegration} from 'astro'
import {readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {locales} from '@master/internal-site/common/locales.js'
import {escapeXml} from '@master/icons/runtime'
import type {CatalogIcon} from '../components/catalog'
import {pageDate} from './page-dates'

/** The edition a URL belongs to: its locale prefix, or English at the root. */
export function localeOfUrl(url:string) {
 const segment=new URL(url).pathname.split('/')[1]
 return segment!=='en'&&(locales as readonly string[]).includes(segment)?segment:'en'
}

/** Each language edition has its own sitemap, so Search Console reports discovery and indexing per language. */
export const editionSitemapPath=(locale:string)=>`/sitemap-${locale}.xml`

export interface SitemapPage {
 url:string
 /** The day the page's own content last changed, `YYYY-MM-DD`. */
 date?:string
 /** A drawing the page shows as an image file. */
 image?:string
}

export function sitemapDocument(pages:Iterable<SitemapPage>) {
 const entries=[...pages].sort((a,b)=>a.url<b.url?-1:a.url>b.url?1:0).map(({url,date,image})=>
  `  <url><loc>${escapeXml(url)}</loc>${date?`<lastmod>${date}</lastmod>`:''}${image?`<image:image><image:loc>${escapeXml(image)}</image:loc></image:image>`:''}</url>`)
 return ['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',...entries,'</urlset>',''].join('\n')
}

export function sitemapIndexDocument(sitemaps:Iterable<string>) {
 const entries=[...sitemaps].map(url=>`  <sitemap><loc>${escapeXml(url)}</loc></sitemap>`)
 return ['<?xml version="1.0" encoding="UTF-8"?>','<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',...entries,'</sitemapindex>',''].join('\n')
}

/**
 * `/sitemap.xml` is the index robots.txt names; it lists one sitemap per language edition, in locale order.
 * Pages declare their language alternates with `hreflang` links in HTML, so the sitemaps do not repeat them.
 */
export function sitemapFiles(pages:Iterable<SitemapPage>,origin:string) {
 const editions=new Map<string,SitemapPage[]>(locales.map(locale=>[locale,[]]))
 for(const page of pages)editions.get(localeOfUrl(page.url))!.push(page)
 const files=new Map<string,string>()
 for(const [locale,list] of editions)if(list.length)files.set(editionSitemapPath(locale),sitemapDocument(list))
 files.set('/sitemap.xml',sitemapIndexDocument([...files.keys()].map(path=>new URL(path,origin).href)))
 return files
}

const content=(head:string,key:string)=>new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`).exec(head)?.[1]

/**
 * What the shared head leaves out. A guide's heading is short because its navigation gives the context, while a search
 * result has none: `openGraph.title` is the guide's title outside the site, and the document title follows it.
 */
export function finishHead(head:string,{pathname,origin}:{pathname:string;origin:string}) {
 const guide=/(?:^|\/)(guide\/[\w-]+)$/.exec(pathname)
 let result=head
 if(guide){
  // Master Site emits a dynamic social URL; Pages serves our build-time PNG.
  const image=new URL('/social/'+guide[1]+'.png',origin).href
  const title=content(head,'og:title')
  result=result.replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*\/api\/og-image\?[^"]*"/g,(_,prefix)=>prefix+image+'"')
   .replace(/<title>[^<]*<\/title>/,match=>title?`<title>${title} - Master Icons</title>`:match)
  result+=`<link rel="alternate" type="text/markdown" href="${new URL('/'+pathname+'.md',origin).href}">`
 }
 const title=content(result,'og:title')
 // Every card is drawn at this size, so a preview can lay it out before the picture arrives.
 if(title&&content(result,'og:image')?.startsWith(new URL('/social/',origin).href))
  result+=`<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${title}"><meta name="twitter:image:alt" content="${title}">`
 return result
}

const batches=function*<T>(items:T[],size:number) {for(let index=0;index<items.length;index+=size)yield items.slice(index,index+size)}

/** Complete each head in the final HTML, and list the pages that are canonical and indexable. */
export function searchOutput(origin:string):AstroIntegration {
 return {
  name:'master-icons:search-output',
  hooks:{
   'astro:config:setup':({command,injectRoute})=>{
    if(command!=='dev')return
    injectRoute({pattern:'/sitemap.xml',entrypoint:fileURLToPath(new URL('./dev-sitemap.ts',import.meta.url))})
    injectRoute({pattern:editionSitemapPath('[locale]'),entrypoint:fileURLToPath(new URL('./dev-sitemap-edition.ts',import.meta.url))})
   },
   'astro:build:done':async({dir,pages})=>{
    const {icons}:{icons:CatalogIcon[]}=JSON.parse(await readFile(createRequire(import.meta.url).resolve('@master/icons/catalog'),'utf8'))
    const entries:SitemapPage[]=[]
    for(const batch of batches(pages,64))await Promise.all(batch.map(async({pathname})=>{
     const file=new URL((pathname||'index')+'.html',dir)
     const html=await readFile(file,'utf8')
     const head=html.slice(0,html.indexOf('</head>'))
     if(/<meta name="robots" content="[^"]*noindex/.test(head))return
     const canonical=/<link rel="canonical" href="([^"]+)"/.exec(head)?.[1]
     if(canonical!==new URL('/'+pathname,origin).href)return
     const locale=localeOfUrl(canonical)
     const route=locale==='en'?'/'+pathname:'/'+pathname.split('/').slice(1).join('/')
     const icon=/^\/icons\/([\w-]+)$/.exec(route)?.[1]
     entries.push({url:canonical,date:pageDate(route,locale,icons),image:icon&&new URL(`/svg/${icon}.svg`,origin).href})
     const finished=finishHead(head,{pathname,origin})
     if(finished!==head)await writeFile(file,finished+html.slice(head.length))
    }))
    for(const [path,document] of sitemapFiles(entries,origin))await writeFile(new URL('.'+path,dir),document)
   }
  }
 }
}
