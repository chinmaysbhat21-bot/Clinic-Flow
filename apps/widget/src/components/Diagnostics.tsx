import { LanguageSelect, useWidgetLanguage, translateNode, currentWidgetLanguage } from '../services/i18n'
import { languageLocale } from '../services/translations'
import { useEffect, useState } from 'react'
import { ShoppingBag, Check, Trash2, ArrowRight } from 'lucide-react'
import { clinicApi, type DiagnosticTest, type PatientContext } from '../services/api'
import './ClinicChat.css'

const price=(fee:number)=>new Intl.NumberFormat(languageLocale[currentWidgetLanguage()],{style:'currency',currency:'INR'}).format(fee/100)
export default function Diagnostics({ clinicId }: { clinicId: string }) {
 const {language,t}=useWidgetLanguage()
 const [tests,setTests]=useState<DiagnosticTest[]>([])
 const [clinic,setClinic]=useState('')
 const [context,setContext]=useState<PatientContext|null>(null)
 const [search,setSearch]=useState('')
 const [category,setCategory]=useState('')
 const [status,setStatus]=useState('Loading clinic diagnostic services…')
 const [selected,setSelected]=useState<string[]>(()=>{
  try{const saved:unknown=JSON.parse(sessionStorage.getItem('clinicflow:diagnostic-cart:'+clinicId)??'[]');return Array.isArray(saved)?saved.filter((id):id is string=>typeof id==='string').slice(0,10):[]}catch{return []}
 })
 useEffect(()=>{try{sessionStorage.setItem('clinicflow:diagnostic-cart:'+clinicId,JSON.stringify(selected))}catch{/* Cart remains usable when browser storage is disabled. */}},[clinicId,selected])
 const [cartOpen,setCartOpen]=useState(new URLSearchParams(window.location.search).get('cart')==='open')
 const [checking,setChecking]=useState(false)
 const [error,setError]=useState('')
 useEffect(()=>{
  const abort=new AbortController()
  clinicApi.createSession(clinicId,abort.signal).then(async session=>{
   const [config,items]=await Promise.all([clinicApi.getClinic(clinicId,session,abort.signal),clinicApi.getDiagnostics(session,abort.signal)])
   if(abort.signal.aborted)return
   setContext(session);setClinic(config.name);setTests(items);setStatus('')
  }).catch(()=>{if(!abort.signal.aborted)setStatus('Could not load diagnostic services. Refresh to retry.')})
  return ()=>abort.abort()
 },[clinicId])
 const cart=tests.filter(test=>selected.includes(test.id))
 const total=cart.reduce((sum,test)=>sum+test.fee,0)
 const incompatible=cart.some(test=>test.resourceId!==cart[0]?.resourceId)
 const filtered=tests.filter(test=>(!category||test.category===category)&&[test.name,test.abbreviation,test.category,t(test.name),t(test.category)].join(' ').toLowerCase().includes(search.toLowerCase()))
 const remove=(id:string)=>{setSelected(items=>items.filter(item=>item!==id));setError('')}
 async function checkout(){
  if(!context||!cart.length||checking)return
  setChecking(true);setError('')
  try{
   const verified=await clinicApi.createDiagnosticCart(context,cart.map(test=>test.id))
   if(verified.fee!==total)throw new Error('Test prices changed. Refresh the catalog and review your cart before continuing.')
   window.location.assign('/embed.html?'+new URLSearchParams({clinicId,mode:'page',cartId:verified.id,resourceId:verified.resourceId}))
  }catch(cause){setError(cause instanceof Error?cause.message:'Could not prepare collection booking. Please retry.');setChecking(false)}
 }
 return translateNode(<main lang={language} className="diagnostic-page">
  <div className="diagnostic-toolbar"><a href={'/embed.html?'+new URLSearchParams({clinicId,mode:'chat'})}>Back to assistant</a><LanguageSelect/><button type="button" className="diagnostic-cart-toggle" aria-expanded={cartOpen} aria-controls="diagnostic-cart" onClick={()=>setCartOpen(value=>!value)}><ShoppingBag size={20} strokeWidth={1.5} aria-hidden="true"/> Cart <span className="diagnostic-cart-count">{cart.length}</span></button></div>
  <header><small>{clinic}</small><h1>Diagnostic Services</h1><p>Add your tests to the cart, review the total, then book one sample collection slot and continue to secure verification and payment.</p></header>
  <p role="status">{status}</p>
  {cartOpen?<section id="diagnostic-cart" className="diagnostic-cart" aria-label="Your diagnostic cart"><h2>Your tests</h2>{cart.length?<><ul>{cart.map(test=><li key={test.id}><div><strong>{test.name}</strong>{test.preparation&&<p className="diagnostic-preparation">{test.preparation}</p>}</div><span>{price(test.fee)}</span><button type="button" aria-label={t('Remove {test}',{test:t(test.name)})} onClick={()=>remove(test.id)} disabled={checking}><Trash2 size={18} strokeWidth={1.5} aria-hidden="true"/></button></li>)}</ul><div className="diagnostic-total"><strong>{t('Total ({count} tests)',{count:cart.length})}</strong><strong>{price(total)}</strong></div><p>One sample collection booking. OTP verification is required before payment.</p>{incompatible&&<p role="alert">These tests use different resources. Please remove tests that need a separate collection booking.</p>}{error&&<p role="alert">{error}</p>}<button className="diagnostic-book" type="button" disabled={checking||incompatible||!context} onClick={()=>void checkout()}>{checking?'Checking tests and prices…':'Book sample collection slot'} <ArrowRight size={18} strokeWidth={1.5} aria-hidden="true"/></button></>:<p>Your cart is empty. Add a test to get started.</p>}<button className="diagnostic-continue" type="button" disabled={checking} onClick={()=>setCartOpen(false)}>Continue adding tests</button></section>:<><div className="diagnostic-filters"><label>Search tests<input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Test name or abbreviation"/></label><label>Category<select value={category} onChange={event=>setCategory(event.target.value)}><option value="">All categories</option>{[...new Set(tests.map(test=>test.category))].map(item=><option key={item} value={item}>{item}</option>)}</select></label></div>{!status&&<p role="status">{t('Showing {count} of {total} tests',{count:filtered.length,total:tests.length})}{filtered.length>3?' — '+t('Scroll to view more'):''}.</p>}<div className="diagnostic-grid">{filtered.map(test=><article key={test.id}><small>{test.category}</small><h2>{test.name}</h2><p>{test.description}</p><strong>{price(test.fee)}</strong><p>{test.duration} minutes · Demonstration pricing</p>{test.preparation&&<p className="diagnostic-preparation">{test.preparation}</p>}{test.bookable&&!test.referralRequired?<button type="button" className="diagnostic-book" disabled={selected.includes(test.id)||cart.length>=10} onClick={()=>setSelected(items=>items.includes(test.id)?items:[...items,test.id])}>{selected.includes(test.id)&&<Check size={18} strokeWidth={1.5} aria-hidden="true"/>} {selected.includes(test.id)?'Added to cart':'Add to cart'}</button>:<p>Clinic approval required before booking.</p>}</article>)}</div>{cart.length>=10&&<p>Maximum 10 tests per collection booking.</p>}{!status&&!filtered.length&&<p>No tests match your search.</p>}</>}
 </main>,language)
}
