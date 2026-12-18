const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function onRequestPost({request}){
  if(request.headers.get('Origin')!==new URL(request.url).origin ||
    request.headers.get('Content-Type')!=='application/json' ||
    Number(request.headers.get('Content-Length'))>2048)return json({},403);
  const {input}=(await request.json().catch(()=>null))||{};
  if(typeof input!=='string'||input.trim().length<3||input.length>160)return json({},400);
  const params=new URLSearchParams({q:input,limit:'10',bbox:'27.8,52.4,32.7,55.4'});
  try{
    const response=await fetch('https://photon.komoot.io/api/?'+params,{
      signal:AbortSignal.timeout(4500),cache:'no-store',
      headers:{'User-Agent':'MasterTutDemo/1.0 (+https://master-tut.pages.dev/)'}
    });
    if(!response.ok)return json({},503);
    const {features}=await response.json();
    return json({features:features.filter(f=>f.properties.countrycode==='BY'&&f.geometry.type==='Point')});
  }catch{return json({},503)}
}
