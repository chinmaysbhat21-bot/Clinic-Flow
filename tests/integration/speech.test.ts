import { test } from 'node:test';
import assert from 'node:assert/strict';
import { waitForVoice, finalSpeechResult } from '../../apps/widget/src/services/speech.js';

class Voices extends EventTarget {
 voices:Array<{lang:string;localService:boolean;name:string}>=[];
 getVoices(){return this.voices;}
}

test('spoken replies wait for browser voices to load and prefer the requested Indian locale',async()=>{
 const source=new Voices();
 const waiting=waitForVoice(source,'en',false,100);
 source.voices=[{lang:'en-US',localService:true,name:'US'},{lang:'en-IN',localService:true,name:'India'}];
 source.dispatchEvent(new Event('voiceschanged'));
 assert.equal((await waiting)?.name,'India');
});
test('voice selection never uses a remote voice without consent',async()=>{
 const source=new Voices();source.voices=[{lang:'hi-IN',localService:false,name:'Online Hindi'}];
 assert.equal(await waitForVoice(source,'hi',false,1),undefined);
 assert.equal((await waitForVoice(source,'hi',true,1))?.name,'Online Hindi');
});
test('voice selection waits for a matching language and never substitutes the wrong one',async()=>{
 const source=new Voices();source.voices=[{lang:'en-US',localService:true,name:'English'}];
 const waiting=waitForVoice(source,'kn',false,100);
 source.dispatchEvent(new Event('voiceschanged'));
 source.voices.push({lang:'kn-IN',localService:true,name:'Kannada'});
 source.dispatchEvent(new Event('voiceschanged'));
 assert.equal((await waiting)?.name,'Kannada');
 assert.equal(await waitForVoice(source,'hi',false,1),undefined);
});
test('one spoken utterance submits one final message despite interim and duplicate events',()=>{
 const sent:string[]=[];const receive=finalSpeechResult(text=>sent.push(text));
 receive({results:[{isFinal:false,0:{transcript:'interim'}}]});
 receive({resultIndex:1,results:[{isFinal:false,0:{transcript:'ignored'}},{isFinal:true,0:{transcript:'  appointment  '}}]});
 receive({results:[{isFinal:true,0:{transcript:'appointment'}}]});
 assert.deepEqual(sent,['appointment']);
});
test('empty recognition results do not submit and long utterances respect the API limit',()=>{
 const sent:string[]=[];const receive=finalSpeechResult(text=>sent.push(text));
 receive({results:[]});receive({results:[{isFinal:true,0:{transcript:'   '}}]});
 assert.equal(sent.length,0);
 receive({results:[{isFinal:true,0:{transcript:'x'.repeat(5000)}}]});
 assert.equal(sent.length,1);assert.equal(sent[0].length,4000);
});
