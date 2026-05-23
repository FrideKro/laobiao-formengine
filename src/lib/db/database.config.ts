export interface DatabaseConfig {
  type: "sqlite" | "postgresql" | "mysql";

  sqlite?: {
    path: string;
  };

  postgresql?: {
    host: string;
    port: number;
    database: string;
    user: string;
  };

  mysql?: {
    host: string;
    port: number;
    database: string;
    user: string;
  };
}

export const databaseConfig: DatabaseConfig = {
  type: (process.env.DATABASE_TYPE as DatabaseConfig["type"]) || "sqlite",

  sqlite: {
    path: process.env.SQLITE_PATH || "./data/form-engine.db",
  },

  postgresql: {
    host: process.env.PG_HOST || "localhost",
    port: parseInt(process.env.PG_PORT || "5432", 10),
    database: process.env.PG_DATABASE || "form_engine",
    user: process.env.PG_USER || "postgres",
  },

  mysql: {
    host: process.env.MYSQL_HOST || "localhost",
    port: parseInt(process.env.MYSQL_PORT || "3306", 10),
    database: process.env.MYSQL_DATABASE || "form_engine",
    user: process.env.MYSQL_USER || "root",
  },
};
