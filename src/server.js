import createApp from "./app.js";
import config from "./config/index.js";

const app = createApp();

// Jalankan listen() hanya di lokal; di Vercel server dijalankan lewat export default app
if (process.env.VERCEL !== "1") {
  app.listen(config.port, () => {
    console.log(`Server berjalan di http://localhost:${config.port}`);
  });
}

export default app;