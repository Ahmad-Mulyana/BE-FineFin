import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import config from "../config/index.js";
import User from "../models/userModel.js";
import FinancialProfile from "../models/financialProfile.js";
import Transaction from "../models/Transaction.js";

const runSeed = async () => {
  // 1. Pengaman agar seed tidak pernah jalan di production
  if (process.env.NODE_ENV === "production") {
    throw new Error("Seed dibatalkan: dilarang menjalankan seed di production!");
  }

  const mongoDbUrl = config.mongoDbUrl;
  const seedPassword = process.env.SEED_PASSWORD;

  if (!mongoDbUrl) {
    throw new Error("Variabel database (config.mongoDbUrl) belum diatur di .env.");
  }
  if (!seedPassword) {
    throw new Error("SEED_PASSWORD wajib diisi saat menjalankan seed.");
  }

  await mongoose.connect(mongoDbUrl);

  try {
    // 2. Pengaman kedua: pastikan nama database memang dev / test
    const dbName = mongoose.connection.name;
    if (!/dev|test/i.test(dbName)) {
      throw new Error(
        `Seed dibatalkan: nama database "${dbName}" tidak mengandung kata "dev" atau "test".`
      );
    }

    const dummyUsers = [
      { username: "rina_test", email: "rina.test@example.com" },
      { username: "budi_test", email: "budi.test@example.com" },
    ];
    const dummyEmails = dummyUsers.map((u) => u.email);

    // 3. Hapus HANYA data milik akun dummy lama agar aman dijalankan berulang kali
    const oldUsers = await User.find({ email: { $in: dummyEmails } }).select("_id");
    const oldIds = oldUsers.map((u) => u._id);

    if (oldIds.length > 0) {
      await Transaction.deleteMany({ userId: { $in: oldIds } });
      await FinancialProfile.deleteMany({ userId: { $in: oldIds } });
      await User.deleteMany({ _id: { $in: oldIds } });
    }

    // 4. Buat password hash & 2 akun dummy (User A dan User B)
    const saltRounds = Number(config.bcryptSalt) || 10;
    const hashedPassword = await bcrypt.hash(seedPassword, saltRounds);

    const [userA, userB] = await User.insertMany(
      dummyUsers.map((u) => ({
        ...u,
        password: hashedPassword,
        isOnboarded: true,
      }))
    );

    // 5. Buat 1 FinancialProfile untuk masing-masing user
    await FinancialProfile.insertMany([
      {
        userId: userA._id,
        pemasukan: 5000000,
        tanggalGajian: 25,
        tagihanNama: "Internet Rumah",
        tagihanNominal: 350000,
        cicilanNama: "Laptop",
        cicilanNominal: 500000,
        targetTabungan: 1000000,
        impian: "Dana Darurat",
        riskScore: 11,
        riskCategory: "Moderat",
      },
      {
        userId: userB._id,
        pemasukan: 3500000,
        tanggalGajian: 1,
        tagihanNama: "Kos Bulanan",
        tagihanNominal: 800000,
        cicilanNama: "",
        cicilanNominal: 0,
        targetTabungan: 500000,
        impian: "Beli Motor",
        riskScore: 7,
        riskCategory: "Konservatif",
      },
    ]);

    // 6. Buat transaksi dummy pada tanggal hari ini agar selalu masuk siklus berjalan
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0, 0);

    const transactions = await Transaction.insertMany([
      {
        userId: userA._id,
        namaTransaksi: "Makan Siang Kampus",
        tipeTransaksi: "Pengeluaran",
        nominal: 25000,
        kategori: "Makanan",
        metodePembayaran: "E-Wallet",
        tanggal: today,
      },
      {
        userId: userA._id,
        namaTransaksi: "Bonus Freelance",
        tipeTransaksi: "Pemasukan",
        nominal: 1500000,
        kategori: "Pendapatan Tambahan",
        metodePembayaran: "Transfer Bank",
        tanggal: today,
      },
      {
        userId: userB._id,
        namaTransaksi: "Bensin Mingguan",
        tipeTransaksi: "Pengeluaran",
        nominal: 50000,
        kategori: "Transportasi",
        metodePembayaran: "Tunai",
        tanggal: today,
      },
    ]);

    console.log(`Seed berhasil di database "${dbName}".`);
    console.log(`User A: ${userA.email} (ID: ${userA._id})`);
    console.log(`User B: ${userB.email} (ID: ${userB._id})`);
    console.log(`Total transaksi dummy: ${transactions.length}`);
  } finally {
    await mongoose.disconnect();
  }
};

runSeed().catch((err) => {
  console.error("Seed gagal:", err.message);
  process.exit(1);
});``