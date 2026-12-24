import app from "./app.js";
import env from "./config/env.js";

const server = app.listen(env.PORT, () => {
    console.log(
        `EPTMS server running at http://localhost:${env.PORT}`
    );

    console.log(`Environment: ${env.NODE_ENV}`);
});

server.on("error", (error) => {
    console.error("Server startup failed:", error.message);
    process.exit(1);
});