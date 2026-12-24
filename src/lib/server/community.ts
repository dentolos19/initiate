import { database, insertEmbedding } from "#/lib/database/database.server";
import { postDetails, toPost } from "#/lib/database/query-fragments";
import { communityPost } from "#/lib/database/schema";
import { indexEmbeddings } from "#/lib/server/integrations/embeddings";

/** Loads a post after a change, and updates what search knows about it. */
export async function refreshPost(id: string, userId: string) {
  const post = await database.query.communityPost.findFirst({ ...postDetails(userId), where: { id } });
  if (!post) throw new Error("Community post was not found after it was saved.");

  await indexEmbeddings(
    (vector) => insertEmbedding("communityPost", post.id, vector),
    post.title,
    post.content,
    post.tags?.join(", "),
  );
  return toPost(post);
}

export async function createPost(values: typeof communityPost.$inferInsert) {
  const [created] = await database.insert(communityPost).values(values).returning({ id: communityPost.id });
  return refreshPost(created.id, values.userId);
}
