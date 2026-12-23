import {drawnIcons,readCatalog} from '../../../components/catalog'

export async function generateStaticParams() {
 const {icons}=await readCatalog()
 return drawnIcons(icons).map(({name})=>({name}))
}
