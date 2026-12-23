import {execFileSync} from 'node:child_process'
import type {CatalogIcon} from '../components/catalog'

const drawings='packages/icons/icons/24/soft/'
const tracked=[drawings,'site/content/','site/components/home/']

let history:Map<string,string>|undefined
/** The day each page source last changed, from one pass over the history; empty when the checkout has none. */
function sourceDates() {
 if(history)return history
 history=new Map()
 const git=(...args:string[])=>execFileSync('git',['-c','core.quotepath=off',...args],{encoding:'utf8',maxBuffer:2**28,stdio:['ignore','pipe','ignore'],env:{...process.env,TZ:'UTC'}})
 try{
  // A shallow clone dates every file from its only commit, and a wrong date is worse than none.
  if(git('rev-parse','--is-shallow-repository').trim()==='true')return history
  // Days are in UTC: a morning in Taipei is still the day before there, and a page cannot change tomorrow.
  for(const commit of git('log','--no-renames','--name-only','--date=format-local:%Y-%m-%d','--format=%x00%cd','--',...tracked.map(path=>':/'+path)).split('\0').slice(1)){
   const [date,...files]=commit.split('\n')
   for(const file of files)if(file&&!history.has(file))history.set(file,date)
  }
 }catch{history.clear()}
 return history
}

const latest=(dates:(string|undefined)[])=>dates.filter(date=>date!==undefined).sort().at(-1)

/** The day a page's own content last changed, `YYYY-MM-DD`, by its route without the locale prefix. */
export function pageDate(route:string,locale:string,icons:CatalogIcon[]) {
 const dates=sourceDates()
 const drawing=(icon:{name:string})=>dates.get(drawings+icon.name+'.svg')
 const [section,name,category]=route.split('/').slice(1)
 if(section==='guide'){
  const folder=`site/content/guide/${name}/`
  return latest([dates.get(folder+(locale==='en'?'content.mdx':`content.${locale}.mdx`)),dates.get(folder+'metadata.ts')])
 }
 if(section!=='icons')return latest([...dates].filter(([file])=>file==='site/content/page.astro'||file.startsWith('site/components/home/')).map(([,date])=>date))
 if(!name)return latest([dates.get('site/content/icons/page.astro'),...icons.map(drawing)])
 if(category)return latest([dates.get('site/content/icons/category/[category]/page.astro'),...icons.filter(icon=>icon.category===category).map(drawing)])
 return latest([dates.get('site/content/icons/[name]/page.astro'),drawing({name})])
}
