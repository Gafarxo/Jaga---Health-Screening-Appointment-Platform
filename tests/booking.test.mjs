import test from 'node:test';
import assert from 'node:assert/strict';
import {canReserve,seatsRemaining,formatDateTime} from '../src/booking.ts';

test('a slot with seats remaining can be reserved',()=>{
 assert.equal(canReserve(8,3),true);
 assert.equal(seatsRemaining(8,3),5);
});
test('a full or oversubscribed slot rejects reservations',()=>{
 assert.equal(canReserve(2,2),false);
 assert.equal(canReserve(2,3),false);
 assert.equal(seatsRemaining(2,3),0);
});
test('invalid capacity or counters fail validation',()=>{
 for(const [capacity,reserved] of [[-1,0],[0,0],[1,-1],[1,1.5],[1.5,0]]){
   assert.equal(canReserve(capacity,reserved),false);
 }
});
test('stored UTC timestamps display in Malaysia time',()=>{
 const output=formatDateTime('2026-12-15T01:00:00.000Z');
 assert.match(output,/9:00/);
});
