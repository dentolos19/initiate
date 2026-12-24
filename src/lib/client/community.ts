import { z } from "zod";

import { type BackendRequests, toQuery } from "#/lib/client/request";
import { organizationSchema, stringArraySchema, userSchema } from "#/lib/client/schema";

export const communityPostSchema = z.object({
  id: z.string(),
  userId: z.string(),
  organizationId: z.string().nullish(),
  imageUrl: z.string().nullish(),
  bannerUrl: z.string().nullish(),
  title: z.string(),
  excerpt: z.string().nullish(),
  content: z.string(),
  tags: stringArraySchema,
  type: z.string().default("general"),
  budget: z.number().nullish(),
  deadline: z.string().datetime().nullish(),
  comments: z.number().default(0),
  likes: z.number().default(0),
  liked: z.boolean().default(false),
  updatedAt: z.string().datetime(),
  createdAt: z.string().datetime(),

  // Relationships
  user: userSchema,
  organization: organizationSchema.nullish(),
});

const communityCommentBaseSchema = z.object({
  id: z.string(),
  userId: z.string(),
  postId: z.string(),
  commentId: z.string().nullish(),
  content: z.string(),
  updatedAt: z.string().datetime(),
  createdAt: z.string().datetime(),

  // Relationships
  user: userSchema,
  replyingTo: userSchema.nullish(),
});

export type CommunityComment = z.infer<typeof communityCommentBaseSchema> & { replies?: CommunityComment[] | null };
export const communityCommentSchema: z.ZodType<CommunityComment> = communityCommentBaseSchema.extend({
  replies: z.lazy(() => communityCommentSchema.array()).nullish(),
});

export const communityProposalSchema = z.object({
  id: z.string(),
  postId: z.string(),
  userId: z.string(),
  organizationId: z.string(),
  status: z.string().default("proposal"),
  title: z.string(),
  content: z.string(),
  duration: z.number().nullish(),
  cost: z.number().nullish(),
  updatedAt: z.string().datetime(),
  createdAt: z.string().datetime(),

  // Relationships
  user: userSchema,
  organization: organizationSchema,
});

export type CommunityPost = z.infer<typeof communityPostSchema>;
export type CommunityProposal = z.infer<typeof communityProposalSchema>;

export default function createCommunityClient(requests: BackendRequests) {
  return {
    latestPosts: async (page = 1, limit = 10): Promise<CommunityPost[]> => {
      const response = await requests.get(`/community/latest?${toQuery({ page, limit })}`);
      return communityPostSchema.array().parse(response);
    },

    problemPosts: async (page = 1, limit = 10): Promise<CommunityPost[]> => {
      const response = await requests.get(`/community/problems?${toQuery({ page, limit })}`);
      return communityPostSchema.array().parse(response);
    },

    popularPosts: async (page = 1, limit = 10): Promise<CommunityPost[]> => {
      const response = await requests.get(`/community/popular?${toQuery({ page, limit })}`);
      return communityPostSchema.array().parse(response);
    },

    followedPosts: async (page = 1, limit = 10): Promise<CommunityPost[]> => {
      const response = await requests.get(`/community/feed/following?${toQuery({ page, limit })}`);
      return communityPostSchema.array().parse(response);
    },

    createPost: async (data: Record<string, unknown>): Promise<CommunityPost> => {
      const response = await requests.post("/community", data);
      return communityPostSchema.parse(response);
    },

    getPost: async (id: string): Promise<CommunityPost> => {
      const response = await requests.get(`/community/${id}`);
      return communityPostSchema.parse(response);
    },

    updatePost: async (id: string, data: Record<string, unknown>): Promise<CommunityPost> => {
      const response = await requests.put(`/community/${id}`, data);
      return communityPostSchema.parse(response);
    },

    deletePost: async (id: string): Promise<void> => {
      await requests.delete(`/community/${id}`);
    },

    likePost: async (id: string): Promise<void> => {
      await requests.post(`/community/${id}/like`);
    },

    unlikePost: async (id: string): Promise<void> => {
      await requests.post(`/community/${id}/unlike`);
    },

    // Comments

    getCommentThread: async (
      postId: string,
    ): Promise<{
      comments: CommunityComment[];
      totalCount: number;
    }> => {
      const response = await requests.get(`/community/${postId}/comments/thread`);
      return z
        .object({
          comments: z.array(communityCommentSchema),
          totalCount: z.number(),
        })
        .parse(response);
    },

    postComment: async (postId: string, content: string): Promise<CommunityComment> => {
      const response = await requests.post(`/community/${postId}/comments`, {
        content,
      });
      return communityCommentSchema.parse(response);
    },

    updateComment: async (commentId: string, content: string): Promise<CommunityComment> => {
      const response = await requests.put(`/community/comments/${commentId}`, {
        content,
      });
      return communityCommentSchema.parse(response);
    },

    replyToComment: async (postId: string, commentId: string, content: string): Promise<CommunityComment> => {
      const response = await requests.post(`/community/${postId}/comments/${commentId}/reply`, {
        content,
      });
      return communityCommentSchema.parse(response);
    },

    deleteComment: async (commentId: string): Promise<{ message: string }> => {
      const response = await requests.delete(`/community/_/comments/${commentId}`);
      return z.object({ message: z.string() }).parse(response);
    },

    // Topics

    getTopTopics: async (): Promise<string[]> => {
      const response = await requests.get("/community/topics");
      return z.string().array().parse(response);
    },

    getFollowedTopics: async (): Promise<string[]> => {
      const response = await requests.get("/community/me/following");
      return z.string().array().parse(response);
    },

    getPostsByTopic: async (topic: string, page = 1, limit = 10): Promise<CommunityPost[]> => {
      const response = await requests.get(`/community/topic/${topic}?${toQuery({ page, limit })}`);
      return communityPostSchema.array().parse(response);
    },

    followTopic: async (tag: string): Promise<void> => {
      await requests.post(`/community/topic/${tag}/follow`);
    },

    unfollowTopic: async (tag: string): Promise<void> => {
      await requests.post(`/community/topic/${tag}/unfollow`);
    },

    isFollowingTopic: async (tag: string): Promise<boolean> => {
      const response = await requests.get(`/community/topic/${tag}/following-status`);
      return z.object({ following: z.boolean() }).parse(response).following;
    },

    // Proposals

    getProposals: async (postId: string): Promise<CommunityProposal[]> => {
      const response = await requests.get(`/community/${postId}/proposals`);
      return communityProposalSchema.array().parse(response);
    },

    createProposal: async (postId: string, data: Record<string, unknown>): Promise<CommunityProposal> => {
      const response = await requests.post(`/community/${postId}/proposals`, data);
      return communityProposalSchema.parse(response);
    },

    updateProposal: async (proposalId: string, data: Record<string, unknown>): Promise<CommunityProposal> => {
      const response = await requests.put(`/community/proposals/${proposalId}`, data);
      return communityProposalSchema.parse(response);
    },

    deleteProposal: async (proposalId: string): Promise<{ message: string }> => {
      const response = await requests.delete(`/community/proposals/${proposalId}`);
      return z.object({ message: z.string() }).parse(response);
    },

    acceptProposal: async (proposalId: string): Promise<CommunityProposal> => {
      const response = await requests.patch(`/community/proposals/${proposalId}/status`, { status: "accepted" });
      return communityProposalSchema.parse(response);
    },

    rejectProposal: async (proposalId: string): Promise<CommunityProposal> => {
      const response = await requests.patch(`/community/proposals/${proposalId}/status`, { status: "rejected" });
      return communityProposalSchema.parse(response);
    },
  };
}
