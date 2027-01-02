"use client";
import {useState,type FormEvent} from "react";
import Link from "next/link";
import {CATALOG_WORKS,catalogKey} from "@/data/catalog";
import {useMuseumResults,type Filter} from "./useMuseumResults";
import styles from "./CatalogBrowser.module.css";

export function CatalogBrowser(){
 const [draft,setDraft]=useState(""),[query,setQuery]=useState(""),[page,setPage]=useState(1),[provider,setProvider]=useState<Filter>("all");
 const [revision,setRevision]=useState(0);
 const {data,loading}=useMuseumResults(query,page,provider,true,revision);
 const submit=(e:FormEvent)=>{e.preventDefault();setPage(1);setQuery(draft.trim().slice(0,80));setRevision(r=>r+1);};
 return <section aria-label="Explorar obras" className={styles.browser}>
  <form onSubmit={submit} className={styles.form} role="search">
   <label className={styles.searchLabel}>Buscar por obra, artista o tema
    <input type="search" value={draft} maxLength={80} onChange={e=>setDraft(e.target.value)} placeholder="Monet, cielo, flores…" />
   </label>
   <label className={styles.museumLabel}>Museo
    <select value={provider} onChange={e=>{setPage(1);setProvider(e.target.value as Filter);}}>
     <option value="all">Todos</option><option value="met">The Met</option><option value="cleveland">Cleveland Museum of Art</option>
    </select>
   </label>
   <button type="submit">Buscar</button>
  </form>
  <div className={styles.resultsHeader} aria-live="polite">
   <p>{loading?"Consultando museos…":query?data.source==="museum"?"Resultados de los museos":"Selección local verificada":CATALOG_WORKS.length+" obras verificadas en FRAME"}</p>
   <p>Página {page} · {data.works.length} obras</p>
  </div>
  {data.unavailable.length>0&&!loading&&<p role="status" className={styles.notice}>No se pudieron recuperar todas las obras de una fuente. {data.source==="local"?"Mostramos la colección local.":"Mostramos las obras de la fuente disponible."}</p>}
  {!loading&&data.works.length===0&&<div className={styles.empty}><h2>Sin coincidencias en esta página.</h2><p>Prueba otro tema o artista{data.hasMore?" o explora la siguiente página":""}.</p></div>}
  <ul className={styles.grid} aria-busy={loading}>
   {data.works.map(work=><li key={catalogKey(work)} className={styles.work}>
    <div className={styles.picture}><img src={work.image} width={work.imageWidth} height={work.imageHeight} loading="lazy" decoding="async" alt={work.title+" — "+work.artist}/></div>
    <div className={styles.cardBody}><p className={styles.museum}>{work.museum}</p><h2>{work.title}</h2><p>{work.artist} · {work.date}</p><p className={styles.meta}>{work.medium} · {work.dimensions}</p><p className={styles.meta}>{work.creditLine}</p><div className={styles.links}><a href={work.source} target="_blank" rel="noopener noreferrer">Ficha del museo ↗</a><span>CC0 · {work.accessionNumber}</span></div></div>
   </li>)}
  </ul>
  <nav className={styles.pagination} aria-label="Paginación del catálogo">
   <button type="button" disabled={page===1||loading} onClick={()=>setPage(p=>p-1)}>← Anterior</button>
   {query&&<Link href={"/?q="+encodeURIComponent(query)}>Explorar esta búsqueda en 3D</Link>}
   <button type="button" disabled={!data.hasMore||loading||page>=20} onClick={()=>setPage(p=>p+1)}>Siguiente →</button>
  </nav>
 </section>;
}
