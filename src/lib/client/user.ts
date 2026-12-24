import { z } from "zod";

import {
  type CommunityPost,
  communityPostSchema,
  type CommunityProposal,
  communityProposalSchema,
} from "#/lib/client/community";
import {
  type Order,
  type OrderInvoice,
  orderInvoiceSchema,
  orderSchema,
  orderStatisticsSchema,
} from "#/lib/client/orders";
import { type BackendRequests, toQuery } from "#/lib/client/request";
import {
  type OrderStatus,
  type Organization,
  organizationSchema,
  type Service,
  serviceSchema,
  sumSchema,
  type User,
  userSchema,
} from "#/lib/client/schema";

export default function createUserClient(requests: BackendRequests) {
  return {
    searchUsers: async (query: string, page = 1, limit = 10): Promise<User[]> => {
      const response = await requests.get(`/user/search?${toQuery({ query, page, limit })}`);
      return userSchema.array().parse(response);
    },

    getUser: async (id = "current"): Promise<User> => {
      const response = await requests.get(`/user/${id}`);
      return userSchema.parse(response);
    },

    updateUser: async (id: string, data: Record<string, unknown>): Promise<User> => {
      const response = await requests.put(`/user/${id}`, data);
      return userSchema.parse(response);
    },

    getUserOrganizations: async (id = "current"): Promise<Organization[]> => {
      const response = await requests.get(`/user/${id}/organizations`);
      return organizationSchema.array().parse(response);
    },

    getUserServices: async (id = "current", page = 1, limit = 10): Promise<Service[]> => {
      const response = await requests.get(`/user/${id}/services?${toQuery({ page, limit })}`);
      return serviceSchema.array().parse(response);
    },

    getUserOrders: async (id = "current", filter?: OrderStatus, page = 1, limit = 10): Promise<Order[]> => {
      const response = await requests.get(`/user/${id}/orders?${toQuery({ filter, page, limit })}`);
      return orderSchema.array().parse(response);
    },

    getUserOrderStatistics: async (id = "current") => {
      const response = await requests.get(`/user/${id}/orders/statistics`);
      return orderStatisticsSchema.parse(response);
    },

    getUserInvoices: async (id = "current", page = 1, limit = 10, status?: string): Promise<OrderInvoice[]> => {
      const response = await requests.get(`/user/${id}/invoices?${toQuery({ page, limit, status })}`);
      return orderInvoiceSchema.array().parse(response);
    },

    getUserInvoiceStatistics: async (id = "current") => {
      const response = await requests.get(`/user/${id}/invoices/statistics`);
      return z
        .object({
          totalInvoices: z.number(),
          draftInvoices: z.number(),
          openInvoices: z.number(),
          paidInvoices: z.number(),
          refundedInvoices: z.number(),
          amounts: z.object({
            open: sumSchema.array(),
            paid: sumSchema.array(),
            refunded: sumSchema.array(),
            total: sumSchema.array(),
          }),
        })
        .parse(response);
    },

    getUserPosts: async (id = "current", page = 1, limit = 10): Promise<CommunityPost[]> => {
      const response = await requests.get(`/user/${id}/posts?${toQuery({ page, limit })}`);
      return communityPostSchema.array().parse(response);
    },

    getUserProposals: async (id = "current", page = 1, limit = 10): Promise<CommunityProposal[]> => {
      const response = await requests.get(`/user/${id}/proposals?${toQuery({ page, limit })}`);
      return communityProposalSchema.array().parse(response);
    },

    followUser: async (id: string): Promise<User> => {
      const response = await requests.post(`/user/${id}/follow`);
      return userSchema.parse(response);
    },

    unfollowUser: async (id: string): Promise<User> => {
      const response = await requests.post(`/user/${id}/unfollow`);
      return userSchema.parse(response);
    },
  };
}
