export const prices={standard:0,silver:5000,gold:20000}

export function wardrobe(saved={}){
 const owned=Object.keys(prices).filter(id=>id==='standard'||saved?.owned?.includes?.(id))
 return {owned,selected:owned.includes(saved?.selected)?saved.selected:'standard'}
}

export function balance(earned,items){
 return earned-items.owned.reduce((sum,id)=>sum+prices[id],0)
}

export function equip(earned,items,id){
 if(!Object.hasOwn(prices,id))return items
 if(items.owned.includes(id))return {...items,selected:id}
 if(balance(earned,items)<prices[id])return items
 return {owned:[...items.owned,id],selected:id}
}
