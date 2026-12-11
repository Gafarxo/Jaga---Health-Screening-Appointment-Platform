import type {ScreeningEvent,Slot,Appointment} from './types';
const day=(days:number)=>{const d=new Date();d.setDate(d.getDate()+days);return d.toISOString().slice(0,10)};
const at=(date:string,hour:number)=>new Date(date+'T'+String(hour).padStart(2,'0')+':00:00+08:00').toISOString();
export const demoEvents:ScreeningEvent[]=[
{id:'ev1',title:'Community Blood Pressure Screening',description:'Free blood pressure checks and preventive-health information delivered by a community screening team.',location:'Community Centre, Alor Setar',city:'Alor Setar',date:day(7),eligibility:'Adults aged 18 and above',organizerName:'Community Health Team',status:'verified'},
{id:'ev2',title:'Diabetes Awareness Screening',description:'Community screening registration and diabetes awareness session. Healthcare practitioners conduct the screening on site.',location:'Community Hall, Sungai Petani',city:'Sungai Petani',date:day(11),eligibility:'Adults aged 18 and above',organizerName:'Health Outreach Volunteers',status:'verified'},
{id:'ev3',title:'Wellness Check-Up Day',description:'A community-organized basic wellness screening event with limited appointment places.',location:'Multipurpose Hall, Jitra',city:'Jitra',date:day(14),eligibility:'Open to adult community members',organizerName:'Local Wellness Group',status:'verified'}];
export const demoSlots:Slot[]=demoEvents.flatMap((e,i)=>[9,10,11].map((hour,j)=>({id:`${e.id}-s${j+1}`,eventId:e.id,startAt:at(e.date,hour),capacity:8+i*2,reserved:1+j*2})));
const key='jaga-demo-appointments';
export const readDemoBookings=():Appointment[]=>{try{return JSON.parse(localStorage.getItem(key)||'[]') as Appointment[]}catch{return []}};
export const saveDemoBookings=(items:Appointment[])=>localStorage.setItem(key,JSON.stringify(items));
