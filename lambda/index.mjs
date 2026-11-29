import {DynamoDBClient,GetItemCommand,PutItemCommand,QueryCommand} from '@aws-sdk/client-dynamodb';
import {createHandler} from './core.mjs';
const db=new DynamoDBClient({});
const table=process.env.REQUESTS_TABLE;
const to=(i)=>({id:{S:i.id},queue:{S:i.queue},orderKey:{S:i.orderKey},revision:{N:String(i.revision)},payload:{S:JSON.stringify(i)}});
const from=(a)=>a?JSON.parse(a.payload.S):undefined;
const store={
 async create(i){await db.send(new PutItemCommand({TableName:table,Item:to(i),ConditionExpression:'attribute_not_exists(id)'}))},
 async get(id){return from((await db.send(new GetItemCommand({TableName:table,Key:{id:{S:id}},ConsistentRead:true}))).Item)},
 async list(cursor){
  const key=cursor?{id:{S:cursor.slice(cursor.indexOf('#')+1)},queue:{S:'INTAKE'},orderKey:{S:cursor}}:undefined;
  const r=await db.send(new QueryCommand({TableName:table,IndexName:'QueueOrder',KeyConditionExpression:'#q = :q',ExpressionAttributeNames:{'#q':'queue'},ExpressionAttributeValues:{':q':{S:'INTAKE'}},ScanIndexForward:false,Limit:30,ExclusiveStartKey:key}));
  return {items:(r.Items??[]).map(from),nextCursor:r.LastEvaluatedKey?.orderKey?.S};
 },
 async replace(prev,i){
  try{await db.send(new PutItemCommand({TableName:table,Item:to(i),ConditionExpression:'#r = :old',ExpressionAttributeNames:{'#r':'revision'},ExpressionAttributeValues:{':old':{N:String(prev)}}}));return true}
  catch(e){if(e.name==='ConditionalCheckFailedException')return false;throw e;}
 }
};
export const handler=createHandler({store});
