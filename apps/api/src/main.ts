import { ValidationPipe, VersioningType } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { AppConfigService } from "./config/app-config.service";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: false });
  const config = app.get(AppConfigService);

  app.enableShutdownHooks();
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      contentSecurityPolicy: config.isProduction ? undefined : false,
    }),
  );

  app.enableVersioning({ type: VersioningType.URI, defaultVersion: "2" });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const allowed = config.allowedOrigins;
  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Non-browser clients (curl, mobile apps) send no Origin header.
      if (!origin) return callback(null, true);

      try {
        const { hostname } = new URL(origin);
        if (!config.isProduction) {
          const devHosts = ["localhost", "127.0.0.1"];
          if (devHosts.includes(hostname) || hostname.startsWith("192.168.")) {
            return callback(null, true);
          }
        }
        const ok = allowed.some((entry) => {
          try {
            const entryHost = entry.includes("://") ? new URL(entry).hostname : entry;
            return hostname === entryHost || hostname.endsWith(`.${entryHost}`);
          } catch {
            return false;
          }
        });
        return ok ? callback(null, true) : callback(new Error("Not allowed by CORS"), false);
      } catch {
        return callback(new Error("Invalid origin"), false);
      }
    },
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-API-Key",
      "X-Admin-Token",
      "X-Request-Id",
      "Accept",
      "Range",
    ],
    exposedHeaders: ["Content-Disposition", "Content-Range", "X-Request-Id"],
    credentials: false,
    maxAge: 3600,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle("Vidyoza API v2")
    .setDescription(
      "Robust social media download engine — media info, download jobs with live SSE progress, secure file delivery.",
    )
    .setVersion("2.0.0")
    .addApiKey({ type: "apiKey", in: "header", name: "X-API-Key" }, "api-key")
    .addApiKey({ type: "apiKey", in: "header", name: "X-Admin-Token" }, "admin-token")
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("docs", app, document, {
    swaggerOptions: { persistAuthorization: true, tagsSorter: "alpha" },
  });

  await app.listen(config.port);
  // eslint-disable-next-line no-console
  console.log(`Vidyoza API v2 listening on http://localhost:${config.port} (docs at /docs)`);
}

void bootstrap();
