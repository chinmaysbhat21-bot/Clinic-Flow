import { cloneElement, isValidElement, useEffect, useSyncExternalStore, type ReactNode, type ReactElement } from 'react';
import { supportedLanguages, resolveLanguage, translateText, type WidgetLanguage } from './translations';
const preferenceKey='clinicflow:language';
export function initialLanguage():WidgetLanguage{
 if(typeof window==='undefined')return 'en';
 const query=new URLSearchParams(window.location.search).get('lang');
 let stored:string|null=null;try{stored=localStorage.getItem(preferenceKey)}catch{/* Storage may be disabled. */}
 return resolveLanguage(query,stored);
}
let activeLanguage=initialLanguage();
const listeners=new Set<()=>void>();
export const currentWidgetLanguage=()=>activeLanguage;
export function setWidgetLanguage(value:WidgetLanguage){
 if(!supportedLanguages.includes(value))return;
 activeLanguage=value;try{localStorage.setItem(preferenceKey,value)}catch{/* Keep the current-page preference. */}
 for(const listener of listeners)listener();
}
function subscribe(listener:()=>void){
 listeners.add(listener);
 const storage=(event:StorageEvent)=>{if(event.key===preferenceKey){const value=event.newValue;if(supportedLanguages.includes(value as WidgetLanguage)){activeLanguage=value as WidgetLanguage;listener()}}};
 window.addEventListener('storage',storage);
 return ()=>{listeners.delete(listener);window.removeEventListener('storage',storage)};
}
export function useWidgetLanguage(){
 const language=useSyncExternalStore(subscribe,currentWidgetLanguage,()=> 'en' as WidgetLanguage);
 useEffect(()=>{document.documentElement.lang=language;try{localStorage.setItem(preferenceKey,language)}catch{/* Current-page selection still works. */}},[language]);
 return {language,setLanguage:setWidgetLanguage,t:(text:string,values:Record<string,string|number>={})=>translateText(text,language,values)};
}
export function LanguageSelect({disabled=false}:{disabled?:boolean}){
 const {language,setLanguage,t}=useWidgetLanguage();
 return <label className="widget-language"><span className="sr-only">{t('Language')}</span><select aria-label={t('Language')} value={language} disabled={disabled} onChange={event=>setLanguage(event.target.value as WidgetLanguage)}><option value="en">English</option><option value="kn">ಕನ್ನಡ</option><option value="hi">हिन्दी</option></select></label>;
}
// Translate the widget-owned presentation tree only. IDs, field values, handlers,
// clinic records without a curated translation and verbatim patient messages stay intact.
export function translateNode(node:ReactNode,language:WidgetLanguage):ReactNode{
 if(typeof node==='string')return translateText(node,language);
 if(Array.isArray(node))return node.map(child=>translateNode(child,language));
 if(!isValidElement(node))return node;
 const element=node as ReactElement<Record<string,unknown>>;
 if(element.props['data-no-translate'])return element;
 const attributes:Record<string,unknown>={};
 for(const key of ['aria-label','title','placeholder'])if(typeof element.props[key]==='string')attributes[key]=translateText(element.props[key] as string,language);
 return 'children' in element.props?cloneElement(element,attributes,translateNode(element.props.children as ReactNode,language)):cloneElement(element,attributes);
}
