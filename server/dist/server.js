"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const config_1 = require("./config");
const logger_1 = require("./common/logger");
const prisma_1 = require("./config/prisma");
const start = async () => {
    const app = (0, app_1.createApp)();
    const server = app.listen(config_1.env.PORT, config_1.env.HOST, () => {
        logger_1.logger.info({ port: config_1.env.PORT, host: config_1.env.HOST }, 'Armagaram API server started');
    });
    let shuttingDown = false;
    const shutdown = async (signal) => {
        if (shuttingDown) {
            return;
        }
        shuttingDown = true;
        logger_1.logger.info({ signal }, 'Graceful shutdown initiated');
        await new Promise((resolve) => {
            server.close(() => resolve());
            setTimeout(() => resolve(), 10_000).unref();
        });
        await prisma_1.prisma.$disconnect();
        logger_1.logger.info('Database connection released');
        process.exit(0);
    };
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
    process.on('SIGINT', () => void shutdown('SIGINT'));
};
start().catch((error) => {
    logger_1.logger.error({ err: error instanceof Error ? error.message : error }, 'Failed to start server');
    process.exit(1);
});
//# sourceMappingURL=server.js.map