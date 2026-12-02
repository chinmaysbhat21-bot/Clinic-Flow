import type { DB } from './db.js';
import { transaction } from './db.js';

// Educational descriptions paraphrased from MedlinePlus. Prices and collection
// durations are demonstration values, not a real clinic tariff or report ETA.
export const demoDiagnosticCatalog=[
 {slug:'cbc',name:'Complete Blood Count',abbreviation:'CBC',category:'Hematology',fee:40000,description:'Counts red and white blood cells and platelets, and measures hemoglobin. It gives your clinician an overview of blood cell levels and oxygen-carrying capacity.',preparation:'Follow the clinic’s preparation instructions, especially if combined with other tests.',source:'complete-blood-count-cbc/'},
 {slug:'fasting-glucose',name:'Fasting Blood Sugar',abbreviation:'FBS',category:'Diabetes',fee:15000,description:'Measures the glucose in your blood after fasting. It provides a snapshot of blood sugar at the time the sample is collected.',preparation:'Fasting is required. Confirm the fasting period and permitted drinks with the clinic before collection.',source:'blood-glucose-test/'},
 {slug:'thyroid',name:'Thyroid Profile',abbreviation:'TFT',category:'Thyroid',fee:60000,description:'Measures thyroid-related hormones such as TSH, T3 and T4 to help your clinician assess thyroid function. Confirm the exact panel included with the clinic.',preparation:'Tell the clinic about medicines and supplements, including biotin. Do not stop them without clinical advice.',source:'https://medlineplus.gov/thyroidtests.html'},
 {slug:'hba1c',name:'Hemoglobin A1c',abbreviation:'HbA1c',category:'Diabetes',fee:50000,description:'Measures the proportion of hemoglobin with glucose attached. It reflects average blood sugar over approximately the previous two to three months.',preparation:'Fasting is usually not required for this test alone. Check instructions if booking other tests together.',source:'hemoglobin-a1c-hba1c-test/'},
 {slug:'lipid',name:'Lipid Profile',abbreviation:'Lipid panel',category:'Heart Health',fee:70000,description:'Measures blood fats including total cholesterol, HDL cholesterol, LDL cholesterol and triglycerides. Your clinician uses these values alongside other information to assess cardiovascular health.',preparation:'Fasting requirements vary. Follow the clinic’s instructions for the panel being collected.',source:'cholesterol-levels/'},
 {slug:'liver',name:'Liver Function Panel',abbreviation:'LFT',category:'Liver Health',fee:65000,description:'Measures several blood substances associated with the liver, such as enzymes, bilirubin and proteins. The panel helps your clinician assess liver health; included measurements may vary.',preparation:'Check fasting instructions and tell the clinic about your medicines and supplements.',source:'liver-function-tests/'},
 {slug:'creatinine',name:'Serum Creatinine',abbreviation:'Creatinine',category:'Kidney Health',fee:25000,description:'Measures creatinine, a waste product produced by muscle activity, in the blood. Your clinician uses it to help assess how well the kidneys filter waste.',preparation:'Ask the clinic whether any preparation is needed and mention your medicines and supplements.',source:'creatinine-test/'},
 {slug:'b12',name:'Vitamin B12',abbreviation:'B12',category:'Vitamins & Nutrition',fee:80000,description:'Measures vitamin B12 in the blood. This vitamin supports nerve function and healthy blood cell formation; results help your clinician assess B12 status.',preparation:'Confirm preparation requirements with the clinic and mention any vitamin supplements you take.',source:'vitamin-b-test/'},
 {slug:'vitamin-d',name:'Vitamin D',abbreviation:'25-OH Vitamin D',category:'Vitamins & Nutrition',fee:100000,description:'Measures vitamin D levels in the blood, commonly using 25-hydroxyvitamin D. Vitamin D helps the body absorb calcium and supports bone and muscle health.',preparation:'Confirm the clinic’s instructions and tell staff about any vitamin D supplements.',source:'vitamin-d-test/'},
 {slug:'ferritin',name:'Ferritin',abbreviation:'Ferritin',category:'Hematology',fee:55000,description:'Measures ferritin, a protein that stores iron in the body. It helps your clinician assess iron stores in context with other findings.',preparation:'Follow the clinic’s fasting instructions and tell staff about iron supplements.',source:'ferritin-blood-test/'},
 {slug:'crp',name:'C-Reactive Protein',abbreviation:'CRP',category:'Inflammation',fee:45000,description:'Measures C-reactive protein, which the liver produces in response to inflammation. The result does not identify the cause or location of inflammation by itself.',preparation:'Confirm any preparation with the clinic and mention your current medicines.',source:'c-reactive-protein-crp-test/'},
];

export function seedDemoDiagnostics(db:DB,clinicId:string){
 return transaction(db,()=>{
  const clinic=db.prepare('SELECT adapter FROM clinics WHERE id=?').get(clinicId);
  if(!clinic||clinic.adapter!=='mock')throw new Error('Diagnostic demo catalog requires an existing mock-scheduling clinic');
  const now=Date.now();
  const existing=db.prepare("SELECT id FROM diagnostic_resources WHERE clinic_id=? AND name='Demo laboratory collection station'").get(clinicId);
  const resourceId=String(existing?.id??('demo-collection-'+clinicId));
  if(!existing)db.prepare('INSERT INTO diagnostic_resources VALUES(?,?,?,?,?,?,?,?,?)').run(resourceId,clinicId,'Demo laboratory collection station','COLLECTION_STATION',1,JSON.stringify({days:[1,2,3,4,5,6],start:9,end:17}),1,now,now);
  let added=0,updated=0;
  for(const [index,test] of demoDiagnosticCatalog.entries()){
   const previous=db.prepare('SELECT id,description FROM diagnostic_tests WHERE clinic_id=? AND name=?').get(clinicId,test.name);
   if(previous){
    // Preserve IDs, prices, eligibility, resource assignments and clinic-authored text.
    if(String(previous.description).startsWith('Fictional demonstration catalog entry.')){
     db.prepare('UPDATE diagnostic_tests SET description=?,preparation=?,sample_type=?,updated_at=? WHERE id=? AND clinic_id=?').run(test.description,test.preparation,'Blood',now,previous.id,clinicId);updated++;
    }
    continue;
   }
   const source=test.source.startsWith('https:')?test.source:'https://medlineplus.gov/lab-tests/'+test.source;
   db.prepare('INSERT INTO diagnostic_tests VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
    'demo-diagnostic-'+clinicId+'-'+test.slug,clinicId,test.name,test.abbreviation,test.category,test.description,
    'Educational information: '+source+' Results require clinician interpretation.',test.fee,'INR',15,'Blood',test.preparation,0,'Confirm report timing with the clinic',resourceId,1,1,index,now,now);
   added++;
  }
  return {added,updated};
 });
}
