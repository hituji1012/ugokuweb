import {SNSClient, PublishCommand} from '@aws-sdk/client-sns';
import {createNotifier} from './core.mjs';

const sns = new SNSClient({});
export const handler = createNotifier({
 publish: ({subject, message}) => sns.send(new PublishCommand({
  TopicArn: process.env.REQUEST_ALERTS_TOPIC,
  Subject: subject,
  Message: message,
 }))
});
