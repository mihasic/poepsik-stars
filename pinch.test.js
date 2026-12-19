import test from 'node:test'
import assert from 'node:assert/strict'
import {guardPinch} from './pinch.js'

test('pinching during play cancels zoom without swallowing input',()=>{
 const target=new EventTarget()
 let playing=true,moves=0
 guardPinch(target,()=>playing)
 target.addEventListener('touchmove',()=>moves++)
 function prevented(type,data={}){
  const event=Object.assign(new Event(type,{cancelable:true}),data)
  target.dispatchEvent(event)
  return event.defaultPrevented
 }
 for(const type of ['touchstart','touchmove']){
  assert.equal(prevented(type,{touches:[{}]}),false)
  assert.equal(prevented(type,{touches:[{},{}]}),true)
 }
 assert.equal(moves,2)
 assert.equal(prevented('pointermove'),false)
 assert.equal(prevented('wheel'),false)
 assert.equal(prevented('wheel',{ctrlKey:true}),true)
 assert.equal(prevented('gesturestart'),true)
 assert.equal(prevented('gesturechange'),true)
 playing=false
 assert.equal(prevented('gesturestart'),false)
 assert.equal(prevented('touchmove',{touches:[{},{}]}),false)
 assert.equal(prevented('wheel',{ctrlKey:true}),false)
})
