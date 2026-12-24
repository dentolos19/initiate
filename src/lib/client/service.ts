import { z } from "zod";

import { type OrderInvoice, orderInvoiceSchema } from "#/lib/client/orders";
import { type BackendRequests, toQuery } from "#/lib/client/request";
import {
  type Service,
  type ServicePlan,
  servicePlanSchema,
  type ServiceReview,
  serviceReviewSchema,
  serviceSchema,
} from "#/lib/client/schema";

export default function createServiceClient(requests: BackendRequests) {
  return {
    searchServices: async (query: string, page = 1, limit = 10): Promise<Service[]> => {
      const response = await requests.get(`/service/search?${toQuery({ query, page, limit })}`);
      return serviceSchema.array().parse(response);
    },

    latestServices: async (page = 1, limit = 10): Promise<Service[]> => {
      const response = await requests.get(`/service/latest?${toQuery({ page, limit })}`);
      return serviceSchema.array().parse(response);
    },

    popularServices: async (page = 1, limit = 10): Promise<Service[]> => {
      const response = await requests.get(`/service/popular?${toQuery({ page, limit })}`);
      return serviceSchema.array().parse(response);
    },

    relevantServices: async (page = 1, limit = 10): Promise<Service[]> => {
      const response = await requests.get(`/service/relevant?${toQuery({ page, limit })}`);
      return serviceSchema.array().parse(response);
    },

    similarServices: async (id: string): Promise<Service[]> => {
      const response = await requests.get(`/service/${id}/similar`);
      return serviceSchema.array().parse(response);
    },

    // Services

    createService: async (organizationId: string, data: Record<string, unknown>): Promise<Service> => {
      const response = await requests.post("/service", {
        ...data,
        organizationId,
      });
      return serviceSchema.parse(response);
    },

    updateService: async (id: string, data: Record<string, unknown>): Promise<Service> => {
      const response = await requests.put(`/service/${id}`, data);
      return serviceSchema.parse(response);
    },

    getService: async (id: string): Promise<Service> => {
      const response = await requests.get(`/service/${id}`);
      return serviceSchema.parse(response);
    },

    deleteService: async (id: string): Promise<void> => {
      await requests.delete(`/service/${id}`);
    },

    likeService: async (id: string): Promise<void> => {
      await requests.post(`/service/${id}/like`);
    },

    unlikeService: async (id: string): Promise<void> => {
      await requests.post(`/service/${id}/unlike`);
    },

    // Service Plans

    createServicePlan: async (serviceId: string, data: Record<string, unknown>): Promise<ServicePlan> => {
      const response = await requests.post(`/service/${serviceId}/plans`, data);
      return servicePlanSchema.parse(response);
    },

    updateServicePlan: async (
      serviceId: string,
      planId: string,
      data: Record<string, unknown>,
    ): Promise<ServicePlan> => {
      const response = await requests.put(`/service/${serviceId}/plans/${planId}`, data);
      return servicePlanSchema.parse(response);
    },

    getServicePlan: async (serviceId: string, planId: string): Promise<ServicePlan> => {
      const response = await requests.get(`/service/${serviceId}/plans/${planId}`);
      return servicePlanSchema.parse(response);
    },

    deleteServicePlan: async (serviceId: string, planId: string): Promise<void> => {
      await requests.delete(`/service/${serviceId}/plans/${planId}`);
    },

    orderServicePlan: async (
      serviceId: string,
      planId: string,
      data: Record<string, unknown>,
    ): Promise<{ message: string; order: Record<string, unknown>; invoice: OrderInvoice }> => {
      const response = await requests.post(`/service/${serviceId}/plans/${planId}/order`, data);
      return z
        .object({ message: z.string(), order: z.record(z.string(), z.unknown()), invoice: orderInvoiceSchema })
        .parse(response);
    },

    getServicePlans: async (serviceId: string): Promise<ServicePlan[]> => {
      const response = await requests.get(`/service/${serviceId}/plans`);
      return servicePlanSchema.array().parse(response);
    },

    // Service Reviews

    createServiceReview: async (serviceId: string, data: Record<string, unknown>): Promise<ServiceReview> => {
      const response = await requests.post(`/service/${serviceId}/reviews`, data);
      return serviceReviewSchema.parse(response);
    },

    updateServiceReview: async (
      serviceId: string,
      reviewId: string,
      data: Record<string, unknown>,
    ): Promise<ServiceReview> => {
      const response = await requests.put(`/service/${serviceId}/reviews/${reviewId}`, data);
      return serviceReviewSchema.parse(response);
    },

    getServiceReviews: async (serviceId: string): Promise<ServiceReview[]> => {
      const response = await requests.get(`/service/${serviceId}/reviews`);
      return serviceReviewSchema.array().parse(response);
    },

    deleteServiceReview: async (serviceId: string, reviewId: string): Promise<void> => {
      await requests.delete(`/service/${serviceId}/reviews/${reviewId}`);
    },
  };
}
