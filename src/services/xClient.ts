import { TwitterApi, TweetV2, UserV2, TweetV2PaginableTimelineParams } from 'twitter-api-v2';
import { config } from '../config/config';

let client: TwitterApi;
let readOnlyClient: TwitterApi;

function getClient(): TwitterApi {
  if (!client) {
    client = new TwitterApi({
      appKey: config.x.appKey,
      appSecret: config.x.appSecret,
      accessToken: config.x.accessToken,
      accessSecret: config.x.accessSecret,
    });
  }
  return client;
}

function getReadClient(): TwitterApi {
  if (!readOnlyClient) {
    readOnlyClient = new TwitterApi(config.x.bearerToken);
  }
  return readOnlyClient;
}

export async function postTweet(text: string): Promise<string> {
  const result = await getClient().v2.tweet(text);
  return result.data.id;
}

export async function replyToTweet(tweetId: string, text: string): Promise<string> {
  const result = await getClient().v2.reply(text, tweetId);
  return result.data.id;
}

export async function getMentions(sinceId?: string): Promise<TweetV2[]> {
  const me = await getClient().v2.me();
  const params: Partial<TweetV2PaginableTimelineParams> = {
    max_results: 20,
    'tweet.fields': ['author_id', 'text', 'created_at', 'conversation_id'],
  };
  if (sinceId) params.since_id = sinceId;

  const timeline = await getClient().v2.userMentionTimeline(me.data.id, params);
  return timeline.data?.data ?? [];
}

export async function likeTweet(tweetId: string): Promise<void> {
  const me = await getClient().v2.me();
  await getClient().v2.like(me.data.id, tweetId);
}

export async function searchTweets(query: string, maxResults = 10): Promise<TweetV2[]> {
  const result = await getReadClient().v2.search(query, {
    max_results: maxResults,
    'tweet.fields': ['author_id', 'public_metrics', 'created_at'],
    expansions: ['author_id'],
  });
  return result.data?.data ?? [];
}

export async function followUser(userId: string): Promise<void> {
  const me = await getClient().v2.me();
  await getClient().v2.follow(me.data.id, userId);
}

export async function getUserByUsername(username: string): Promise<UserV2 | null> {
  try {
    const result = await getReadClient().v2.userByUsername(username, {
      'user.fields': ['public_metrics', 'description'],
    });
    return result.data ?? null;
  } catch {
    return null;
  }
}

export async function getTweetReplies(tweetId: string): Promise<TweetV2[]> {
  const result = await getReadClient().v2.search(`conversation_id:${tweetId}`, {
    max_results: 10,
    'tweet.fields': ['author_id', 'text', 'created_at'],
  });
  return result.data?.data ?? [];
}

export async function getMyUserId(): Promise<string> {
  const me = await getClient().v2.me();
  return me.data.id;
}
