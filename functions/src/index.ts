import {initializeApp} from 'firebase-admin/app';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import {getAuth} from 'firebase-admin/auth';
import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {onSchedule} from 'firebase-functions/v2/scheduler';
import {defineSecret,defineString} from 'firebase-functions/params';
import * as logger from 'firebase-functions/logger';

initializeApp();
const db=getFirestore();
const region='asia-southeast1';
const mailKey=defineSecret('SENDGRID_API_KEY');
const emailFrom=defineString('EMAIL_FROM',{default:''});
type RequestData={auth?:{uid:string;token:Record<string,unknown>};data:any};
const requireUser=(req:RequestData)=>{if(!req.auth)throw new HttpsError('unauthenticated','Sign in required');return req.auth.uid};
const requireRole=(req:RequestData,allowed:string[])=>{const uid=requireUser(req);const role=req.auth?.token.role;if(!allowed.includes(String(role)))throw new HttpsError('permission-denied','Insufficient role permissions');return uid};
const requireString=(s:unknown,label:string,max:number)=>{if(typeof s!=='string'||!s.trim()||s.length>max)throw new HttpsError('invalid-argument',`Invalid ${label}`);return s.trim()};
const requireId=(v:unknown)=>requireString(v,'identifier',200);
const future=(value:string)=>new Date(value).getTime()>Date.now();
const slotTime=(date:string,hour:number)=>new Date(`${date}T${String(hour).padStart(2,'0')}:00:00+08:00`).toISOString();

export const submitEvent=onCall({region},async req=>{
 const uid=requireRole(req,['organizer','admin']),d=req.data||{};
 const title=requireString(d.title,'title',100),description=requireString(d.description,'description',1200);
 const city=requireString(d.city,'city',120),location=requireString(d.location,'location',200);
 const organizerName=requireString(d.organizerName,'organizer name',100),eligibility=requireString(d.eligibility,'eligibility',250);
 const date=requireString(d.date,'date',10),startHour=Number(d.startHour),capacity=Number(d.capacity);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(startHour)||startHour<6||startHour>20||!Number.isInteger(capacity)||capacity<1||capacity>200)throw new HttpsError('invalid-argument','Invalid event date, hour or capacity');
 const when=slotTime(date,startHour);
 if(!future(when))throw new HttpsError('invalid-argument','Event must be in the future');
 const doc=await db.collection('events').add({title,description,city,location,organizerName,eligibility,date,startHour,capacity,organizerId:uid,status:'pending',createdAt:FieldValue.serverTimestamp()});
 return {eventId:doc.id,status:'pending'};
});

export const listPendingEvents=onCall({region},async req=>{
 requireRole(req,['admin']);
 const snap=await db.collection('events').where('status','==','pending').limit(50).get();
 return snap.docs.map(d=>({id:d.id,...d.data(),createdAt:undefined}));
});

export const approveEvent=onCall({region},async req=>{
 requireRole(req,['admin']);const id=requireId(req.data?.eventId),ref=db.collection('events').doc(id);
 await db.runTransaction(async tx=>{
   const doc=await tx.get(ref);if(!doc.exists)throw new HttpsError('not-found','Event not found');
   const event=doc.data()!;if(event.status!=='pending')throw new HttpsError('failed-precondition','Event is not awaiting approval');
   if(!future(slotTime(event.date,event.startHour)))throw new HttpsError('failed-precondition','Event already started');
   tx.update(ref,{status:'verified',verifiedAt:FieldValue.serverTimestamp()});
   for(let i=0;i<3;i++){const startAt=slotTime(event.date,event.startHour+i);const slot=db.collection('slots').doc(`${id}_${i+1}`);
     tx.create(slot,{eventId:id,startAt,capacity:event.capacity,reserved:0});}
 });
 return {status:'verified'};
});

export const reserveSlot=onCall({region},async req=>{
 const uid=requireUser(req),slotId=requireId(req.data?.slotId),sref=db.collection('slots').doc(slotId);
 const result=await db.runTransaction(async tx=>{
   const slotDoc=await tx.get(sref);if(!slotDoc.exists)throw new HttpsError('not-found','Slot not found');
   const s=slotDoc.data()!,eventRef=db.collection('events').doc(s.eventId),appointmentRef=db.collection('appointments').doc(`${uid}_${s.eventId}`);
   const [eventDoc,previous]=await Promise.all([tx.get(eventRef),tx.get(appointmentRef)]);
   if(!eventDoc.exists||eventDoc.data()?.status!=='verified')throw new HttpsError('failed-precondition','Event is not verified');
   if(!future(s.startAt))throw new HttpsError('failed-precondition','Appointment time has passed');
   if(!Number.isInteger(s.capacity)||!Number.isInteger(s.reserved)||s.reserved>=s.capacity)throw new HttpsError('resource-exhausted','No remaining slots');
   if(previous.exists&&previous.data()?.status==='booked')throw new HttpsError('already-exists','You already have an appointment for this event');
   tx.update(sref,{reserved:FieldValue.increment(1)});
   tx.set(appointmentRef,{userId:uid,eventId:s.eventId,slotId,startAt:s.startAt,status:'booked',title:eventDoc.data()!.title,createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp(),confirmationSent:false,reminderSent:false});
   return {appointmentId:appointmentRef.id,status:'booked'};
 });
 return result;
});

