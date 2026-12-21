import app from "./app.js";
import config from "./config/index.js";
import { connectDatabase } from "./config/database.js";

try {
  await connectDatabase();
  console.log("Koneksi ke MongoDB Berhasil!");

  app.listen(config.port, (error) => {
    if (error) {
      console.error("Gagal menjalankan server:", error.message);
      process.exit(1);
    }
    console.log(`Server berjalan di http://localhost:${config.port}`);
  });
} catch (error) {
  console.error("Gagal terhubung ke MongoDB:", error.message);
  process.exit(1);
}
