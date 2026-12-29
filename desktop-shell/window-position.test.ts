import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {dragPosition} from './window-position';
const start={x:100,y:100,bounds:{x:-800,y:200}};
test('drag keeps negative display coordinates and rounds fractional pointer positions',()=>{
 assert.deepEqual(dragPosition(start,120.4,130.7),{x:-780,y:231});
});
test('invalid native coordinates are rejected before Electron conversion',()=>{
 for(const value of [NaN,Infinity,-Infinity,Number.MAX_VALUE,2147483648+10000,-2147483649-10000]){
  assert.equal(dragPosition(start,120,value),null);
  assert.equal(dragPosition(start,value-1000,120),null);
 }
 assert.equal(dragPosition({x:-Number.MAX_VALUE,y:0,bounds:{x:0,y:0}},Number.MAX_VALUE,0),null);
});
