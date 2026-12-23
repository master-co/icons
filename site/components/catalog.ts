import {readFile} from 'node:fs/promises'
import {languageOf} from '@master/internal-site/common/locales.js'
import {iconLabel} from '../i18n/icon-label'
import {createRequire} from 'node:module'

export interface CatalogIcon {
 name:string
 label:string
 component:string
 category:string
 keywords:string[]
 direction:'fixed'|'mirror'
 license:string
 source:{kind:string;author:string;license?:string;reference?:string;guidelines?:string}
 rendering?:'brand-silhouette'|'brand-outline'
 styleOf?:string
 aliasOf?:string
}

interface Catalog {
 icons:CatalogIcon[]
 categories:{id:string}[]
}

export async function readCatalog():Promise<Catalog> {
 return JSON.parse(await readFile(createRequire(import.meta.url).resolve('@master/icons/catalog'),'utf8'))
}

/** Every drawing once: an alias is a second name of one that is already counted. */
export const drawnIcons=(icons:Iterable<CatalogIcon>)=>[...icons].filter(icon=>!icon.aliasOf)
export const iconsIn=(category:string,icons:Iterable<CatalogIcon>)=>drawnIcons(icons).filter(icon=>icon.category===category)

// A build renders all languages from the same inventory. Development reads fresh generated data.
let inventory:Promise<Map<string,CatalogIcon>> | undefined
export async function iconInventory() {
 const load=async()=>new Map((await readCatalog()).icons.map(icon=>[icon.name,icon]))
 return import.meta.env.DEV ? load() : inventory??=load()
}

/** Fill the `{name}` placeholders of a translated sentence. */
export const fill=(text:string,values:Record<string,string>)=>text.replace(/\{(\w+)\}/g,(match,key)=>values[key]??match)

/** Names reach a sentence in either script: a space parts Latin from Chinese and Japanese, and none follows a full-width bracket. */
const spaced=(text:string)=>text
 .replace(/([A-Za-z\d])(?=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])/gu,'$1 ')
 .replace(/([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])(?=[A-Za-z\d])/gu,'$1 ')
 .replaceAll('） ','）')

/** What a page says about an icon: its names, its search listing and the sentence under its title. */
export function iconText(icon:CatalogIcon,locale:string,copy:Record<string,string>) {
 const name=iconLabel(icon,locale,copy)
 const brand=icon.category==='brands'
 const format=(key:string,label=name)=>spaced(fill(copy[key],{name:label,component:icon.component}))
 // An outline version is its brand's logo first; which drawing of it follows.
 const outline=icon.rendering==='brand-outline'
 const mark=outline?icon.label.replace(/ Outline$/,''):name
 const version=outline?` · ${copy.Outline}`:''
 const title=format(brand?'{name} logo SVG':'{name} SVG icon',mark)+version+` · ${icon.component}`
 const description=format(brand
  ? 'Download the {name} logo as SVG or copy {component} for React, Vue, Svelte, Preact or Astro. Preview the mark at the size you need.'
  : 'Download the {name} SVG icon or copy {component} for your framework. Compare 16, 20 and 24 px optical drawings and adjust corners and stroke width.')
 const lead=icon.rendering==='brand-silhouette'?format('The {name} logo as a single-color SVG, fitted separately to 16, 20 and 24 px.')
  :icon.rendering==='brand-outline'?format('The {name} logo drawn in lines at 16, 20 and 24 px, with an adjustable stroke width.',mark)
  :format('{name} is an SVG icon with separate drawings at 16, 20 and 24 px, three corner styles and an adjustable stroke width.')
 return {name,title,heading:format(brand?'{name} logo':'{name} icon',mark)+version,lead,category:copy['category:'+icon.category],description}
}

/**
 * The words the collection's search finds an icon by, for a reader of this language: the catalog keeps English and
 * Traditional Chinese terms together. Words of the icon's own name are left out, and so are the
 * identifiers of an editor's commands.
 */
export function searchTerms(icon:CatalogIcon,locale:string,name:string) {
 const own=new Set([icon.name,icon.label,name,...icon.name.split('-')].map(term=>term.toLowerCase()))
 const seen=new Set<string>()
 return icon.keywords.filter(term=>{
  const key=term.toLowerCase().replaceAll('-',' ')
  if(own.has(term.toLowerCase())||own.has(key)||seen.has(key)||/^[a-z]+[A-Z]/.test(term)||locale!=='tw'&&/[^\x20-\x7e]/.test(term))return false
  seen.add(key)
  return true
 }).map(term=>/^[a-z\d]+(?:-[a-z\d]+)+$/.test(term)?term.replaceAll('-',' '):term)
}

const count=(value:number,locale:string)=>new Intl.NumberFormat(languageOf(locale)).format(value)

export const libraryDescription=(icons:number,locale:string,copy:Record<string,string>)=>
 fill(copy['{count} SVG icons drawn separately at 16, 20 and 24 px, with three corner styles and adjustable stroke width. Free for React, Vue, Svelte, Preact and Astro.'],{count:count(icons,locale)})

export function collectionText(icons:number,locale:string,copy:Record<string,string>) {
 const format=(key:string)=>fill(copy[key],{count:count(icons,locale)})
 return {
  title:format('Browse {count} SVG icons'),
  description:format('Search {count} SVG interface icons and brand logos by name or purpose. Compare 16, 20 and 24 px drawings, set corners and stroke width, then copy code or download.')
 }
}

export const categoryPath=(id:string)=>`/icons/category/${id}`

export function categoryText(id:string,icons:CatalogIcon[],locale:string,copy:Record<string,string>) {
 const category=copy['category:'+id]
 const examples=icons.filter(icon=>!icon.styleOf).slice(0,5).map(icon=>iconLabel(icon,locale,copy)).join(locale==='en'||locale==='ko'?', ':'、')
 const values={category,examples,count:count(icons.length,locale)}
 const format=(key:string)=>spaced(fill(copy[key],values))
 return {
  category,
  heading:id==='brands'?copy['Brand logos']:format('{category} icons'),
  title:id==='brands'?copy['Brand logo SVG icons']:format('{category} SVG icons'),
  lead:format(id==='brands'?'{count} brand logos as SVG, including {examples}. Each is fitted separately to 16, 20 and 24 px.':'{count} SVG icons, including {examples}. Each is drawn separately at 16, 20 and 24 px.'),
  description:format('{category}: {count} SVG icons, including {examples}. Copy components for React, Vue, Svelte, Preact and Astro, or download SVG files.')
 }
}
