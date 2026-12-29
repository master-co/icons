import {mkdir,readFile,readdir,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {Resvg} from '@resvg/resvg-js'
import {escapeXml} from '@master/icons/runtime'
import {writeIfChanged} from '../../scripts/lib/content-cache.mjs'
import type {CatalogIcon} from '../components/catalog'
import type {GuidePage} from './llms'
import en from '../i18n/en.json' with {type:'json'}

export async function generateHomeSocialImage(site:string) {
 return readFile(join(site,'assets/brand/master-icons-og.png'))
}

export async function generateSocialImages(site:string,icons:CatalogIcon[],categories:{id:string}[],guides:GuidePage[]) {
 const root=join(site,'public/social')
 const logo=await readFile(join(site,'assets/brand/logo/master-icons/master-icons-horizontal-on-light.svg'),'utf8')
 const fontFile=fileURLToPath(import.meta.resolve('@master/internal-site/assets/fonts/Geist-Medium.ttf'))
 const wanted=new Set<string>()
 await mkdir(join(root,'icons'),{recursive:true})
 await mkdir(join(root,'guide'),{recursive:true})
 await mkdir(join(root,'category'),{recursive:true})
 async function glyphAt(name:string,x:number,y:number,size:number) {
  const native=await readFile(join(site,'../packages/icons/icons/24/soft',name+'.svg'),'utf8')
  return native.slice(native.indexOf('<svg')).replace('<svg ',`<svg x="${x}" y="${y}" `).replace('width="24" height="24"',`width="${size}" height="${size}"`)
 }
 async function card(path:string,title:string,subtitle:string,glyph:string) {
  const signature=logo.replace('<svg ','<svg x="66" y="66" width="238" height="44" ')
  const fontSize=Math.min(60,Math.floor(1000/title.length))
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
   <rect width="1200" height="630" fill="#fafafa"/>${signature}
   <rect x="680" y="62" width="450" height="502" rx="30" fill="#efeff1"/>
   <g color="#28282c">${glyph}</g>
   <g font-family="Geist" fill="#252528"><text x="67" y="336" font-size="${fontSize}">${escapeXml(title)}</text>
   <text x="69" y="389" font-size="25" fill="#53535b">${escapeXml(subtitle)}</text>
   <text x="69" y="548" font-size="20">icons.master.co</text></g></svg>`
  const png=new Resvg(svg,{font:{loadSystemFonts:false,fontFiles:[fontFile],defaultFontFamily:'Geist'}}).render().asPng()
  await writeIfChanged(join(root,path),png)
  wanted.add(path)
 }
 await writeIfChanged(join(root,'master-icons.png'),await generateHomeSocialImage(site))
 for(const guide of guides)await card(`guide/${guide.slug}.png`,guide.title,'Master Icons · '+guide.category,await glyphAt('book-open',760,184,252))
 for(const icon of icons){
  if(!icon.aliasOf)await card(`icons/${icon.name}.png`,icon.rendering?icon.label:icon.name.replaceAll('-',' '),icon.component,await glyphAt(icon.name,760,184,252))
 }
 // A category shows its first nine icons, or the first three in one row when it has fewer.
 for(const {id} of categories){
  const members=icons.filter(icon=>icon.category===id&&!icon.aliasOf)
  const shown=members.slice(0,members.length<9?3:9)
  const glyphs=await Promise.all(shown.map((icon,index)=>glyphAt(icon.name,739+index%3*126,(shown.length<9?273:147)+Math.floor(index/3)*126,80)))
  await card(`category/${id}.png`,(en as Record<string,string>)['category:'+id],`Master Icons · ${members.length} icons`,glyphs.join(''))
 }
 for(const folder of ['icons','guide','category']){
  for(const file of await readdir(join(root,folder))){
   const path=folder+'/'+file
   if(file.endsWith('.png')&&!wanted.has(path))await rm(join(root,path))
  }
 }
}
