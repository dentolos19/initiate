import { type Order, orderSchema, orderStatisticsSchema } from "#/lib/client/orders";
import { type BackendRequests, toQuery } from "#/lib/client/request";
import {
  type OrderStatus,
  type Organization,
  type OrganizationReview,
  organizationReviewSchema,
  organizationSchema,
  type Service,
  serviceSchema,
} from "#/lib/client/schema";

export default function createOrganizationClient(requests: BackendRequests) {
  return {
    searchOrganizations: async (query: string, page = 1, limit = 10): Promise<Organization[]> => {
      const response = await requests.get(`/organization/search?${toQuery({ query, page, limit })}`);
      return organizationSchema.array().parse(response);
    },

    getOrganization: async (id = "current"): Promise<Organization> => {
      const response = await requests.get(`/organization/${id}`);
      return organizationSchema.parse(response);
    },

    updateOrganization: async (id = "current", data: Record<string, unknown>): Promise<Organization> => {
      const response = await requests.put(`/organization/${id}`, data);
      return organizationSchema.parse(response);
    },

    getOrganizationServices: async (id = "current"): Promise<Service[]> => {
      const response = await requests.get(`/organization/${id}/services`);
      return serviceSchema.array().parse(response);
    },

    getOrganizationOrders: async (id = "current", filter?: OrderStatus): Promise<Order[]> => {
      const response = await requests.get(`/organization/${id}/orders?${toQuery({ filter })}`);
      return orderSchema.array().parse(response);
    },

    getOrganizationOrderStatistics: async (id = "current") => {
      const response = await requests.get(`/organization/${id}/orders/statistics`);
      return orderStatisticsSchema.parse(response);
    },

    likeOrganization: async (id: string): Promise<Organization> => {
      const response = await requests.post(`/organization/${id}/like`);
      return organizationSchema.parse(response);
    },

    unlikeOrganization: async (id: string): Promise<Organization> => {
      const response = await requests.post(`/organization/${id}/unlike`);
      return organizationSchema.parse(response);
    },

    // Organization Reviews

    createOrganizationReview: async (id: string, data: Record<string, unknown>): Promise<OrganizationReview> => {
      const response = await requests.post(`/organization/${id}/reviews`, data);
      return organizationReviewSchema.parse(response);
    },

    updateOrganizationReview: async (
      id: string,
      reviewId: string,
      data: Record<string, unknown>,
    ): Promise<OrganizationReview> => {
      const response = await requests.put(`/organization/${id}/reviews/${reviewId}`, data);
      return organizationReviewSchema.parse(response);
    },

    deleteOrganizationReview: async (id: string, reviewId: string): Promise<void> => {
      await requests.delete(`/organization/${id}/reviews/${reviewId}`);
    },

    getOrganizationReviews: async (id: string): Promise<OrganizationReview[]> => {
      const response = await requests.get(`/organization/${id}/reviews`);
      return organizationReviewSchema.array().parse(response);
    },
  };
}
