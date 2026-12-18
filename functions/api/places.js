// Cloudflare Pages secret. Do not send the key or upstream errors to the client.
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export function onRequestGet({env}){
  return json({enabled:Boolean(env.GOOGLE_MAPS_DEMO_KEY)});
}
export async function onRequestPost({request,env}){
  if(!env.GOOGLE_MAPS_DEMO_KEY)return json({},503);
  if(request.headers.get('Origin')!==new URL(request.url).origin ||
    request.headers.get('Content-Type')!=='application/json' ||
    Number(request.headers.get('Content-Length'))>2048)return json({},403);
  const body=await request.json().catch(()=>null);
  const {input,id}=body||{};
  const headers={'X-Goog-Api-Key':env.GOOGLE_MAPS_DEMO_KEY,'Content-Type':'application/json'};
  const base='https://places.googleapis.com/v1/places';
  try{
    if(typeof input==='string'&&input.length>=3&&input.length<=160){
      headers['X-Goog-FieldMask']='suggestions.placePrediction.placeId,suggestions.placePrediction.text.text';
      const response=await fetch(base+':autocomplete',{method:'POST',headers,body:JSON.stringify({
        input,languageCode:'ru',includedRegionCodes:['by'],
        locationBias:{circle:{center:{latitude:53.9,longitude:30.32},radius:50000}}
      })});
      if(!response.ok)return json({},503);
      const data=await response.json();
      return json({items:(data.suggestions||[]).flatMap(({placePrediction:p})=>
        p?.placeId&&p.text?.text?[{id:p.placeId,label:p.text.text}]:[])});
    }
    if(typeof id!=='string'||!/^[-_a-zA-Z0-9]{5,512}$/.test(id))return json({},400);
    headers['X-Goog-FieldMask']='addressComponents,location';
    const response=await fetch(base+'/'+id+'?languageCode=ru',{headers});
    if(!response.ok)return json({},503);
    const {addressComponents:parts,location}=await response.json();
    const part=type=>parts?.find(p=>p.types.includes(type));
    if(!Number.isFinite(location?.longitude)||!Number.isFinite(location?.latitude))return json({},422);
    return json({coords:[location.longitude,location.latitude],place:{
      countrycode:part('country')?.shortText,state:part('administrative_area_level_1')?.longText,
      city:part('locality')?.longText,housenumber:part('street_number')?.longText,google:true
    }});
  }catch{return json({},503)}
}
