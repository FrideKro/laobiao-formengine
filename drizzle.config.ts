import type { Config } from "drizzle-kit";
import { databaseConfig } from "./src/lib/db/database.config";

function getDrizzleConfig(): Config {
  const baseConfig = {
    schema: "./src/lib/db/schema.ts",
    out: "./src/lib/db/migrations",
  };

  switch (databaseConfig.type) {
    case "postgresql":
      return {
        ...baseConfig,
        dialect: "postgresql",
        dbCredentials: {
          host: databaseConfig.postgresql?.host,
          port: databaseConfig.postgresql?.port,
          database: databaseConfig.postgresql?.database,
          user: databaseConfig.postgresql?.user,
          password: process.env.PG_PASSWORD,
        },
      };
    case "mysql":
      return {
        ...baseConfig,
        dialect: "mysql",
        dbCredentials: {
          host: databaseConfig.mysql?.host,
          port: databaseConfig.mysql?.port,
          database: databaseConfig.mysql?.database,
          user: databaseConfig.mysql?.user,
          password: process.env.MYSQL_PASSWORD,
        },
      };
    default:
      return {
        ...baseConfig,
        dialect: "sqlite",
        dbCredentials: {
          url: databaseConfig.sqlite?.path,
        },
      };
  }
}

export default getDrizzleConfig();
