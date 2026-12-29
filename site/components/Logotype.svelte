<script lang="ts">
  import type { SVGAttributes } from 'svelte/elements'
  import light from '../assets/brand/logo/master-icons/master-icons-horizontal-small-on-light.svg?url'
  import dark from '../assets/brand/logo/master-icons/master-icons-horizontal-small-on-dark.svg?url'

  let { class: className, ...props }: SVGAttributes<SVGSVGElement> = $props()
</script>

<!-- The 20px header uses the small cut. Align the M and allow ascenders and descenders outside its box. -->
<svg {...props} class={className} viewBox="0 -122 704.832089 124" overflow="visible" role="img" aria-label="Master Icons">
  <image x="0" y="-128" href={light} width="704.832089" height="130.256" class="hidden@apply(--site-dark)" />
  <image x="0" y="-128" href={dark} width="704.832089" height="130.256" class="hidden@apply(--site-light)" />
</svg>
