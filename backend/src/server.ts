import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { errorHandler, requestTelemetry } from './api/middleware.js';
import { apiRouter } from './api/routes.js';
import { openApiSpec } from './api/swagger.js';
import { allowedOrigins, env } from './config/env.js';
import { logger } from './config/logger.js';
import { dbService } from './persistence/database.js';
import { ephemeralStore } from './persistence/redisStore.js';

export function createApp(): express.Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers (OWASP API8)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  // Strict CORS allowlist
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origen no autorizado por política CORS'));
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(requestTelemetry);

  // OpenAPI / Swagger UI (Entrega 2 mandatory Consola/Swagger link)
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, {
    customSiteTitle: 'DeudaJusta AI — Swagger OpenAPI 3.1'
  }));
  app.get('/api-docs.json', (_req, res) => {
    res.status(200).json(openApiSpec);
  });

  app.use(apiRouter);

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({
      error: 'NOT_FOUND',
      message: 'Recurso no encontrado. Consultá /api-docs para ver los endpoints disponibles.'
    });
  });

  app.use(errorHandler);
  return app;
}

async function bootstrap(): Promise<void> {
  await dbService.init();
  await ephemeralStore.init();

  // Periodic DB TTL purge every 5 minutes (Law 25.326 15-min retention)
  const purgeInterval = setInterval(() => {
    void dbService.purgeExpired();
  }, 300_000);
  purgeInterval.unref();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(
      {
        port: env.PORT,
        swaggerUrl: `http://localhost:${env.PORT}/api-docs`,
        aiProvider: env.AI_PROVIDER
      },
      'DeudaJusta AI backend started'
    );
  });

  const shutdown = async () => {
    logger.info('Graceful shutdown initiated');
    server.close();
    await dbService.close();
    await ephemeralStore.close();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

// Start only when executed directly (allows Supertest to import createApp)
if (process.env.NODE_ENV !== 'test') {
  void bootstrap();
}
