import { searchTweets, followUser, likeTweet } from '../services/xClient';
import { assessEngagementOpportunity, generateGrowthComment } from '../services/claudeClient';
import { recordFollow, getFollowCountToday, logEngagement } from '../db/database';
import { config } from '../config/config';
import { replyToTweet } from '../services/xClient';

export async function runGrowthAgent(): Promise<void> {
  console.log('[GrowthAgent] Starting organic growth cycle...');

  const followsToday = getFollowCountToday();
  if (followsToday >= config.agent.maxFollowsPerDay) {
    console.log(`[GrowthAgent] Daily follow limit reached (${followsToday}/${config.agent.maxFollowsPerDay}). Skipping.`);
    return;
  }

  const keyword = config.agent.nicheKeywords[Math.floor(Math.random() * config.agent.nicheKeywords.length)];
  const query = `${keyword} -is:retweet lang:en`;

  console.log(`[GrowthAgent] Searching for: ${query}`);
  const tweets = await searchTweets(query, 15);

  let followCount = 0;
  let commentCount = 0;
  const followBudget = Math.min(5, config.agent.maxFollowsPerDay - followsToday);

  for (const tweet of tweets) {
    if (!tweet.author_id) continue;

    const shouldEngage = await assessEngagementOpportunity(tweet.text, tweet.author_id);
    if (!shouldEngage) continue;

    try {
      await likeTweet(tweet.id);
      logEngagement('like', tweet.id, { source: 'growth' });

      if (commentCount < 3) {
        const comment = await generateGrowthComment(tweet.text, tweet.author_id);
        const replyId = await replyToTweet(tweet.id, comment);
        logEngagement('growth_comment', tweet.id, { replyId, comment });
        console.log(`[GrowthAgent] Commented on ${tweet.id}: ${comment}`);
        commentCount++;
      }

      if (followCount < followBudget) {
        await followUser(tweet.author_id);
        recordFollow(tweet.author_id, tweet.author_id);
        logEngagement('follow', tweet.author_id);
        console.log(`[GrowthAgent] Followed user ${tweet.author_id}`);
        followCount++;
      }

      await sleep(5000);
    } catch (err) {
      console.error(`[GrowthAgent] Error engaging with tweet ${tweet.id}:`, err);
    }
  }

  console.log(`[GrowthAgent] Cycle complete — followed: ${followCount}, commented: ${commentCount}`);
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
