const path=require('node:path');
const cdk=require('aws-cdk-lib');
const s3=cdk.aws_s3, cf=cdk.aws_cloudfront, o=cdk.aws_cloudfront_origins, s3deploy=cdk.aws_s3_deployment;
const db=cdk.aws_dynamodb, l=cdk.aws_lambda, iam=cdk.aws_iam, logs=cdk.aws_logs, api=cdk.aws_apigatewayv2, integrations=cdk.aws_apigatewayv2_integrations, auth=cdk.aws_apigatewayv2_authorizers, co=cdk.aws_cognito, dns=cdk.aws_route53;
const sns=cdk.aws_sns, eventSources=cdk.aws_lambda_event_sources;
const app=new cdk.App();
const domain=app.node.tryGetContext('domain');
const stack=new cdk.Stack(app,'UgokuwebIntake',{stackName:domain?'UgokuwebIntakeLive':'UgokuwebIntake',env:{account:process.env.CDK_DEFAULT_ACCOUNT,region:process.env.CDK_DEFAULT_REGION||'ap-northeast-1'}});
const zoneId=app.node.tryGetContext('zoneId');
const certArn=app.node.tryGetContext('certArn');
if([domain,zoneId,certArn].some(Boolean)&&![domain,zoneId,certArn].every(Boolean))throw Error('domain, zoneId, and certArn must be supplied together');
if(domain&&(!/^(?:[a-z0-9-]+\.)*[a-z0-9-]+\.[a-z]{2,}$/.test(domain)||!/^Z[A-Z0-9]+$/.test(zoneId)||!/^arn:aws:acm:us-east-1:\d{12}:certificate\/[0-9a-f-]+$/.test(certArn)))throw Error('Invalid domain, hosted zone ID, or us-east-1 ACM ARN');
const web=new s3.Bucket(stack,'Site',{blockPublicAccess:s3.BlockPublicAccess.BLOCK_ALL,encryption:s3.BucketEncryption.S3_MANAGED,enforceSSL:true,versioned:true,removalPolicy:cdk.RemovalPolicy.RETAIN,lifecycleRules:[{noncurrentVersionExpiration:cdk.Duration.days(60)}]});
const policy=new cf.ResponseHeadersPolicy(stack,'SiteHeaders',{
 securityHeadersBehavior:{contentTypeOptions:{override:true},frameOptions:{frameOption:cf.HeadersFrameOption.DENY,override:true},
  referrerPolicy:{referrerPolicy:cf.HeadersReferrerPolicy.NO_REFERRER,override:true},strictTransportSecurity:{accessControlMaxAge:cdk.Duration.days(180),includeSubdomains:false,override:true},
  contentSecurityPolicy:{contentSecurityPolicy:`default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' https://*.execute-api.${stack.region}.amazonaws.com https://*.auth.${stack.region}.amazoncognito.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`,override:true}}
});
const cleanUrls=new cf.Function(stack,'CleanUrls',{runtime:cf.FunctionRuntime.JS_2_0,code:cf.FunctionCode.fromInline("function handler(e){var r=e.request;if(r.uri==='/admin')return {statusCode:308,statusDescription:'Permanent Redirect',headers:{location:{value:'/admin/'}}};if(r.uri.endsWith('/'))r.uri+='index.html';return r;}")});
const cfProps=domain?{domainNames:[domain],certificate:cdk.aws_certificatemanager.Certificate.fromCertificateArn(stack,'Cert',certArn)}:{};
const site=new cf.Distribution(stack,'Delivery',{...cfProps,defaultRootObject:'index.html',httpVersion:cf.HttpVersion.HTTP2_AND_3,
 defaultBehavior:{origin:o.S3BucketOrigin.withOriginAccessControl(web),viewerProtocolPolicy:cf.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,responseHeadersPolicy:policy,cachePolicy:cf.CachePolicy.CACHING_OPTIMIZED,compress:true,functionAssociations:[{function:cleanUrls,eventType:cf.FunctionEventType.VIEWER_REQUEST}]}});
