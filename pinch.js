// Keep the two sticks on Pointer Events. Cancel only browser zoom defaults.
export function guardPinch(target,isPlaying){
 const options={capture:true,passive:false}
 function preventZoom(event){
  if(!event.cancelable||!isPlaying())return
  if(event.type==='wheel'&&!event.ctrlKey)return
  if(event.touches&&event.touches.length<2)return
  event.preventDefault()
 }
 // WebKit can start a gesture independently of the touch event stream.
 for(const type of ['gesturestart','gesturechange','touchstart','touchmove','wheel']){
  target.addEventListener(type,preventZoom,options)
 }
}
