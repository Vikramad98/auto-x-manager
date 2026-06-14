import { postTweet } from '../services/xClient';
import { generateTweet, selectTweetTopic } from '../services/claudeClient';
import { recordTweet, getRecentTweetTopics } from '../db/database';
import { config } from '../config/config';

export async function runTweetAgent(): Promise<void> {
  console.log('[TweetAgent] Starting scheduled tweet generation...');

  const recentTopics = getRecentTweetTopics(5);
  const topic = await selectTweetTopic(config.agent.nicheKeywords, recentTopics);
  console.log(`[TweetAgent] Selected topic: ${topic}`);

  const tweetText = await generateTweet(topic, recentTopics);
  console.log(`[TweetAgent] Generated tweet (${tweetText.length} chars): ${tweetText}`);

  const tweetId = await postTweet(tweetText);
  console.log(`[TweetAgent] Posted tweet: ${tweetId}`);

  recordTweet(tweetId, tweetText, topic);
  console.log('[TweetAgent] Done.');
}