if(domain){
 new dns.CfnRecordSet(stack,'SiteAlias4',{hostedZoneId:zoneId,name:domain,type:'A',aliasTarget:{dnsName:site.distributionDomainName,hostedZoneId:'Z2FDTNDATAQYW2'}});
 new dns.CfnRecordSet(stack,'SiteAlias6',{hostedZoneId:zoneId,name:domain,type:'AAAA',aliasTarget:{dnsName:site.distributionDomainName,hostedZoneId:'Z2FDTNDATAQYW2'}});
}
const siteUrl=`https://${domain||site.distributionDomainName}`;
const operator=new co.UserPool(stack,'Operators',{selfSignUpEnabled:false,signInAliases:{email:true},mfa:co.Mfa.REQUIRED,mfaSecondFactor:{otp:true,sms:false},
 passwordPolicy:{minLength:12,requireLowercase:true,requireUppercase:true,requireDigits:true,requireSymbols:true},accountRecovery:co.AccountRecovery.ADMIN_ONLY,
 deletionProtection:true,removalPolicy:cdk.RemovalPolicy.RETAIN});
new co.CfnUserPoolGroup(stack,'OperatorRole',{userPoolId:operator.userPoolId,groupName:'operators'});
const prefix=new cdk.CfnParameter(stack,'AuthDomainPrefix',{type:'String',allowedPattern:'[a-z0-9](?:[a-z0-9-]{1,40}[a-z0-9])',description:'Globally available Cognito managed login domain prefix, e.g. ugokuweb-ops-unique'});
const loginDomain=operator.addDomain('LoginDomain',{cognitoDomain:{domainPrefix:prefix.valueAsString}});
const loginOrigin=`https://${prefix.valueAsString}.auth.${stack.region}.amazoncognito.com`;
const client=operator.addClient('BrowserClient',{generateSecret:false,preventUserExistenceErrors:true,accessTokenValidity:cdk.Duration.minutes(30),idTokenValidity:cdk.Duration.minutes(30),refreshTokenValidity:cdk.Duration.days(1),
 oAuth:{flows:{authorizationCodeGrant:true},scopes:[co.OAuthScope.OPENID],callbackUrls:[siteUrl+'/admin/'],logoutUrls:[siteUrl+'/admin/']},supportedIdentityProviders:[co.UserPoolClientIdentityProvider.COGNITO]});
const requests=new db.Table(stack,'Requests',{partitionKey:{name:'id',type:db.AttributeType.STRING},billingMode:db.BillingMode.PAY_PER_REQUEST,stream:db.StreamViewType.KEYS_ONLY,encryption:db.TableEncryption.AWS_MANAGED,
 pointInTimeRecoverySpecification:{pointInTimeRecoveryEnabled:true,recoveryPeriodInDays:7},deletionProtection:true,removalPolicy:cdk.RemovalPolicy.RETAIN});
