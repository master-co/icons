import config from 'virtual:master-site/config'

export function GET() {
 const at=(path:string)=>new URL(path,config.origin).href
 // Everything here is meant to be read, by search and by assistants; the index names the Markdown editions.
 return new Response(`# Markdown index for language models: ${at('/llms.txt')}\n\nUser-agent: *\nAllow: /\n\nSitemap: ${at('/sitemap.xml')}\n`,{headers:{'Content-Type':'text/plain; charset=utf-8'}})
}
