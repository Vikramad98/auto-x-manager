import { getMentions, replyToTweet, likeTweet } from '../services/xClient';
import { generateReply } from '../services/claudeClient';
import { hasRepliedTo, recordReply, logEngagement } from '../db/database';
import { config } from '../config/config';

export async function runEngagementAgent(): Promise<void> {
  console.log('[EngagementAgent] Checking mentions...');

  const mentions = await getMentions();
  if (mentions.length === 0) {
    console.log('[EngagementAgent] No new mentions.');
    return;
  }

  let repliedCount = 0;

  for (const mention of mentions) {
    if (repliedCount >= config.agent.maxRepliesPerRun) break;
    if (hasRepliedTo(mention.id)) continue;

    const authorId = mention.author_id ?? '';
    console.log(`[EngagementAgent] Replying to mention ${mention.id} from ${authorId}`);

    try {
      await likeTweet(mention.id);
      logEngagement('like', mention.id);

      const replyText = await generateReply(
        mention.text,
        authorId,
      );

      const replyId = await replyToTweet(mention.id, replyText);
      recordReply(mention.id, replyId, authorId);
      logEngagement('reply', mention.id, { replyId, text: replyText });

      console.log(`[EngagementAgent] Replied ${replyId}: ${replyText}`);
      repliedCount++;

      await sleep(3000);
    } catch (err) {
      console.error(`[EngagementAgent] Error replying to ${mention.id}:`, err);
    }
  }

  console.log(`[EngagementAgent] Replied to ${repliedCount} mentions.`);
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
