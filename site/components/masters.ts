import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {cornerStyles,opticalSizes,type Corner,type OpticalSize} from '@master/icons/runtime'

const require=createRequire(import.meta.url)
const files=new Map<string,Promise<string>>()

/** A published SVG file, with the notice its artwork carries. */
export function iconFile(name:string,size:OpticalSize=24,corner:Corner='soft') {
 const path=`${size}/${corner}/${name}`
 let file=files.get(path)
 if(!file){
  file=readFile(require.resolve(`@master/icons/svg/${path}.svg`),'utf8')
  // A build renders every language from the same files; development reads fresh drawings.
  if(!import.meta.env.DEV)files.set(path,file)
 }
 return file
}

/** The drawing alone, for markup whose page already states the license. */
export async function iconSvg(name:string,size:OpticalSize=24,corner:Corner='soft') {
 const file=await iconFile(name,size,corner)
 return file.slice(file.indexOf('<svg')).trimEnd()
}

export type Masters=Record<`${OpticalSize}/${Corner}`,string>

/** The nine drawings of an icon, by optical size and corner style. */
export async function iconMasters(name:string) {
 const entries=await Promise.all(opticalSizes.flatMap(size=>cornerStyles.map(async corner=>[`${size}/${corner}`,await iconSvg(name,size,corner)] as const)))
 return Object.fromEntries(entries) as Masters
}
