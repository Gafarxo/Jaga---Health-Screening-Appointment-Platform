export type EventStatus = 'pending' | 'verified' | 'rejected';
export type ScreeningEvent = {id:string;title:string;description:string;location:string;city:string;date:string;eligibility:string;organizerName:string;status:EventStatus;organizerId?:string};
export type Slot = {id:string;eventId:string;startAt:string;capacity:number;reserved:number};
export type Appointment = {id:string;eventId:string;slotId:string;userId:string;startAt:string;status:'booked'|'cancelled';title?:string;createdAt?:unknown};
export type Role = 'member'|'organizer'|'admin';
