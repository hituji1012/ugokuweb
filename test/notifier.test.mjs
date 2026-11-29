import test from 'node:test';
import assert from 'node:assert/strict';
import {createNotifier} from '../notifier/core.mjs';

const row = (eventName, seq) => ({eventName,dynamodb:{SequenceNumber:seq,NewImage:{email:{S:'pii@example.test'}}}});

test('only successful inserts generate operator alerts, without copying request data', async () => {
 const alerts=[];
 const handle=createNotifier({publish: async alert => alerts.push(alert)});
 const result=await handle({Records:[row('INSERT','1'),row('MODIFY','2'),row('REMOVE','3')]});
 assert.deepEqual(result,{batchItemFailures:[]});
 assert.equal(alerts.length,1);
 assert.match(alerts[0].message,/https:\/\/ugokuweb\.com\/admin\//);
 assert.doesNotMatch(JSON.stringify(alerts),/pii@example\.test/);
});

test('reports the earliest failed sequence for retry without discarding the other notifications', async () => {
 const seen=[],reports=[];
 const handle=createNotifier({publish:async () => {seen.push('publish');if(seen.length===1)throw Error('private error');},report:(...args)=>reports.push(args)});
 assert.deepEqual(await handle({Records:[row('INSERT','4'),row('INSERT','5')]}),{batchItemFailures:[{itemIdentifier:'4'}]});
 assert.equal(seen.length,2);
 assert.doesNotMatch(JSON.stringify(reports),/private error/);
});
