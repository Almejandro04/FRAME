"use client";
import { useEffect,useMemo,useState } from "react";
import { searchCatalog, SEARCH_PAGE_SIZE } from "@/data/catalog";
import type { Artwork } from "@/data/works";

export type Filter="all"|"met"|"cleveland";
export type SearchData={works:Artwork[];page:number;hasMore:boolean;source:"museum"|"local";unavailable:readonly string[]};
export function useMuseumResults(query:string,page:number,provider:Filter="all",enabled=true,revision=0){
 const q=query.trim(),key=JSON.stringify([q,page,provider,revision]);
 const fallback=useMemo<SearchData>(()=>{const list=searchCatalog(q,provider);return {
  works:list.slice((page-1)*SEARCH_PAGE_SIZE,page*SEARCH_PAGE_SIZE),page,
  hasMore:list.length>page*SEARCH_PAGE_SIZE,source:"local",unavailable:[]
 };},[q,page,provider]);
 const [settled,setSettled]=useState<{key:string;data:SearchData}|null>(null);
 const shouldFetch=enabled&&Boolean(q);
 const settledData=settled?.key===key?settled.data:null;
 useEffect(()=>{
  if(!shouldFetch)return;
  const abort=new AbortController();
  const search=new URLSearchParams({q,page:String(page),provider});
  fetch("/api/catalog?"+search,{signal:abort.signal}).then(async response=>{
   if(!response.ok)throw Error("Search failed");const data=await response.json() as SearchData;
   if(!Array.isArray(data.works))throw Error("Invalid results");
   if(!abort.signal.aborted)setSettled({key,data});
  }).catch(()=>{if(!abort.signal.aborted)setSettled({key,data:{...fallback,unavailable:[provider==="all"?"museos":provider]}});});
  return()=>abort.abort();
 },[shouldFetch,key,q,page,provider,fallback]);
 return {data:shouldFetch?settledData??fallback:fallback,loading:shouldFetch&&!settledData};
}
