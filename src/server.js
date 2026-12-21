import app from "./app.js";
import config from "./config/index.js";
import { connectDatabase } from "./config/database.js";

try {
  await connectDatabase();
  console.log("Koneksi ke MongoDB Berhasil!");

  // Jalankan listen() hanya di lokal; di Vercel server dijalankan lewat export default app
  if (process.env.VERCEL !== "1") {
    app.listen(config.port, (error) => {
      if (error) {
        console.error("Gagal menjalankan server:", error.message);
        process.exit(1);
      }
      console.log(`Server berjalan di http://localhost:${config.port}`);
    });
  }
} catch (error) {
  console.error("Gagal terhubung ke MongoDB:", error.message);
  if (process.env.VERCEL !== "1") {
    process.exit(1);
  }
}

export default app;