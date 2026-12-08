import {line,n,path,weightDelta} from '../geometry.mjs';
import {enclosedDetails,knockout} from '../occlusion.mjs';
import {banknote} from './commerce.mjs';
import {file,fileParts,returnArrow,ring} from './core.mjs';
import {figure} from './shared.mjs';

function receiveMoney(g){
  const f=figure(g), x=19.7, tip=11.25, wing=g.v(3,2.95,2.9);
  const arrow=f.arrow([f.line(x,3.2,x,tip)],[[x-wing,tip-wing],[x,tip],[x+wing,tip-wing]]);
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
  'banknote-in':receiveMoney,
  'banknote-refund':refundMoney,
  'circle-partial':partialProgress,
  'file-undo':recalledFile,
  'file-pdf':pdf,
  'file-spreadsheet':spreadsheet,
};
