import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const templates = sqliteTable(
  "templates",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    docType: text("doc_type").notNull(),
    docTitle: text("doc_title").notNull(),
    description: text("description"),
    category: text("category"),
    tags: text("tags").default("[]"),
    version: integer("version").default(1),
    status: text("status").default("draft"),
    schemaJson: text("schema_json").notNull(),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("templates_name_idx").on(table.name),
    index("templates_doc_type_idx").on(table.docType),
    index("templates_category_idx").on(table.category),
    index("templates_status_idx").on(table.status),
  ],
);

export type Template = typeof templates.$inferSelect;
export type NewTemplate = typeof templates.$inferInsert;
