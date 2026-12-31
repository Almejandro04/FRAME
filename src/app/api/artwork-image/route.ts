import { NextResponse } from "next/server";
import { isLiveProvider, validMuseumId, readArtworkImage } from "@/lib/museumCatalog";
export const runtime="nodejs";
export async function GET(request:Request){
 const params=new URL(request.url).searchParams,provider=params.get("provider")??"",id=params.get("id")??"";
 if(!isLiveProvider(provider)||!validMuseumId(id))return NextResponse.json({error:"Obra no válida."},{status:400});
 try{const bytes=await readArtworkImage(provider,id);if(!bytes)return NextResponse.json({error:"Imagen no disponible."},{status:404});
 return new Response(new Uint8Array(bytes),{headers:{"Content-Type":"image/jpeg","Cache-Control":"public, max-age=3600","X-Content-Type-Options":"nosniff"}});
 }catch{return NextResponse.json({error:"No se pudo recuperar la imagen."},{status:502});}
}
