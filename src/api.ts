import { collection, onSnapshot, query, where, orderBy, type Unsubscribe } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db,functions } from './firebase';
import type { ScreeningEvent,Slot,Appointment } from './types';
export function listenEvents(next:(data:ScreeningEvent[])=>void,error:(msg:string)=>void):Unsubscribe {
  if(!db) return ()=>{};
  return onSnapshot(query(collection(db,'events'),where('status','==','verified')),(s)=>next(s.docs.map(d=>({id:d.id,...d.data()} as ScreeningEvent))),e=>error(e.message));
}
export function listenSlots(next:(data:Slot[])=>void,error:(msg:string)=>void):Unsubscribe {
  if(!db) return ()=>{};
  return onSnapshot(collection(db,'slots'),(s)=>next(s.docs.map(d=>({id:d.id,...d.data()} as Slot))),e=>error(e.message));
}
export function listenMyBookings(userId:string,next:(data:Appointment[])=>void,error:(msg:string)=>void):Unsubscribe {
  if(!db) return ()=>{};
  return onSnapshot(query(collection(db,'appointments'),where('userId','==',userId),orderBy('createdAt','desc')),(s)=>next(s.docs.map(d=>({id:d.id,...d.data()} as Appointment))),e=>error(e.message));
}
export async function callAction<T>(name:string,input:unknown):Promise<T>{if(!functions)throw new Error('Firebase is not configured');const res=await httpsCallable<unknown,T>(functions,name)(input);return res.data}
