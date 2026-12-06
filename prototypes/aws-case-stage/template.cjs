const fs=require('node:fs');
const Ref=x=>({Ref:x}), Att=(x,y)=>({'Fn::GetAtt':[x,y]}), Sub=x=>({'Fn::Sub':x});
const Name='UgokuwebCaseStage';
const spec={AWSTemplateFormatVersion:'2010-09-09',Description:'Isolated UGOKUWEB case workflow smoke test (no production resources).',Parameters:{
 TestEmail:{Type:'String',NoEcho:true,AllowedPattern:'[^@]+@[^@]+[.][^@]+'},
 VerifiedSender:{Type:'String',Default:'',AllowedPattern:'^$|[^@]+@[^@]+[.][^@]+'}
},Resources:{
 Data:{Type:'AWS::DynamoDB::Table',Properties:{BillingMode:'PAY_PER_REQUEST',AttributeDefinitions:[{AttributeName:'pk',AttributeType:'S'}],KeySchema:[{AttributeName:'pk',KeyType:'HASH'}],TimeToLiveSpecification:{AttributeName:'ttl',Enabled:true}}},
 Photos:{Type:'AWS::S3::Bucket',Properties:{PublicAccessBlockConfiguration:{BlockPublicAcls:true,BlockPublicPolicy:true,IgnorePublicAcls:true,RestrictPublicBuckets:true},BucketEncryption:{ServerSideEncryptionConfiguration:[{ServerSideEncryptionByDefault:{SSEAlgorithm:'AES256'}}]},LifecycleConfiguration:{Rules:[{Id:'TestOnly',Status:'Enabled',ExpirationInDays:14}]}}},
 Logs:{Type:'AWS::Logs::LogGroup',Properties:{LogGroupName:'/aws/lambda/ugokuweb-case-stage',RetentionInDays:7}},
 Role:{Type:'AWS::IAM::Role',Properties:{AssumeRolePolicyDocument:{Version:'2012-10-17',Statement:[{Effect:'Allow',Principal:{Service:'lambda.amazonaws.com'},Action:'sts:AssumeRole'}]},Policies:[{PolicyName:Name,PolicyDocument:{Version:'2012-10-17',Statement:[
 {Effect:'Allow',Action:['logs:CreateLogStream','logs:PutLogEvents'],Resource:Att('Logs','Arn')},
 {Effect:'Allow',Action:['dynamodb:GetItem','dynamodb:PutItem','dynamodb:DeleteItem'],Resource:Att('Data','Arn')},
 {Effect:'Allow',Action:['s3:GetObject','s3:PutObject'],Resource:Sub('${Photos.Arn}/cases/*')},
 {Effect:'Allow',Action:'ses:SendEmail',Resource:Sub('arn:${AWS::Partition}:ses:${AWS::Region}:${AWS::AccountId}:identity/*'),Condition:{StringEquals:{'ses:FromAddress':Ref('VerifiedSender')},'ForAllValues:StringEquals':{'ses:Recipients':[Ref('TestEmail')]}}}
 ]}}]}},
 Stage:{Type:'AWS::Lambda::Function',DependsOn:'Logs',Properties:{FunctionName:'ugokuweb-case-stage',Runtime:'nodejs22.x',Handler:'index.handler',Role:Att('Role','Arn'),MemorySize:256,Timeout:12,Code:{ZipFile:fs.readFileSync('index.cjs','utf8').replace("const templateThemes=require('./themes.cjs');",()=> 'const templateThemes='+JSON.stringify(require('./themes.cjs'))+';').replace(/^[\t ]+(?=\S)/gm,'').replace(/^\s*\/\/[^\n]*\n/gm,'')},Environment:{Variables:{TABLE_NAME:Ref('Data'),BUCKET_NAME:Ref('Photos'),SENDER:Ref('VerifiedSender'),TEST_EMAIL:Ref('TestEmail')}}}},
 Endpoint:{Type:'AWS::Lambda::Url',Properties:{AuthType:'NONE',TargetFunctionArn:Att('Stage','Arn')}},
 AllowUrl:{Type:'AWS::Lambda::Permission',Properties:{Action:'lambda:InvokeFunctionUrl',FunctionName:Ref('Stage'),Principal:'*',FunctionUrlAuthType:'NONE'}},
 AllowViaUrl:{Type:'AWS::Lambda::Permission',Properties:{Action:'lambda:InvokeFunction',FunctionName:Ref('Stage'),Principal:'*',InvokedViaFunctionUrl:true}}
},Outputs:{StageUrl:{Value:Att('Endpoint','FunctionUrl')},FunctionName:{Value:Ref('Stage')}}};
fs.writeFileSync('template.json',JSON.stringify(spec));
