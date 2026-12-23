<script lang="ts">
 import {onMount} from 'svelte'
 import CheckIcon from '@master/icons-svelte/16/soft/check'
 import CopyIcon from '@master/icons-svelte/16/soft/copy'
 import DownloadIcon from '@master/icons-svelte/16/soft/download'
 import RotateIcon from '@master/icons-svelte/16/soft/undo'
 import {getOpticalSize,renderSvg,type Corner,type OpticalSize} from '@master/icons/runtime'
 import {clampStroke,strokeDefinition,strokeRanges} from '../../scripts/lib/stroke-width.mjs'
 import {loadDefinition,type DownloadDefinition} from './icon-data'
 import InlineIcon from './InlineIcon.svelte'
 import {codeSnippet,formatLabels,type CodeFormat} from './code-snippet'
 import type {Masters} from './masters'
 import {paint} from './paint-code'
 import {svgDownload,svgFile} from './svg-output'

 /*
  * The page draws all nine masters on the server, so the preview, the code and the download work before the icon's
  * data arrives and without JavaScript. The data is only needed for a stroke width other than the native one.
  */
 let {name,label,component,rendering,header,masters,prefix,copy}:{
  name:string;label:string;component:string;rendering?:string;header:string;masters:Masters;prefix:string;copy:Record<string,string>
 }=$props()
 const uid=$props.id()
 const sizes=[16,20,24] as const
 const displaySizes=[16,20,24,32,48,64] as const
 const corners=$derived<Corner[]>(rendering?['soft']:['sharp','soft','rounded'])
 const formats:CodeFormat[]=['react','vue','svelte','preact','astro','svg']
 const formatKey='master-icons:format'

 let ready=$state(false),failed=$state(false),copied=$state(false),message=$state('')
 let definition=$state.raw<DownloadDefinition>()
 let size=$state<number>(24),corner=$state<Corner>('soft'),stroke=$state<number|null>(null)
 let format=$state<CodeFormat>('react')
 let code:HTMLElement,tabs:HTMLElement,slider=$state<HTMLElement>()

 const cornerLabel=(value:Corner)=>copy[value[0].toUpperCase()+value.slice(1)]
 const opticalSize=$derived(getOpticalSize(size))
 const master=$derived(masters[`${opticalSize}/${corner}`])
 const range=$derived(strokeRanges[opticalSize])
 const width=$derived(stroke??Number(/ stroke-width="([\d.]+)"/.exec(master)![1]))
 const svg=$derived(stroke!==null&&definition
  ? renderSvg(strokeDefinition(definition,stroke),{size,corner})
  : master.replace(/ width="\d+" height="\d+"/,` width="${size}" height="${size}"`))
 const file=$derived(svgFile(svg,header))
 const snippet=$derived(codeSnippet({format,component,size,opticalSize,corner,strokeWidth:stroke,svg:file.trimEnd()}))
 const packageName=$derived(format==='svg'?'@master/icons':`@master/icons-${format}`)
 // One cell of the grid is one unit of the master's own viewBox.
 const cells=$derived(Array.from({length:opticalSize+1},(_,index)=>`M${index} 0V${opticalSize}M0 ${index}H${opticalSize}`).join(''))

 async function load() {
  failed=false
  try {definition=await loadDefinition(name)}
  catch {failed=true}
 }
 async function copyCode() {
  try {await navigator.clipboard.writeText(snippet);copied=true;message=copy.Copied}
  catch {
   code.focus()
   getSelection()?.selectAllChildren(code)
   message=copy['Copy manually from the selected text.']
  }
 }
 // The button turns itself off, and a disabled button drops the keyboard's place on the page.
 function resetStroke() {stroke=null;slider?.focus()}
 function chooseSize(value:number) {size=value;stroke=clampStroke(stroke,getOpticalSize(value))}
 function chooseFormat(value:CodeFormat) {
  format=value
  try {localStorage.setItem(formatKey,value)} catch {/* Private windows can refuse storage. */}
 }
 function moveTab(event:KeyboardEvent) {
  const index=formats.indexOf(format)
  const next=({ArrowRight:index+1,ArrowLeft:index-1,Home:0,End:formats.length-1} as Record<string,number>)[event.key]
  if(next===undefined)return
  event.preventDefault()
  chooseFormat(formats.at(next%formats.length)!)
  tabs.querySelector<HTMLElement>(`#${uid}-tab-${format}`)?.focus()
 }
 onMount(()=>{
  ready=true
  try {const saved=localStorage.getItem(formatKey) as CodeFormat;if(formats.includes(saved))format=saved} catch {/* Keep the default. */}
  void load()
 })
 $effect(()=>{snippet;copied=false;message=''})
