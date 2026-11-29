import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const root=await mkdtemp(join(tmpdir(),'ugokuweb-template-'));
const cli=join(process.cwd(),'node_modules/.bin/cdk');
const synth=async(name,opts=[])=>{
 const dir=join(root,name);
 execFileSync(cli,['synth','--quiet','--output',dir,...opts],{stdio:'pipe'});
 return JSON.parse(await readFile(join(dir,name+'.template.json'),'utf8'));
};
try{
 const t=await synth('UgokuwebIntake');
 const by=(template,type)=>Object.values(template.Resources).filter(x=>x.Type===type);
 const types=Object.values(t.Resources).map(x=>x.Type);
 assert.ok(types.every(x=>!/^AWS::(?:ECS|EC2|ElasticLoadBalancingV2|RDS)::/.test(x)));
 const routes=by(t,'AWS::ApiGatewayV2::Route').map(r=>r.Properties);
 assert.deepEqual(routes.map(x=>x.RouteKey).sort(),['GET /admin/requests','PATCH /admin/requests/{id}','POST /requests']);
 assert.equal(routes.find(r=>r.RouteKey==='POST /requests').AuthorizationType,'NONE');
 for(const r of routes.filter(r=>r.RouteKey.includes('/admin/'))){
  assert.equal(r.AuthorizationType,'JWT');assert.deepEqual(r.AuthorizationScopes,['openid']);
 }
 const pool=by(t,'AWS::Cognito::UserPool')[0].Properties;
 assert.equal(pool.AdminCreateUserConfig.AllowAdminCreateUserOnly,true);assert.equal(pool.MfaConfiguration,'ON');
 assert.ok(pool.EnabledMfas.includes('SOFTWARE_TOKEN_MFA'));
 const browser=by(t,'AWS::Cognito::UserPoolClient')[0].Properties;
 assert.deepEqual(browser.AllowedOAuthFlows,['code']);assert.equal(browser.GenerateSecret,false);
 const bucket=by(t,'AWS::S3::Bucket')[0].Properties;
 assert.ok(Object.values(bucket.PublicAccessBlockConfiguration).every(v=>v===true));
 assert.equal(by(t,'AWS::CloudFront::OriginAccessControl').length,1);
 assert.equal(by(t,'AWS::DynamoDB::Table')[0].Properties.BillingMode,'PAY_PER_REQUEST');
 assert.equal(by(t,'AWS::DynamoDB::Table')[0].Properties.StreamSpecification.StreamViewType,'KEYS_ONLY');
 assert.equal(by(t,'AWS::SNS::Topic').length,1);
 const sub=by(t,'AWS::SNS::Subscription')[0];
 assert.equal(sub.Condition,'EnableEmailSubscription');assert.equal(sub.Properties.Protocol,'email');
 assert.deepEqual(sub.Properties.Endpoint,{Ref:'NotificationEmail'});
 const notify=by(t,'AWS::Lambda::EventSourceMapping')[0].Properties;
 assert.equal(notify.StartingPosition,'TRIM_HORIZON');
 assert.deepEqual(JSON.parse(notify.FilterCriteria.Filters[0].Pattern),{eventName:['INSERT']});
 assert.deepEqual(notify.FunctionResponseTypes,['ReportBatchItemFailures']);
 const stages=by(t,'AWS::ApiGatewayV2::Stage');
 assert.equal(stages[0].Properties.DefaultRouteSettings.ThrottlingRateLimit,8);
 const p=await synth('UgokuwebIntake',['-c','domain=ugokuweb.com','-c','zoneId=Z000EXAMPLE','-c','certArn=arn:aws:acm:us-east-1:111111111111:certificate/00000000-0000-0000-0000-000000000000']);
 assert.deepEqual(by(p,'AWS::Route53::RecordSet').map(x=>[x.Properties.Type,x.Properties.Name]).sort(),[['A','ugokuweb.com'],['AAAA','ugokuweb.com']]);
 assert.deepEqual(by(p,'AWS::CloudFront::Distribution')[0].Properties.DistributionConfig.Aliases,['ugokuweb.com']);
 const c=await synth('UgokuwebCertificate',['--app','node infra/certificate.cjs','-c','domain=ugokuweb.com','-c','zoneId=Z000EXAMPLE']);
 const cert=by(c,'AWS::CertificateManager::Certificate')[0].Properties;
 assert.equal(cert.DomainValidationOptions[0].HostedZoneId,'Z000EXAMPLE');
 assert.equal(cert.ValidationMethod,'DNS');
 console.log('CDK preview and production synth: private origin, JWT+MFA, throttling, DNS and certificate checked');
}catch(e){if(e.stderr)console.error(e.stderr.toString());throw e;}
finally{await rm(root,{recursive:true,force:true});}
