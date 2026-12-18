// Older builds may still call this URL. Address lookup now runs on the device.
export function onRequest(){
  return new Response(null,{status:410});
}
