export function socialMetadata(title:string,description:string,image:string) {
 return {
  description,
  openGraph:{type:'website',title,description,siteName:'Master Icons',images:image},
  twitter:{card:'summary_large_image',site:'@mastercorg',creator:'@aron1tw',title,description,images:image}
 }
}
