// Electron setPosition requires signed 32-bit coordinates, not just finite numbers.
export function dragPosition(start:{x:number;y:number;bounds:{x:number;y:number}},x:number,y:number){
 const nextX=Math.round(start.bounds.x+x-start.x),nextY=Math.round(start.bounds.y+y-start.y);
 if(![nextX,nextY].every(value=>Number.isInteger(value)&&value>=-2147483648&&value<=2147483647))return null;
 return {x:nextX,y:nextY};
}
