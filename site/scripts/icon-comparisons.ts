import {icons} from '../../docs/refinement-ledger.json'

// The drawing review records which silhouettes to compare at native size.
export const comparisonNames = new Map(icons.map(icon => [icon.name, icon.confusableWith]))
