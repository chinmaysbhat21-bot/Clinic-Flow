export type VoiceInfo = { lang:string; localService:boolean };
type VoiceSource<T extends VoiceInfo> = {
 getVoices:()=>T[];
 addEventListener:(type:string,listener:EventListener)=>void;
 removeEventListener:(type:string,listener:EventListener)=>void;
};

// Voice lists can arrive asynchronously. Never select a remote voice without consent.
export function waitForVoice<T extends VoiceInfo>(source:VoiceSource<T>,language:string,onlineAllowed:boolean,timeoutMs=1500):Promise<T|undefined>{
 const pick=()=>{
  const available=source.getVoices().filter(voice=>(onlineAllowed||voice.localService)&&voice.lang.toLowerCase().replace('_','-').split('-')[0]===language);
  return available.find(voice=>voice.lang.toLowerCase()===language+'-in')??available[0];
 };
 const ready=pick();if(ready)return Promise.resolve(ready);
 return new Promise(resolve=>{
  let settled=false;
  const finish=(voice:T|undefined)=>{if(settled)return;settled=true;clearTimeout(timer);source.removeEventListener('voiceschanged',changed);resolve(voice);};
  const changed:EventListener=()=>{const voice=pick();if(voice)finish(voice);};
  const timer=setTimeout(()=>finish(pick()),timeoutMs);
  source.addEventListener('voiceschanged',changed);
  changed(new Event('voiceschanged'));
 });
}
export type RecognitionResultEvent={resultIndex?:number;results:ArrayLike<{isFinal?:boolean;[index:number]:{transcript:string}}>};
// Ignore interim, empty and duplicate events so one utterance sends one message.
export function finalSpeechResult(submit:(text:string)=>void){
 let sent=false;
 return (event:RecognitionResultEvent)=>{
  if(sent)return;
  for(let i=event.resultIndex??0;i<event.results.length;i++){
   const result=event.results[i];if(result.isFinal===false)continue;
   const text=result[0]?.transcript?.trim();if(!text)continue;
   sent=true;submit(text.slice(0,4000));return;
  }
 };
}
