import test from 'node:test';
import assert from 'node:assert/strict';
// Tests intentionally exercise the same constraints used by backend transactions.
const canReserve=(capacity,reserved)=>Number.isInteger(capacity)&&Number.isInteger(reserved)&&capacity>0&&reserved>=0&&reserved<capacity;
test('capacity blocks fully booked slots',()=>{assert.equal(canReserve(2,2),false);assert.equal(canReserve(2,1),true)});
test('invalid capacity is rejected',()=>{assert.equal(canReserve(-1,0),false);assert.equal(canReserve(1,-1),false)});
