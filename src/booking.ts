export function seatsRemaining(capacity:number,reserved:number) {return Math.max(0,capacity-reserved)}
export function canReserve(capacity:number,reserved:number) {return Number.isInteger(capacity)&&Number.isInteger(reserved)&&capacity>0&&reserved>=0&&reserved<capacity}
export function formatDateTime(iso:string) {return new Intl.DateTimeFormat('en-MY',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kuala_Lumpur'}).format(new Date(iso))}
