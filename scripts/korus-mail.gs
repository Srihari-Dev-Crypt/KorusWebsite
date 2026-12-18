// KORUS • paste this entire file into a private standalone Apps Script.
// Run setupKorusMail once from the editor. Only doPost handles web requests.
function setupKorusMail() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('KORUS_MAIL_SECRET')) {
    props.setProperty('KORUS_MAIL_SECRET', Utilities.getUuid() + Utilities.getUuid());
  }
  console.log('Ready. Remaining recipient quota: ' + MailApp.getRemainingDailyQuota());
}

function doPost(e) {
  const reply = ok => ContentService.createTextOutput(JSON.stringify({ok:ok}))
    .setMimeType(ContentService.MimeType.JSON);
  try {
    const raw = e.postData.contents;
    if (raw.length > 16000) return reply(false);
    const {payload,signature} = JSON.parse(raw);
    const props = PropertiesService.getScriptProperties();
    const key = props.getProperty('KORUS_MAIL_SECRET');
    if (!key || typeof payload !== 'string' || typeof signature !== 'string') return reply(false);
    const expected = Utilities.base64Encode(
      Utilities.computeHmacSha256Signature(payload, key, Utilities.Charset.UTF_8));
    if (signature.length !== expected.length) return reply(false);
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
    if (diff) return reply(false);
    const {id,ts,subject,text} = JSON.parse(payload);
    if (!Number.isSafeInteger(ts) || Math.abs(Date.now()-ts)>300000 ||
        typeof id !== 'string' || !/^(booking|complaint)-[a-f0-9-]{36}$/.test(id) ||
        typeof text !== 'string' || !text || text.length > 9000 ||
        !['KORUS | Practice booking awaiting approval','KORUS | Practice booking confirmed',
          'KORUS | Member complaint'].includes(subject)) return reply(false);
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(5000)) return reply(false);
    try {
      const now = Date.now();
      const sent = props.getProperties();
      const marker = 'sent.' + id;
      if (Number(sent[marker]) > now-86400000) return reply(true);
      for (const name in sent) {
        if (name.startsWith('sent.') && Number(sent[name]) < now-86400000) props.deleteProperty(name);
      }
      // Leave some capacity for bookings even if the public form is busy.
      if (MailApp.getRemainingDailyQuota() <= (id.startsWith('complaint-') ? 10 : 0)) return reply(false);
      MailApp.sendEmail({to:'korus.ksac@gmail.com', name:'KORUS Website', subject:subject, body:text});
      props.setProperty(marker,String(now));
      return reply(true);
    } finally {
      lock.releaseLock();
    }
  } catch {
    return reply(false);
  }
}
