import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import config from "../config/index.js";
import User from "../models/userModel.js";
import FinancialProfile from "../models/financialProfile.js";
import Transaction from "../models/Transaction.js";
import Budget from "../models/Budget.js";
import FinancialGoal from "../models/FinancialGoal.js";
import GoalContribution from "../models/GoalContribution.js";

// Menghitung awal & akhir siklus gajian berjalan (selaras dengan logika Sprint 1)
const getCurrentPaydayCycle = (payday, refDate) => {
  const year = refDate.getFullYear();
  const month = refDate.getMonth();
  const maxDaysCurrent = new Date(year, month + 1, 0).getDate();
  const currentCycleDay = Math.min(payday, maxDaysCurrent);

  let startYear = year;
  let startMonth = month;
  if (refDate.getDate() < currentCycleDay) {
    startMonth -= 1;
    if (startMonth < 0) {
      startMonth = 11;
      startYear -= 1;
    }
  }

  const maxDaysStart = new Date(startYear, startMonth + 1, 0).getDate();
  const startDate = new Date(
    startYear,
    startMonth,
    Math.min(payday, maxDaysStart),
    0,
    0,
    0,
    0
  );

  let endMonth = startMonth + 1;
  let endYear = startYear;
  if (endMonth > 11) {
    endMonth = 0;
    endYear += 1;
  }

  const maxDaysEnd = new Date(endYear, endMonth + 1, 0).getDate();
  const endDate = new Date(
    endYear,
    endMonth,
    Math.min(payday, maxDaysEnd),
    0,
    0,
    0,
    0
  );

  return { startDate, endDate };
};

