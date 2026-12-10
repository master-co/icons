import type {APIRoute} from 'astro'
import {locales} from '@master/internal-site/common/locales.js'
import {developmentSitemap} from './dev-sitemap'
import {editionSitemapPath} from './search-output'

export function getStaticPaths() {
 return locales.map(locale=>({params:{locale}}))
}

export const GET:APIRoute=({params})=>developmentSitemap(editionSitemapPath(params.locale!))
