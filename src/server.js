import mongoose from "mongoose";
import createApp from "./app.js";
import config from "./config/index.js";

const app = createApp();

app.get("/", (req, res) => {
  res.send("Server Backend Keuangan Aktif dan Berjalan!");
});

try {
  await mongoose.connect(config.mongoDbUrl);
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