requests.addGlobalSecondaryIndex({indexName:'QueueOrder',partitionKey:{name:'queue',type:db.AttributeType.STRING},sortKey:{name:'orderKey',type:db.AttributeType.STRING},projectionType:db.ProjectionType.ALL});
// Alerts are fed only by successful new records, without exposing customer payloads to SNS.
const notificationEmail=new cdk.CfnParameter(stack,'NotificationEmail',{type:'String',default:'',allowedPattern:'^$|^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$',description:'Optional operator mailbox for new intake alerts'});
const hasNotificationEmail=new cdk.CfnCondition(stack,'EnableEmailSubscription',{expression:cdk.Fn.conditionNot(cdk.Fn.conditionEquals(notificationEmail.valueAsString,''))});
const alerts=new sns.Topic(stack,'NewRequestAlerts',{displayName:'UGOKUWEB'});
const subscription=new sns.CfnSubscription(stack,'OperatorEmailSubscription',{topicArn:alerts.topicArn,protocol:'email',endpoint:notificationEmail.valueAsString});
subscription.cfnOptions.condition=hasNotificationEmail;
const notifier=new l.Function(stack,'NewRequestNotifier',{
 runtime:l.Runtime.NODEJS_22_X,architecture:l.Architecture.ARM_64,handler:'index.handler',code:l.Code.fromAsset(path.join(__dirname,'../notifier')),
 memorySize:128,timeout:cdk.Duration.seconds(10),logGroup:new logs.LogGroup(stack,'NewRequestNotifierLogs',{retention:logs.RetentionDays.ONE_WEEK}),
 environment:{REQUEST_ALERTS_TOPIC:alerts.topicArn}
});
alerts.grantPublish(notifier);
notifier.addEventSource(new eventSources.DynamoEventSource(requests,{
 startingPosition:l.StartingPosition.TRIM_HORIZON, batchSize:10, bisectBatchOnError:true,
 retryAttempts:5, reportBatchItemFailures:true,
 filters:[l.FilterCriteria.filter({eventName:l.FilterRule.isEqual('INSERT')})]
}));

const handler=new l.Function(stack,'IntakeHandler',{runtime:l.Runtime.NODEJS_22_X,architecture:l.Architecture.ARM_64,handler:'index.handler',code:l.Code.fromAsset(path.join(__dirname,'../lambda')),memorySize:256,timeout:cdk.Duration.seconds(6),
  logGroup:new logs.LogGroup(stack,'IntakeLogs',{retention:logs.RetentionDays.ONE_WEEK}),environment:{REQUESTS_TABLE:requests.tableName}});
handler.addToRolePolicy(new iam.PolicyStatement({actions:['dynamodb:PutItem','dynamodb:GetItem'],resources:[requests.tableArn]}));
handler.addToRolePolicy(new iam.PolicyStatement({actions:['dynamodb:Query'],resources:[requests.tableArn+'/index/QueueOrder']}));
const service=new api.HttpApi(stack,'IntakeApi',{corsPreflight:{allowOrigins:[siteUrl],allowMethods:[api.CorsHttpMethod.GET,api.CorsHttpMethod.POST,api.CorsHttpMethod.PATCH],allowHeaders:['authorization','content-type'],maxAge:cdk.Duration.hours(1)}});
const auto=service.defaultStage.node.defaultChild;
auto.defaultRouteSettings={throttlingBurstLimit:20,throttlingRateLimit:8};
const jwt=new auth.HttpJwtAuthorizer('OperatorAuth',`https://cognito-idp.${stack.region}.amazonaws.com/${operator.userPoolId}`,{jwtAudience:[client.userPoolClientId]});
const integration=new integrations.HttpLambdaIntegration('IntakeIntegration',handler);
service.addRoutes({path:'/requests',methods:[api.HttpMethod.POST],integration});
service.addRoutes({path:'/admin/requests',methods:[api.HttpMethod.GET],integration,authorizer:jwt,authorizationScopes:['openid']});
service.addRoutes({path:'/admin/requests/{id}',methods:[api.HttpMethod.PATCH],integration,authorizer:jwt,authorizationScopes:['openid']});
new s3deploy.BucketDeployment(stack,'PublishFrontend',{sources:[s3deploy.Source.asset(path.join(__dirname,'../web')),s3deploy.Source.jsonData('config.json',{apiBase:service.apiEndpoint,clientId:client.userPoolClientId,authOrigin:loginOrigin})],destinationBucket:web,distribution:site,distributionPaths:['/*'],retainOnDelete:true,prune:false});
for(const [name,value] of Object.entries({SiteUrl:siteUrl,ApiUrl:service.apiEndpoint,UserPoolId:operator.userPoolId,OperatorGroup:'operators',LoginDomain:loginDomain.domainName,RequestAlertsTopicArn:alerts.topicArn}))new cdk.CfnOutput(stack,name,{value});
