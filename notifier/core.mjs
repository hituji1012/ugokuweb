export const subject = 'UGOKUWEB：新しい制作相談';
export const message = 'UGOKUWEBに新しい制作相談が届きました。\n運営画面でご確認ください。\nhttps://ugokuweb.com/admin/\n\nこのメールには、お名前やメールアドレスなどの依頼者情報は含まれません。';

export function createNotifier({publish, report = console.error}) {
 return async event => {
  const batchItemFailures = [];
  for (const row of event.Records ?? []) {
   if (row.eventName !== 'INSERT') continue;
   const sequence = row.dynamodb?.SequenceNumber;
   if (!sequence) throw new Error('Missing DynamoDB sequence number');
   try {
    await publish({subject, message});
   } catch (error) {
    report('new_request_notification_failed', {name: error?.name ?? 'Error'});
    batchItemFailures.push({itemIdentifier: sequence});
   }
  }
  return {batchItemFailures};
 };
}
