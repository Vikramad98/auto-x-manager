import dotenv from 'dotenv';
dotenv.config();

function requireEnv(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required env var: ${key}`);
  return val;
}

export const config = {
  x: {
    appKey: requireEnv('X_APP_KEY'),
    appSecret: requireEnv('X_APP_SECRET'),
    accessToken: requireEnv('X_ACCESS_TOKEN'),
    accessSecret: requireEnv('X_ACCESS_SECRET'),
    bearerToken: requireEnv('X_BEARER_TOKEN'),
    username: requireEnv('X_USERNAME'),
  },
  anthropic: {
    apiKey: requireEnv('ANTHROPIC_API_KEY'),
  },
  agent: {
    tweetCron: process.env.TWEET_CRON_SCHEDULE ?? '0 9,17 * * *',
    engagementCron: process.env.ENGAGEMENT_CRON_SCHEDULE ?? '*/30 * * * *',
    growthCron: process.env.GROWTH_CRON_SCHEDULE ?? '0 */4 * * *',
    maxRepliesPerRun: parseInt(process.env.MAX_REPLIES_PER_RUN ?? '10', 10),
    maxFollowsPerDay: parseInt(process.env.MAX_FOLLOWS_PER_DAY ?? '50', 10),
    nicheKeywords: (process.env.NICHE_KEYWORDS ?? 'AI,technology').split(',').map(k => k.trim()),
    persona: process.env.ACCOUNT_PERSONA ?? 'A tech enthusiast sharing insights on AI and software.',
  },
};
