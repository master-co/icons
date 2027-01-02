import {line,n,path,weightDelta} from '../geometry.mjs';
import {enclosedDetails,knockout} from '../occlusion.mjs';
import {banknote,receiptPaper,smallDollar} from './commerce.mjs';
import {file,fileParts,plus,returnArrow,ring} from './core.mjs';
import {supportingHand} from '../atlas/body-shapes.mjs';
import {figure} from './shared.mjs';

function payment(g,outgoing=false){
  // A square cap on the rising wing projects past both axes. Draw it
  // farther inside the note as the stroke grows.
  const sharp=outgoing && g.corner==='sharp';
  const f=figure(g), x=sharp?19.5-weightDelta(g)*.75:19.7;
  const tip=11.25, wing=g.v(3,2.95,2.9)-(sharp ? .2 : 0);
  const head=outgoing?3.2:tip, shoulder=outgoing?head+wing:head-wing;
  const arrow=f.arrow([f.line(x,3.2,x,tip)],[[x-wing,shoulder],[x,head],[x+wing,shoulder]]);
  return knockout(banknote(g,{transaction:true}),arrow,g);
}

function returnOn(g,background,{x,y,bend,radius,tail,wing}){
  const f=figure(g),{u}=f;
  const arrow=returnArrow(g,{
    x:u(x),y:u(y),bend:u(bend),radius:u(radius),tail:u(tail),wing:u(wing),
  });
  // The background must also clear the inside of the hairpin.
  const counter=f.path(`M${tail} ${y}H${bend}a${radius} ${radius} 0 0 1 0 ${2*radius}H${tail}Z`);
  return knockout(background,arrow,g,{silhouettes:[counter]});
}

function refundMoney(g){
  return returnOn(g,banknote(g,{transaction:true}),{
    x:g.v(13.9,13.7,13.6),y:16.65,bend:19,radius:2.65,tail:15.5,wing:2.65,
  });
}

function recalledFile(g){
  return returnOn(g,file(g),{x:2.5,y:15.75,bend:9,radius:2.85,tail:4.5,wing:2.8});
}

function partialProgress(g){
  const {cx,cy,r}=ring(g)[1];
  const point=degrees=>{
    const a=degrees*Math.PI/180;
    return `${n(cx+r*Math.cos(a))} ${n(cy+r*Math.sin(a))}`;
  };
  const arc=(a,b)=>path(`M${point(a)}A${r} ${r} 0 0 1 ${point(b)}`);
  // The right half stays continuous. Three short arcs on the other side
  // keep the mark legible without colour, a numeric value or animation.
  const half=g.v(10,11,12)-weightDelta(g)*2;
  return [arc(-90,90),...[130,180,230].map(a=>arc(a-half,a+half))];
}

function pdf(g){
  const f=figure(g);
  const {shell,fold,header}=fileParts(g,{captionTop:f.u(11.6)});
  const [, ...seam]=enclosedDetails(shell,[fold],g);
  // Open counters and some extra sidebearing are more important here than
  // a uniform letter stroke. Cap the ink independently of the page weight.
  const letters=[
    f.path('M4.25 21V15H6.15C9.2 15 9.2 18.5 6.15 18.5H4.25'),
    f.path('M10.55 15H11.7C15.4 15 15.4 21 11.7 21H10.55Z'),
    f.path('M20.2 15H16.9V21M16.9 18H19.6'),
  ];
  const width=Math.min(g.stroke*.88,g.v(.92,1.12,1.34));
  for(const [,attrs] of letters)attrs['stroke-width']=width;
  return [header,...seam,...letters];
}

function spreadsheet(g){
  const {shell,fold,left,right,bottom}=fileParts(g);
  const top=g.v(7.1,8.75,10.75)+weightDelta(g)*.8;
  const mid=(top+bottom)/2, column=g.v(7.5,9.5,11.5);
  const rules=[line(left,top,right,top),line(left,mid,right,mid),line(column,top,column,bottom)];
  for(const [,attrs] of rules)attrs['stroke-width']=g.stroke*.76;
  return enclosedDetails(shell,[fold,...rules],g);
}

export const businessDrawings={
  'banknote-in':payment,
  'banknote-out':g=>payment(g,true),
  'hand-coins':g=>{
    const {path:p,line:l,rect:r,circle}=figure(g);
    // Center the wrist and the curved fingertip together. Move the
    // masked groups intact so the heaviest stroke also clears the right edge.
    const hand=supportingHand({g,p,l,r});
    for(const [tag,attrs] of hand)if(tag!=='defs')attrs.transform=`translate(${n(-g.s/48)} 0)`;
    // Center the smaller coin on (4,3) at 16 px. Lift the larger coin
    // clear of the thumb as the stroke grows.
    return [...hand,circle(15,5.8-weightDelta(g),2.7),circle(6,4.5,2.4)];
  },
  'file-dollar':g=>[...file(g),...smallDollar(g,12,14.25,g.v(.9,.88,.87))],
  'receipt-plus':g=>{
    // Align the top edge with the crossbar so no sliver of paper
    // survives above the knockout. Keep the torn edge in place.
    const f=figure(g),top=5.25;
    const badge=plus(g,{x:g.v(12.5,15.5,18.5),y:f.u(top),half:g.v(2,2.5,3)});
    return knockout([receiptPaper(g,top),f.line(9.25,9.75,13,9.75),f.line(9.25,14.25,14.75,14.25)],badge,g);
  },
  'banknote-refund':refundMoney,
  'circle-partial':partialProgress,
  'file-undo':recalledFile,
  'file-pdf':pdf,
  'file-spreadsheet':spreadsheet,
};
