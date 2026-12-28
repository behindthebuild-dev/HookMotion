import {createCanvas} from '@napi-rs/canvas'
import assert from 'node:assert/strict'
import {gravity} from './gravity.mjs'

const ctx=createCanvas(1080,1920).getContext('2d')
const noop=()=>{}
const pose=frame=>gravity(ctx,frame,noop,noop,'white','red')
for(let frame=0;frame<240;frame++){
  const {x,y,radius}=pose(frame)
  const clearance=Math.hypot(x-540,y-1100)-140-62-radius
  assert.ok(clearance>=5.99, 'Head touches planet at frame '+frame)
  assert.ok(x>=190 && x<=890 && y>=540 && y<1500)
}
const a=pose(0)
const b=pose(240)
assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.001)
assert.equal(a.radius,b.radius)
assert.ok(Math.abs(Math.cos(a.angle)-Math.cos(b.angle))<.001)