</script>

{#snippet drawing(at:OpticalSize,style:Corner)}
 {#if stroke!==null&&definition}<InlineIcon {definition} size={at} corner={style} stroke={clampStroke(stroke,at)} />{:else}{@html masters[`${at}/${style}`]}{/if}
{/snippet}

<div class="tray specimen-workbench">
 <div class="specimen-controls">
  <div class="specimen-control">
   <span class="specimen-key" id={`${uid}-size`}>{copy['Display size']}</span>
   <div class="segmented segmented-sm specimen-sizes" role="radiogroup" aria-labelledby={`${uid}-size`}>
    {#each displaySizes as value}<label class="segmented-item specimen-size-option"><input class="segmented-input" type="radio" name="size" {value} checked={size===value} disabled={!ready} onchange={()=>chooseSize(value)} />{value}<span class="sr-only"> px</span></label>{/each}
   </div>
  </div>
  {#if corners.length>1}
   <div class="specimen-control">
    <span class="specimen-key" id={`${uid}-corners`}>{copy.Corners}</span>
    <div class="segmented segmented-sm" role="radiogroup" aria-labelledby={`${uid}-corners`}>
     {#each corners as value}<label class="segmented-item"><input class="segmented-input" type="radio" name="corner" {value} checked={corner===value} disabled={!ready} onchange={()=>corner=value} />{cornerLabel(value)}</label>{/each}
    </div>
   </div>
  {/if}
  {#if rendering!=='brand-silhouette'}
   <div class="specimen-control specimen-stroke">
    <label class="specimen-key" for={`${uid}-stroke`}>{copy['Stroke width']}</label>
    <input id={`${uid}-stroke`} class="slider" type="range" bind:this={slider} disabled={!definition} min={range[0]} max={range[1]} step="0.25" value={width} oninput={event=>stroke=event.currentTarget.valueAsNumber} />
    <output class="specimen-value" for={`${uid}-stroke`} aria-hidden="true">{width.toFixed(2)}</output>
    <button type="button" class="btn btn-quiet btn-sm btn-square" aria-label={copy['Reset stroke']} title={copy['Reset stroke']} disabled={stroke===null} onclick={resetStroke}><RotateIcon /></button>
   </div>
  {/if}
 </div>
 {#if failed}<p class="specimen-alert" role="alert">{copy['Unable to load this icon. Please try again.']} <button type="button" class="btn btn-sm" onclick={load}>{copy.Retry}</button></p>{/if}
 <div class="specimen-sheets">
  <figure class="sheet specimen-plate">
   <div class="specimen-meta"><span>{name}</span><span>{[`${opticalSize} px`,...(corners.length>1?[cornerLabel(corner)]:[]),...(rendering==='brand-silhouette'?[]:[width.toFixed(2)])].join(' · ')}</span></div>
   <div class="specimen-stage">
    <svg class="specimen-grid" viewBox={`0 0 ${opticalSize} ${opticalSize}`} aria-hidden="true"><path d={cells} /><path class="specimen-axis" d={`M${opticalSize/2} 0V${opticalSize}M0 ${opticalSize/2}H${opticalSize}`} /></svg>
    <div class="specimen-drawing" data-icon-preview>{@html svg}</div>
    <span class="specimen-dimension" aria-hidden="true"><span>{opticalSize}</span></span>
   </div>
   <figcaption class="specimen-actual">
    <span>{copy['Actual size']} · {size} px</span>
    <span class="specimen-grounds" aria-hidden="true"><span class="specimen-ground">{@html svg}</span><span class="specimen-ground specimen-ground-ink">{@html svg}</span></span>
   </figcaption>
  </figure>
  <div class="specimen-side">
   <section class="sheet specimen-code" aria-label={copy.Code}>
    <div class="tabs tabs-sm" role="tablist" aria-label={copy['Code format']} tabindex="-1" bind:this={tabs} onkeydown={moveTab}>
     {#each formats as value}<button type="button" class="tabs-item" role="tab" id={`${uid}-tab-${value}`} aria-controls={`${uid}-code`} aria-selected={format===value} tabindex={format===value?0:-1} disabled={!ready} onclick={()=>chooseFormat(value)}>{formatLabels[value]}</button>{/each}
    </div>
    <div class="specimen-panel" role="tabpanel" id={`${uid}-code`} aria-labelledby={`${uid}-tab-${format}`}>
     <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
     <pre class="code-block" class:specimen-markup={format==='svg'} tabindex="0" bind:this={code} data-code><code>{@html paint(snippet)}</code></pre>
     <p class="specimen-install"><code>npm install {packageName}</code><a class="link" href={`${prefix}/guide/${format}`}>{formatLabels[format]} · {copy.Guide}</a></p>
    </div>
    <div class="specimen-actions">
     <a class="btn" href={svgDownload(file)} download={name+'.svg'}><DownloadIcon />{copy['Download SVG']}</a>
     <button type="button" class="btn btn-primary" disabled={!ready} onclick={copyCode}>{#if copied}<CheckIcon />{:else}<CopyIcon />{/if}{copy['Copy '+formatLabels[format]]}</button>
    </div>
    <p class="specimen-status" role="status">{message}</p>
   </section>
   <section class="sheet specimen-masters" aria-labelledby={`${uid}-masters`}>
    <h2 class="specimen-key" id={`${uid}-masters`}>{copy[corners.length>1?'Nine optical masters':'Native sizes']}</h2>
    <div class="specimen-matrix" class:specimen-matrix-single={corners.length===1}>
     {#each corners as style}
      {#if corners.length>1}<span class="specimen-row">{cornerLabel(style)}</span>{/if}
      {#each sizes as at}
       <button type="button" class="specimen-master" aria-label={corners.length>1?`${at} px · ${cornerLabel(style)}`:`${at} px`} aria-pressed={size===at&&corner===style} disabled={!ready} onclick={()=>{chooseSize(at);corner=style}}>{@render drawing(at,style)}<span class="specimen-size" aria-hidden="true">{at}</span></button>
      {/each}
     {/each}
    </div>
   </section>
  </div>
 </div>
</div>

<section class="specimen-section" aria-labelledby={`${uid}-context`}>
 <h2 class="heading heading-lg" id={`${uid}-context`}>{copy['In an interface']}</h2>
 <!-- Specimens, not controls: the drawing at the size each part of an interface uses, in the chosen corners and stroke. -->
 <div class="tray specimen-context" aria-hidden="true" inert>
  <div class="sheet specimen-use"><div class="specimen-use-stage"><button type="button" class="btn">{@render drawing(16,corner)}{label}</button><button type="button" class="btn btn-primary">{@render drawing(16,corner)}{label}</button></div><span class="specimen-value">16 px</span></div>
  <div class="sheet specimen-use"><div class="specimen-use-stage"><ul class="specimen-menu"><li><i></i><b style="width:46%"></b></li><li class="specimen-menu-current">{@render drawing(20,corner)}<span>{label}</span></li><li><i></i><b style="width:62%"></b></li></ul></div><span class="specimen-value">20 px</span></div>
  <div class="sheet specimen-use"><div class="specimen-use-stage"><ul class="specimen-bar"><li><i></i><b></b></li><li class="specimen-bar-current">{@render drawing(24,corner)}<span>{label}</span></li><li><i></i><b></b></li><li><i></i><b></b></li></ul></div><span class="specimen-value">24 px</span></div>
 </div>
</section>
