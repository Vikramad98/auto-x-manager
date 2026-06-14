import cron from 'node-cron';
import { config } from '../config/config';
import { runTweetAgent } from '../agents/tweetAgent';
import { runEngagementAgent } from '../agents/engagementAgent';
import { runGrowthAgent } from '../agents/growthAgent';

function safeRun(name: string, fn: () => Promise<void>): () => void {
  return () => {
    fn().catch(err => console.error(`[Scheduler] ${name} failed:`, err));
  };
}

export function startScheduler(): void {
  console.log('[Scheduler] Starting cron jobs...');

  cron.schedule(config.agent.tweetCron, safeRun('TweetAgent', runTweetAgent), {
    timezone: 'UTC',
  });
  console.log(`[Scheduler] TweetAgent scheduled: ${config.agent.tweetCron}`);

  cron.schedule(config.agent.engagementCron, safeRun('EngagementAgent', runEngagementAgent), {
    timezone: 'UTC',
  });
  console.log(`[Scheduler] EngagementAgent scheduled: ${config.agent.engagementCron}`);

  cron.schedule(config.agent.growthCron, safeRun('GrowthAgent', runGrowthAgent), {
    timezone: 'UTC',
  });
  console.log(`[Scheduler] GrowthAgent scheduled: ${config.agent.growthCron}`);
}
