import config from 'virtual:master-site/config'
import {languageOf} from '@master/internal-site/common/locales.js'
import type {CatalogIcon} from './catalog'

/*
 * schema.org descriptions of the pages. They state only what the page itself shows; the visible breadcrumb of the
 * icon pages carries its own microdata, so it is not repeated here.
 */
type Node=Record<string,unknown>
const at=(path:string)=>new URL(path,config.origin).href
const repository='https://github.com/master-co/icons'

const publisher:Node={'@type':'Organization','@id':'https://master.co/#organization',name:'Master',url:'https://master.co',sameAs:['https://github.com/master-co','https://x.com/mastercorg']}
const website:Node={'@type':'WebSite','@id':at('/#website'),name:'Master Icons',url:at('/')}
const license=at('/guide/license')

export const graph=(...nodes:Node[]):Node=>({'@context':'https://schema.org','@graph':nodes})

export function homeData({locale,description,version}:{locale:string;description:string;version:string}) {
 return graph(publisher,
  {...website,description,inLanguage:languageOf(locale),publisher:{'@id':publisher['@id']}},
  {'@type':'SoftwareSourceCode','@id':at('/#library'),name:'Master Icons',description,url:at('/'),codeRepository:repository,version,license,
   programmingLanguage:['TypeScript','JavaScript'],runtimePlatform:['React','Vue','Svelte','Preact','Astro'],isAccessibleForFree:true,image:at('/social/master-icons.png'),
   sameAs:[repository,'https://www.npmjs.com/package/@master/icons'],author:{'@id':publisher['@id']},maintainer:{'@id':publisher['@id']}})
}

/** The path to a page whose visible navigation is not a breadcrumb. */
export function breadcrumbData(trail:{name:string;path:string}[]):Node {
 return {'@type':'BreadcrumbList',itemListElement:trail.map(({name,path},index)=>({'@type':'ListItem',position:index+1,name,item:at(path)}))}
}

export function guideData({title,description,path,locale,date,image,trail}:{title:string;description:string;path:string;locale:string;date?:string;image:string;trail:{name:string;path:string}[]}) {
 return graph(
  {'@type':'TechArticle','@id':at(path)+'#article',headline:title,description,url:at(path),mainEntityOfPage:at(path),inLanguage:languageOf(locale),image:at(image),...(date&&{dateModified:date}),
   author:publisher,publisher,isPartOf:website,about:{'@type':'SoftwareSourceCode',name:'Master Icons',codeRepository:repository}},
  breadcrumbData(trail))
}

/** Terms and credit of a drawing, as its catalog entry records them. */
export function artworkTerms(icon:CatalogIcon) {
 const brand=icon.category==='brands'
 const authored=icon.source.kind==='authored'
 return {
  license:brand?at('/THIRD_PARTY_NOTICES.md#brand-artwork'):license,
  credit:authored?'Master Icons':brand?icon.source.author:`Master Icons, after ${icon.source.author}`
 }
}

export function iconData({icon,title,description,terms,path,locale}:{icon:CatalogIcon;title:string;description:string;terms:string[];path:string;locale:string}) {
 const {license,credit}=artworkTerms(icon)
 return graph({'@type':'ImageObject','@id':at(`/svg/${icon.name}.svg`),name:title,description,contentUrl:at(`/svg/${icon.name}.svg`),url:at(path),encodingFormat:'image/svg+xml',
  thumbnailUrl:at(`/social/icons/${icon.name}.png`),license,acquireLicensePage:at(path),creditText:credit,
  // A brand's mark belongs to its owner: name no creator for it.
  ...(icon.category!=='brands'&&{creator:publisher,copyrightNotice:credit}),
  ...(terms.length>0&&{keywords:terms}),inLanguage:languageOf(locale),representativeOfPage:true,isAccessibleForFree:true,isPartOf:website})
}

export function collectionData({title,description,path,locale,items}:{title:string;description:string;path:string;locale:string;items?:{name:string;path:string}[]}) {
 return graph({'@type':'CollectionPage','@id':at(path)+'#collection',name:title,description,url:at(path),inLanguage:languageOf(locale),isPartOf:website,license,publisher,
  ...(items&&{mainEntity:{'@type':'ItemList',numberOfItems:items.length,itemListElement:items.map((item,index)=>({'@type':'ListItem',position:index+1,name:item.name,url:at(item.path)}))}})})
}
