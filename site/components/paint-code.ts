const escape=(text:string)=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
/** Colors a sample: comments, strings, keywords, tags and attribute names, in that order of precedence. */
export const paint=(code:string)=>{
 const token=/(\/\/.*$)|('[^']*'|"[^"]*")|\b(import|from)\b|(<\/?[A-Za-z]\w*|\/?>)|([:\w-]+)(?==)/gm
 let html='',last=0
 for(const match of code.matchAll(token)){
  const kind=match[1]?'c':match[2]?'s':match[3]?'k':match[4]?'t':'a'
  html+=escape(code.slice(last,match.index))+`<span class="icons-code-${kind}">${escape(match[0])}</span>`
  last=match.index+match[0].length
 }
 return html+escape(code.slice(last))
}
