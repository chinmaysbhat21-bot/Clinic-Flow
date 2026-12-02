import { createHash } from 'node:crypto';
import type { DB } from './db.js';
import { requireThat } from './core.js';
type TestRow={id:string;name:string;fee:number;duration:number;resource_id:string;active:number;bookable:number;referral_required:number};
export function diagnosticCart(db:DB,clinic:string,id:string){
 const cart=db.prepare('SELECT * FROM diagnostic_carts WHERE id=? AND clinic_id=?').get(id,clinic) as {id:string;clinic_id:string;resource_id:string;name:string;fee:number;duration:number;items:string;created_at:number}|undefined;
 if(!cart)return undefined;
 const items=JSON.parse(String(cart.items)) as TestRow[];
 for(const item of items){
  const current=db.prepare('SELECT * FROM diagnostic_tests WHERE id=? AND clinic_id=?').get(item.id,clinic);
  requireThat(current&&current.active&&current.bookable&&!current.referral_required,'DIAGNOSTIC_APPROVAL_REQUIRED','A selected test is no longer eligible for booking');
  requireThat(current.fee===item.fee&&current.duration===item.duration&&current.resource_id===cart.resource_id,'DIAGNOSTIC_CART_CHANGED','Test details changed. Review your cart again.',409);
 }
 return {...cart,items,active:1,bookable:1,referral_required:0};
}
export function createDiagnosticCart(db:DB,clinic:string,ids:string[]){
 requireThat(new Set(ids).size===ids.length,'DUPLICATE_TEST','Add each test only once');
 const items=ids.sort().map(id=>db.prepare('SELECT id,name,fee,duration,resource_id,active,bookable,referral_required FROM diagnostic_tests WHERE id=? AND clinic_id=?').get(id,clinic) as TestRow|undefined);
 requireThat(items.every(item=>item&&item.active&&item.bookable&&!item.referral_required),'DIAGNOSTIC_APPROVAL_REQUIRED','One or more tests cannot be booked online');
 const tests=items as TestRow[],resourceId=tests[0].resource_id;
 requireThat(tests.every(item=>item.resource_id===resourceId),'DIAGNOSTIC_RESOURCE_MISMATCH','These tests need separate collection bookings');
 const resource=db.prepare('SELECT * FROM diagnostic_resources WHERE id=? AND clinic_id=? AND active=1').get(resourceId,clinic);
 const clinicRow=db.prepare('SELECT adapter FROM clinics WHERE id=?').get(clinic);
 requireThat(resource&&resource.capacity===1&&clinicRow?.adapter==='mock','DIAGNOSTIC_RESOURCE_UNSUPPORTED','This collection resource is not available for online booking');
 const duration=tests.reduce((sum,item)=>sum+item.duration,0),fee=tests.reduce((sum,item)=>sum+item.fee,0);
 requireThat(duration<=240,'DIAGNOSTIC_CART_TOO_LONG','Please split these tests into smaller collection bookings');
 const name=tests.map(item=>item.name).join(' + '),snapshot=JSON.stringify(tests);
 const id='diagnostic-cart-'+createHash('sha256').update(clinic+snapshot).digest('hex');
 db.prepare('INSERT OR IGNORE INTO diagnostic_carts VALUES(?,?,?,?,?,?,?,?)').run(id,clinic,resourceId,name,fee,duration,snapshot,Date.now());
 return diagnosticCart(db,clinic,id)!;
}
