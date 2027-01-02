import { NextResponse } from "next/server";
import { searchMuseums, type MuseumFilter } from "@/lib/museumCatalog";
export const runtime="nodejs";
export async function GET(request:Request){
 const params=new URL(request.url).searchParams,q=(params.get("q")??"").trim(),filter=params.get("provider")??"all",pageRaw=params.get("page")??"1";
 if(q.length>80||!["all","met","cleveland"].includes(filter)||!/^([1-9]|1[0-9]|20)$/.test(pageRaw))return NextResponse.json({error:"Consulta, museo o página no válidos."},{status:400});
 const result=await searchMuseums(q,Number(pageRaw),filter as MuseumFilter);
 return NextResponse.json(result,{headers:{"Cache-Control":"private, max-age=60"}});
}
