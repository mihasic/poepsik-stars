import test from 'node:test'
import assert from 'node:assert/strict'
import {wardrobe,balance,equip} from './shop.js'
import {trophyPath} from './game.js'

test('skins require the full listed price and equip immediately',()=>{
 for(const [id,price] of [['silver',5000],['gold',20000]]){
  const start=wardrobe()
  assert.equal(equip(price-1,start,id),start)
  const bought=equip(price,start,id)
  assert.equal(balance(price,bought),0)
  assert.equal(bought.selected,id)
 }
})

test('saved purchases remain deducted from trophy rewards and switching is free',()=>{
 const earned=trophyPath(4000).coins
 const silver=equip(earned,wardrobe(),'silver')
 assert.equal(equip(earned,silver,'gold'),silver)
 const more=trophyPath(5000).coins
 const both=equip(more,silver,'gold')
 let loaded=wardrobe(JSON.parse(JSON.stringify(both)))
 assert.equal(loaded.selected,'gold')
 for(const id of ['standard','silver','gold']){
  loaded=equip(more,loaded,id)
  assert.equal(loaded.selected,id)
  assert.equal(balance(more,loaded),0)
 }
 assert.equal(balance(trophyPath(5100).coins,loaded),500)
})