const addDays = (baseDate, days) => {
  const result = new Date(baseDate);
  result.setDate(result.getDate() + days);
  return result;
};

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

    // Pastikan index koleksi Sprint 2 & 3 sudah aktif di MongoDB
    await Promise.all([
      Budget.init(),
      FinancialGoal.init(),
      GoalContribution.init(),
    ]);

    const dummyUsers = [
      { username: "rina_test", email: "rina.test@example.com" },
      { username: "budi_test", email: "budi.test@example.com" },
    ];
    const dummyEmails = dummyUsers.map((u) => u.email);

    // 3. Hapus HANYA data milik akun dummy lama (mulai dari child collection dulu)
    const oldUsers = await User.find({ email: { $in: dummyEmails } }).select("_id");
    const oldIds = oldUsers.map((u) => u._id);

    if (oldIds.length > 0) {
      await GoalContribution.deleteMany({ userId: { $in: oldIds } });
      await FinancialGoal.deleteMany({ userId: { $in: oldIds } });
      await Budget.deleteMany({ userId: { $in: oldIds } });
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

    // 6. Buat transaksi dummy pada hari ini agar selalu masuk siklus berjalan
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
        namaTransaksi: "Belanja Bulanan",
        tipeTransaksi: "Pengeluaran",
        nominal: 420000,
        kategori: "Belanja",
        metodePembayaran: "Transfer Bank",
        tanggal: today,
      },
      {
        userId: userA._id,
        namaTransaksi: "Tiket Konser & Nongkrong",
        tipeTransaksi: "Pengeluaran",
        nominal: 250000,
        kategori: "Hiburan",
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

    // 7. Buat data dummy Budget (Sprint 2)
    const cycleA = getCurrentPaydayCycle(25, today);
    const cycleB = getCurrentPaydayCycle(1, today);

    const budgets = await Budget.insertMany([
      {
        userId: userA._id,
        kategori: "Makanan",
        batasNominal: 500000,
        periodeAwal: cycleA.startDate,
        periodeAkhir: cycleA.endDate,
      },
      {
        userId: userA._id,
        kategori: "Belanja",
        batasNominal: 500000,
        periodeAwal: cycleA.startDate,
        periodeAkhir: cycleA.endDate,
      },
      {
        userId: userA._id,
        kategori: "Hiburan",
        batasNominal: 200000,
        periodeAwal: cycleA.startDate,
        periodeAkhir: cycleA.endDate,
      },
      {
        userId: userB._id,
        kategori: "Transportasi",
        batasNominal: 200000,
        periodeAwal: cycleB.startDate,
        periodeAkhir: cycleB.endDate,
      },
    ]);

    // 8. Buat data dummy FinancialGoal & GoalContribution (Sprint 3)
    const [goalDanaDarurat, goalHeadphone, goalLiburan, goalMotor] =
      await FinancialGoal.insertMany([
        {
          userId: userA._id,
          namaTujuan: "Dana Darurat",
          nominalTarget: 6000000,
          tabunganTerkumpul: 2000000,
          tanggalTarget: addDays(today, 180),
        },
        {
          userId: userA._id,
          namaTujuan: "Beli Headphone Wireless",
          nominalTarget: 1500000,
          tabunganTerkumpul: 1500000,
          tanggalTarget: addDays(today, 60),
        },
        {
          userId: userA._id,
          namaTujuan: "Liburan Akhir Tahun",
          nominalTarget: 3000000,
          tabunganTerkumpul: 1200000,
          tanggalTarget: addDays(today, -14),
        },
        {
          userId: userB._id,
          namaTujuan: "Beli Motor Bekas",
          nominalTarget: 12000000,
          tabunganTerkumpul: 3000000,
          tanggalTarget: addDays(today, 240),
        },
      ]);

    const contributions = await GoalContribution.insertMany([
      // Dana Darurat (1.500.000 + 750.000 - 250.000 = 2.000.000)
      {
        userId: userA._id,
        goalId: goalDanaDarurat._id,
        tipe: "Setor",
        nominal: 1500000,
        catatan: "Tabungan awal",
        tanggal: addDays(today, -40),
      },
      {
        userId: userA._id,
        goalId: goalDanaDarurat._id,
        tipe: "Setor",
        nominal: 750000,
        catatan: "Sisihan gaji bulanan",
        tanggal: addDays(today, -15),
      },
      {
        userId: userA._id,
        goalId: goalDanaDarurat._id,
        tipe: "Tarik",
        nominal: 250000,
        catatan: "Servis motor mendadak",
        tanggal: addDays(today, -5),
      },
      // Beli Headphone Wireless (800.000 + 700.000 = 1.500.000)
      {
        userId: userA._id,
        goalId: goalHeadphone._id,
        tipe: "Setor",
        nominal: 800000,
        catatan: "Tabungan awal",
        tanggal: addDays(today, -30),
      },
      {
        userId: userA._id,
        goalId: goalHeadphone._id,
        tipe: "Setor",
        nominal: 700000,
        catatan: "Bonus freelance",
        tanggal: addDays(today, -3),
      },
      // Liburan Akhir Tahun (900.000 + 300.000 = 1.200.000)
      {
        userId: userA._id,
        goalId: goalLiburan._id,
        tipe: "Setor",
        nominal: 900000,
        catatan: "Tabungan awal",
        tanggal: addDays(today, -50),
      },
      {
        userId: userA._id,
        goalId: goalLiburan._id,
        tipe: "Setor",
        nominal: 300000,
        catatan: "Uang kembalian proyek",
        tanggal: addDays(today, -25),
      },
      // Beli Motor Bekas - User B (3.000.000)
      {
        userId: userB._id,
        goalId: goalMotor._id,
        tipe: "Setor",
        nominal: 3000000,
        catatan: "Tabungan awal",
        tanggal: addDays(today, -20),
      },
    ]);

    console.log(`Seed berhasil di database "${dbName}".`);
    console.log(`User A: ${userA.email} (ID: ${userA._id})`);
    console.log(`User B: ${userB.email} (ID: ${userB._id})`);
    console.log(`Total transaksi dummy: ${transactions.length}`);
    console.log(`Total budget dummy: ${budgets.length}`);
    console.log(`Total financial goal dummy: ${goalsCountSummary(goalDanaDarurat, goalHeadphone, goalLiburan, goalMotor)}`);
    console.log(`Total riwayat kontribusi dummy: ${contributions.length}`);
  } finally {
    await mongoose.disconnect();
  }
};

const goalsCountSummary = (...goals) => goals.length;

runSeed().catch((err) => {
  console.error("Seed gagal:", err.message);
  process.exit(1);
});