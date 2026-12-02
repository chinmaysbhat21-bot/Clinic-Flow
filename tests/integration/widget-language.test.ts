import { test } from 'node:test';
import assert from 'node:assert/strict';
import { translationRows,translateText,resolveLanguage } from '../../apps/widget/src/services/translations.js';
import { demoDiagnosticCatalog } from '../../apps/api/src/demo-diagnostics.js';

test('widget translations cover all keys in Kannada and Hindi and preserve placeholder contracts',()=>{
 const keys=new Set<string>();
 for(const [en,kn,hi] of translationRows){
  assert.ok(!keys.has(en),'Duplicate English translation key: '+en);keys.add(en);
  const placeholders=(text:string)=>[...text.matchAll(/\{(\w+)\}/g)].map(match=>match[1]).sort();
  for(const translated of [kn,hi]){assert.ok(translated.trim().length>0,en);assert.deepEqual(placeholders(translated),placeholders(en),en);}
 }
});
test('widget localization preserves exact payable amounts, counts and clinic identifiers',()=>{
 for(const language of ['kn','hi'] as const){
  const payment=translateText('Pay {amount} with Razorpay',language,{amount:'₹1,000'});
  assert.ok(payment.includes('₹1,000'));assert.ok(payment.includes('Razorpay'));assert.ok(!payment.includes('{amount}'));
  const count=translateText('Showing {count} of {total} tests',language,{count:3,total:11});assert.ok(count.includes('3'));assert.ok(count.includes('11'));
  const consent=translateText('I agree to share my details with {clinic} to manage this appointment.',language,{clinic:'Lotus Clinic'});assert.ok(consent.includes('Lotus Clinic'));
 }
});
test('formatted status messages translate and unknown clinic data remains unchanged',()=>{
 assert.notEqual(translateText('Code expires in 180 seconds.','hi'),'Code expires in 180 seconds.');
 assert.ok(translateText('Welcome to Lotus Clinic','kn').includes('Lotus Clinic'));
 for(const value of ['DEMO-EMAIL-001','order_external_123','Dr Meera','A patient statement with no translation']){
  assert.equal(translateText(value,'hi'),value);assert.equal(translateText(value,'kn'),value);
 }
 assert.equal(translateText('  Cart  ','en'),'  Cart  ');
});
test('all eleven curated diagnostic descriptions and preparation instructions have translations',()=>{
 for(const item of demoDiagnosticCatalog)for(const language of ['kn','hi'] as const){
  assert.notEqual(translateText(item.name,language),item.name,item.name);
  assert.notEqual(translateText(item.description,language),item.description,item.name);
  assert.notEqual(translateText(item.preparation,language),item.preparation,item.name);
 }
});
test('language selection accepts only supported values and prefers an explicit URL selection',()=>{
 assert.equal(resolveLanguage('kn','hi'),'kn');assert.equal(resolveLanguage(null,'hi'),'hi');
 assert.equal(resolveLanguage(null,null),'en');assert.equal(resolveLanguage('unsupported','kn'),'en');assert.equal(resolveLanguage(null,'invalid'),'en');
});
