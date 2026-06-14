import 'dotenv/config';
import { startScheduler } from './services/scheduler';
import { getDb } from './db/database';
import { runTweetAgent } from './agents/tweetAgent';
import { runEngagementAgent } from './agents/engagementAgent';
import { runGrowthAgent } from './agents/growthAgent';

async function main(): Promise<void> {
  console.log('=== Auto X Manager ===');

  // Initialize DB
  getDb();
  console.log('[Main] Database ready.');

  const args = process.argv.slice(2);

  if (args.includes('--tweet')) {
    await runTweetAgent();
    return;
  }
  if (args.includes('--engage')) {
    await runEngagementAgent();
    return;
  }
  if (args.includes('--grow')) {
    await runGrowthAgent();
    return;
  }
  if (args.includes('--run-all')) {
    await runTweetAgent();
    await runEngagementAgent();
    await runGrowthAgent();
    return;
  }

  // Default: start the scheduler (daemon mode)
  startScheduler();
  console.log('[Main] Agent running. Press Ctrl+C to stop.');

  process.on('SIGINT', () => {
    console.log('\n[Main] Shutting down gracefully...');
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    console.log('[Main] SIGTERM received. Exiting...');
    process.exit(0);
  });
}

main().catch(err => {
  console.error('[Main] Fatal error:', err);
  process.exit(1);
});
