import {readCatalog} from '../../../../components/catalog'

export async function generateStaticParams() {
 const {categories}=await readCatalog()
 return categories.map(({id})=>({category:id}))
}
