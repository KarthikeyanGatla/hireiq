import cron from 'node-cron';

export function initScheduler() {
  const sendTime = process.env.SUMMARY_SEND_TIME || '18:00';
  const [hour, minute] = sendTime.split(':');

  console.log(`[Scheduler] Initializing cron job for ${hour}:${minute} daily`);

  cron.schedule(`${minute} ${hour} * * *`, async () => {
    console.log('[Scheduler] Running daily summary job...');
    
    try {
      // Note: Assumes server is running locally on port 3000
      const res = await fetch('http://localhost:3000/api/summary/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isCron: true })
      });
      if (res.ok) {
        console.log('[Scheduler] Summary sent successfully');
      } else {
        console.error('[Scheduler] Failed to send summary');
      }
    } catch (err) {
      console.error('[Scheduler] Error calling summary API:', err);
    }
  });
}

// Support running as standalone script
if (require.main === module) {
  initScheduler();
}

