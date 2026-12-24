import { WorkflowEntrypoint, type WorkflowEvent, WorkflowStep } from "cloudflare:workers";

import { createDatabase, insertEmbedding } from "#/lib/database/database.server";
import { generateEmbedding } from "#/lib/server/integrations/embeddings";
import { getFullName } from "#/lib/utils";

/** Rebuilds the search index. A step that throws is tried again, so failures are not caught here. */
export class Synchronizer extends WorkflowEntrypoint<Env, unknown> {
  async run(_event: Readonly<WorkflowEvent<unknown>>, step: WorkflowStep) {
    const database = createDatabase(this.env.DATABASE);

    const index = async (tableName: string, id: string, ...texts: (string | null)[]) => {
      if (!texts.some((text) => text?.trim())) return;
      await insertEmbedding(tableName, id, await generateEmbedding(...texts), this.env.VECTORIZE);
    };

    const services = await step.do("Get Services", () =>
      database.query.service.findMany({
        columns: { description: true, id: true, name: true, tagline: true },
      }),
    );
    for (const service of services) {
      await step.do(`Synchronize Service Embedding: ${service.id}`, () =>
        index("service", service.id, service.name, service.tagline, service.description),
      );
    }

    const users = await step.do("Get Users", () =>
      database.query.user.findMany({
        columns: { description: true, firstName: true, id: true, lastName: true, tagline: true },
      }),
    );
    for (const user of users) {
      await step.do(`Synchronize User Embedding: ${user.id}`, () =>
        index("user", user.id, getFullName(user), user.tagline, user.description),
      );
    }

    const organizations = await step.do("Get Organizations", () =>
      database.query.organization.findMany({
        columns: { description: true, id: true, name: true, tagline: true },
      }),
    );
    for (const organization of organizations) {
      await step.do(`Synchronize Organization Embedding: ${organization.id}`, () =>
        index("organization", organization.id, organization.name, organization.tagline, organization.description),
      );
    }
  }
}
