import config from 'virtual:master-site/config'
import {getStaticPaths} from 'virtual:master-site/routes'
import {sitemapFiles} from './search-output'

/** Development serves the same sitemap files as the build, from every route instead of the final HTML. */
export async function developmentSitemap(path:string) {
 const paths=await getStaticPaths()
 const urls=paths.map(({params})=>new URL('/'+(params.path??''),config.origin).href)
 const document=sitemapFiles(urls,config.origin).get(path)
 if(!document)return new Response(null,{status:404})
 return new Response(document,{headers:{'Content-Type':'application/xml; charset=utf-8'}})
}

export function GET() {
 return developmentSitemap('/sitemap.xml')
}
