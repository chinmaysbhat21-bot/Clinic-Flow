import { createDiagnosticCart, diagnosticCart } from './diagnostic-cart.js';
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { type DB, transaction } from './db.js';
import { Fault } from './core.js';

const schedule=z.object({
 days:z.array(z.number().int().min(0).max(6)).min(1),
 start:z.number().int().min(0).max(23),
 end:z.number().int().min(1).max(24),
}).refine(value=>value.end>value.start);
export const diagnosticResource=z.object({
 name:z.string().trim().min(1).max(100),
 kind:z.enum(['COLLECTION_STATION','ROOM','EQUIPMENT','TECHNICIAN']),
 capacity:z.number().int().min(1).max(20),
 schedule,
 active:z.boolean(),
}).strict();
export const diagnosticTest=z.object({
 name:z.string().trim().min(1).max(150),
 abbreviation:z.string().trim().max(30).default(''),
 category:z.string().trim().min(1).max(80),
 description:z.string().trim().min(1).max(500),
 details:z.string().max(2000).default(''),
 fee:z.number().int().min(1).max(10000000),
 currency:z.literal('INR'),
 duration:z.number().int().min(5).max(240),
 sampleType:z.string().max(100).default(''),
 preparation:z.string().max(1000).default(''),
 referralRequired:z.boolean(),
 turnaround:z.string().max(200).default(''),
 resourceId:z.string().min(1),
 active:z.boolean(),
 bookable:z.boolean(),
 displayOrder:z.number().int().min(0).max(10000).default(0),
}).strict();

function testView(row:Record<string,unknown>){
 const {clinic_id,sample_type,referral_required,resource_id,display_order,created_at,updated_at,...rest}=row;
 return {...rest,sampleType:sample_type,referralRequired:!!referral_required,resourceId:resource_id,
  displayOrder:display_order,createdAt:created_at,updatedAt:updated_at,active:!!row.active,bookable:!!row.bookable};
}
export function diagnosticRoutes(db:DB,admin:boolean){
 const router=Router();
 router.get('/tests',(req,res,next)=>{
  try{
   const query=z.object({search:z.string().max(100).optional(),category:z.string().max(80).optional()}).parse(req.query);
   const rows=db.prepare('SELECT * FROM diagnostic_tests WHERE clinic_id=? AND (?=1 OR active=1) ORDER BY display_order,name').all(res.locals.clinic,Number(admin));
   const search=query.search?.toLocaleLowerCase();
   const data=rows.filter(row=>(!query.category||row.category===query.category)&&(!search||[row.name,row.abbreviation,row.category,row.description].some(value=>String(value).toLocaleLowerCase().includes(search)))).map(testView);
   res.json({ok:true,data,requestId:res.locals.requestId});
  }catch(error){next(error);}
 });
 router.get('/categories',(_req,res)=>{
  const rows=db.prepare('SELECT DISTINCT category FROM diagnostic_tests WHERE clinic_id=? AND (?=1 OR active=1) ORDER BY category').all(res.locals.clinic,Number(admin));
  res.json({ok:true,data:rows.map(row=>row.category),requestId:res.locals.requestId});
 });
 if(!admin){
  const cartView=(cart:NonNullable<ReturnType<typeof diagnosticCart>>)=>({id:cart.id,name:cart.name,fee:cart.fee,duration:cart.duration,resourceId:cart.resource_id,bookable:true,referralRequired:false,items:cart.items.map(item=>({id:item.id,name:item.name,fee:item.fee}))});
  router.post('/carts',(req,res,next)=>{
   try{
    const input=z.object({testIds:z.array(z.string().min(1).max(128)).min(1).max(10)}).strict().parse(req.body);
    const cart=transaction(db,()=>createDiagnosticCart(db,res.locals.clinic,input.testIds));
    res.status(201).json({ok:true,data:cartView(cart),requestId:res.locals.requestId});
   }catch(error){next(error);}
  });
  router.get('/carts/:id',(req,res,next)=>{
   try{
    const cart=diagnosticCart(db,res.locals.clinic,String(req.params.id));
    if(!cart)throw new Fault('NOT_FOUND','Cart not found',404);
    res.json({ok:true,data:cartView(cart),requestId:res.locals.requestId});
   }catch(error){next(error);}
  });
  router.get('/resources',(_req,res)=>{
   const data=db.prepare('SELECT id,name,schedule FROM diagnostic_resources WHERE clinic_id=? AND active=1 AND capacity=1').all(res.locals.clinic).map(row=>({...row,schedule:JSON.parse(String(row.schedule))}));
   res.json({ok:true,data,requestId:res.locals.requestId});
  });
  return router;
 }
 router.get('/resources',(_req,res)=>{
  const rows=db.prepare('SELECT * FROM diagnostic_resources WHERE clinic_id=? ORDER BY name').all(res.locals.clinic).map(row=>({
   id:row.id,name:row.name,kind:row.kind,capacity:row.capacity,schedule:JSON.parse(String(row.schedule)),active:!!row.active,
  }));
  res.json({ok:true,data:rows,requestId:res.locals.requestId});
 });
 router.post('/resources',(req,res,next)=>{
  try{
   const input=diagnosticResource.parse(req.body),now=Date.now(),id=randomUUID();
   transaction(db,()=>{
    db.prepare('INSERT INTO diagnostic_resources VALUES(?,?,?,?,?,?,?,?,?)').run(id,res.locals.clinic,input.name,input.kind,input.capacity,JSON.stringify(input.schedule),Number(input.active),now,now);
   });
   res.status(201).json({ok:true,data:{id},requestId:res.locals.requestId});
  }catch(error){next(error);}
 });
 router.post('/tests',(req,res,next)=>{
  try{
   const input=diagnosticTest.parse(req.body),id=randomUUID(),now=Date.now();
   transaction(db,()=>{
    const resource=db.prepare('SELECT id FROM diagnostic_resources WHERE id=? AND clinic_id=?').get(input.resourceId,res.locals.clinic);
    if(!resource)throw new Fault('INVALID_RESOURCE','Select a resource in this clinic',400);
    db.prepare('INSERT INTO diagnostic_tests VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
     id,res.locals.clinic,input.name,input.abbreviation,input.category,input.description,input.details,
     input.fee,input.currency,input.duration,input.sampleType,input.preparation,Number(input.referralRequired),
     input.turnaround,input.resourceId,Number(input.active),Number(input.bookable),input.displayOrder,now,now
    );
   });
   res.status(201).json({ok:true,data:{id},requestId:res.locals.requestId});
  }catch(error){next(error);}
 });
 return router;
}