export const cancelAppointment=onCall({region},async req=>{
 const uid=requireUser(req),id=requireId(req.data?.appointmentId),ref=db.collection('appointments').doc(id);
 await db.runTransaction(async tx=>{
  const appointment=await tx.get(ref);if(!appointment.exists||appointment.data()?.userId!==uid)throw new HttpsError('not-found','Appointment not found');
  const a=appointment.data()!;if(a.status!=='booked')throw new HttpsError('failed-precondition','Appointment is not active');
  const slotRef=db.collection('slots').doc(a.slotId);const slot=await tx.get(slotRef);
  if(!slot.exists)throw new HttpsError('failed-precondition','Slot missing');
  tx.update(ref,{status:'cancelled',updatedAt:FieldValue.serverTimestamp()});
  tx.update(slotRef,{reserved:FieldValue.increment(-1)});
 });
 return {status:'cancelled'};
});

export const rescheduleAppointment=onCall({region},async req=>{
 const uid=requireUser(req),id=requireId(req.data?.appointmentId),newId=requireId(req.data?.newSlotId),ref=db.collection('appointments').doc(id);
 await db.runTransaction(async tx=>{
  const appointment=await tx.get(ref);if(!appointment.exists||appointment.data()?.userId!==uid)throw new HttpsError('not-found','Appointment not found');
  const a=appointment.data()!;if(a.status!=='booked')throw new HttpsError('failed-precondition','Appointment not active');
  if(a.slotId===newId)return;
  const oldRef=db.collection('slots').doc(a.slotId),newRef=db.collection('slots').doc(newId);
  const [oldSlot,newSlot]=await Promise.all([tx.get(oldRef),tx.get(newRef)]);
  if(!oldSlot.exists||!newSlot.exists)throw new HttpsError('not-found','Slot not found');
  const s=newSlot.data()!;if(s.eventId!==a.eventId||!future(s.startAt))throw new HttpsError('failed-precondition','Invalid new slot');
  if(s.reserved>=s.capacity)throw new HttpsError('resource-exhausted','New slot is full');
  tx.update(oldRef,{reserved:FieldValue.increment(-1)});tx.update(newRef,{reserved:FieldValue.increment(1)});
  tx.update(ref,{slotId:newId,startAt:s.startAt,updatedAt:FieldValue.serverTimestamp(),confirmationSent:false,reminderSent:false});
 });
 return {status:'booked'};
});

async function sendMail(to:string,subject:string,content:string){
 const key=mailKey.value(),from=emailFrom.value();
 if(!key||!from){logger.warn('Email not configured. Set SENDGRID_API_KEY and EMAIL_FROM.');return false;}
 const res=await fetch('https://api.sendgrid.com/v3/mail/send',{method:'POST',headers:{authorization:`Bearer ${key}`,'content-type':'application/json'},body:JSON.stringify({personalizations:[{to:[{email:to}]}],from:{email:from},subject,content:[{type:'text/plain',value:content}]})});
 if(!res.ok){logger.error('Email delivery failed',{status:res.status});return false}return true;
}

export const dispatchNotifications=onSchedule({schedule:'every 60 minutes',region,secrets:[mailKey]},async()=>{
 const now=new Date(),end=new Date(now.getTime()+24*60*60*1000);
 // Scans near-future bookings. A production dispatcher uses durable queues and idempotent provider IDs.
 const snap=await db.collection('appointments').where('status','==','booked').where('startAt','>=',now.toISOString()).where('startAt','<=',end.toISOString()).limit(200).get();
 for(const a of snap.docs){
   const d=a.data();try{
    const person=await getAuth().getUser(d.userId);if(!person.email)continue;
    if(!d.confirmationSent){
      const sent=await sendMail(person.email,'Your Jaga appointment is confirmed',`Your appointment for ${d.title||'community screening'} is scheduled at ${d.startAt}. Manage it in Jaga.`);
      if(sent)await a.ref.update({confirmationSent:true});else continue;
    }
    const hoursLeft=(new Date(d.startAt).getTime()-Date.now())/3600000;
    if(hoursLeft<=24&&!d.reminderSent){const sent=await sendMail(person.email,'Jaga screening appointment reminder',`Reminder: your screening appointment is scheduled for ${d.startAt}. Manage your booking in Jaga.`);if(sent)await a.ref.update({reminderSent:true});}
   }catch(error){logger.error('Notification delivery exception',{appointmentId:a.id,error});}
 }
});
