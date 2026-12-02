import { toolArguments,type ToolName,type TrustedToolContext } from '../../../packages/shared/src/index.js';
import { Engine,requireThat } from './core.js';
/** Call only from Nandan's server-side integration, with authenticated context. Never expose session IDs to the model. */
export async function executeTool(engine:Engine,name:ToolName,input:unknown,context:TrustedToolContext){
 const {clinicId:c,sessionId:s}=context;
 requireThat(engine.one('SELECT id FROM sessions WHERE id=? AND clinic_id=? AND expires_at>?',s,c,engine.now()),'SESSION_REQUIRED',undefined,401);
 const p=toolArguments[name].parse(input) as any;
 switch(name){
 case 'getClinic':return engine.clinic(c);
 case 'getDoctors':return engine.all('SELECT id,name,specialization FROM doctors WHERE clinic_id=? AND active=1',c).map(doctor=>({...doctor,serviceIds:engine.all('SELECT service_id FROM doctor_services WHERE doctor_id=?',doctor.id).map(row=>String(row.service_id))}));
 case 'getServices':return engine.all('SELECT * FROM services WHERE clinic_id=? AND active=1',c);
 case 'getSlots':return engine.available(c,p.doctorId,p.serviceId,p.date);
 case 'holdSlot':return engine.reserve(c,s,p);
 case 'getBooking':return engine.booking(c,s,p.bookingId);
 case 'cancelBooking':return engine.cancel(c,s,p.bookingId);
 case 'rescheduleBooking':return engine.reschedule(c,s,p.bookingId,p.holdId);
 case 'getFAQs':{
  const clinic=engine.clinic(c),config=clinic.config;
  const faqs=[...(config.faqs??[])];
  if(config.operatingHours)faqs.push({question:'Clinic opening hours timings working hours',answer:`Clinic hours: ${config.operatingHours.start}:00–${config.operatingHours.end}:00 (${config.timezone}). Appointment availability is checked separately for the selected doctor and date.`});
  if(config.contact)faqs.push({question:'Clinic contact phone telephone email address',answer:String(config.contact)});
  faqs.push({question:'Clinic name hospital name',answer:clinic.name});
  for(const test of engine.all('SELECT name,abbreviation,description,fee,currency,duration,sample_type,preparation,referral_required,turnaround,bookable FROM diagnostic_tests WHERE clinic_id=? AND active=1 ORDER BY display_order LIMIT 40',c)){
   faqs.push({question:`Diagnostic test ${test.name} ${test.abbreviation} price sample preparation description reports`,answer:JSON.stringify(test)});
  }
  return faqs;
 }
 case 'handoff':return {type:'HANDOFF',contact:engine.clinic(c).config.handoff};
 }
}
