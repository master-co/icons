import {atlas} from '../atlas/index.mjs';
import {contour,line,weightDelta} from '../geometry.mjs';
import {joinedArrow} from '../occlusion.mjs';
import {circleStates} from './circle-states.mjs';
import {coreDrawings,cross} from './core.mjs';

function shareFromBox(g){
  const {c,s,v}=g,side=v(3,3.75,4.5),top=v(6.5,8,9.5)+weightDelta(g)*.65,bottom=v(14,17.5,21);
  const opening=v(2.25,2.75,3.25)+weightDelta(g)*.85;
  const box=contour([[c-opening,top],[side,top],[side,bottom],[s-side,bottom],[s-side,top],[c+opening,top]],g.r);
  const tip=v(1.75,2.25,2.75),wing=v(2.25,2.8,3.5)-weightDelta(g)*.25;
  const points=[[c-wing,tip+wing],[c,tip],[c+wing,tip+wing]];
  const shaft=line(c,tip,c,v(10.25,12.75,15));
  return [box,...joinedArrow([shaft],contour(points,g.tip),points,g)];
}

export const interfaceDrawings={
  'search-x':g=>{
    const lens=coreDrawings.search(g),{cx,cy}=lens[0][1];
    return [...lens,...cross(g,{x:cx,y:cy,half:g.v(1.4,1.8,2.25)})];
  },
  'octagon-alert':g=>[...atlas.octagon(g),...circleStates['alert-circle'](g).slice(1)],
  'square-arrow-up':shareFromBox,
};
