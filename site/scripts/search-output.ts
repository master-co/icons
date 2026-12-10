import type {AstroIntegration} from 'astro'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {locales} from '@master/internal-site/common/locales.js'
import {escapeXml} from '@master/icons/runtime'

/** The edition a URL belongs to: its locale prefix, or English at the root. */
export function localeOfUrl(url:string) {
 const segment=new URL(url).pathname.split('/')[1]
 return segment!=='en'&&(locales as readonly string[]).includes(segment)?segment:'en'
}

/** Each language edition has its own sitemap, so Search Console reports discovery and indexing per language. */
export const editionSitemapPath=(locale:string)=>`/sitemap-${locale}.xml`

export function sitemapDocument(urls:Iterable<string>) {
 const entries=[...urls].sort().map(url=>`  <url><loc>${escapeXml(url)}</loc></url>`)
 return ['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',...entries,'</urlset>',''].join('\n')
}

export function sitemapIndexDocument(sitemaps:Iterable<string>) {
 const entries=[...sitemaps].map(url=>`  <sitemap><loc>${escapeXml(url)}</loc></sitemap>`)
 return ['<?xml version="1.0" encoding="UTF-8"?>','<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',...entries,'</sitemapindex>',''].join('\n')
}

/**
 * `/sitemap.xml` is the index robots.txt names; it lists one sitemap per language edition, in locale order.
 * Pages declare their language alternates with `hreflang` links in HTML, so the sitemaps list locations only.
 */
export function sitemapFiles(urls:Iterable<string>,origin:string) {
 const editions=new Map<string,string[]>(locales.map(locale=>[locale,[]]))
 for(const url of urls)editions.get(localeOfUrl(url))!.push(url)
 const files=new Map<string,string>()
 for(const [locale,list] of editions)if(list.length)files.set(editionSitemapPath(locale),sitemapDocument(list))
 files.set('/sitemap.xml',sitemapIndexDocument([...files.keys()].map(path=>new URL(path,origin).href)))
 return files
}

/** Use the canonical addresses in the final HTML, including only indexable pages. */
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
    const urls=new Set<string>()
    for(const {pathname} of pages){
     const file=new URL((pathname||'index')+'.html',dir)
     const html=await readFile(file,'utf8')
     const head=html.slice(0,html.indexOf('</head>'))
     if(/<meta name="robots" content="[^"]*noindex/.test(head))continue
     const canonical=/<link rel="canonical" href="([^"]+)"/.exec(head)?.[1]
     if(canonical!==new URL('/'+pathname,origin).href)continue
     urls.add(canonical)
     const guide=/(?:^|\/)(guide\/[\w-]+)$/.exec(pathname)
     if(guide){
      // Master Site emits a dynamic social URL; Pages serves our build-time PNG.
      const image=new URL('/social/'+guide[1]+'.png',origin).href
      const updated=head.replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*\/api\/og-image\?[^"]*"/g,(_,prefix)=>prefix+image+'"')
      if(updated!==head)await writeFile(file,updated+html.slice(head.length))
     }
    }
    for(const [path,document] of sitemapFiles(urls,origin))await writeFile(new URL('.'+path,dir),document)
   }
  }
 }
}
