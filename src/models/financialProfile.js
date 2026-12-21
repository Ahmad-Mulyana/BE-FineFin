import mongoose from 'mongoose';

const isOptionalFiniteNumber = (value) =>
    value === null || (typeof value === 'number' && Number.isFinite(value));

const financialProfileSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'userId wajib diisi'],
        unique: true // 1 user maksimal hanya punya 1 profil keuangan
    },
    pemasukan: {
        type: Number,
        required: [true, 'Pemasukan wajib diisi'],
        min: [0, 'Pemasukan tidak boleh negatif'],
        validate: {
            validator: Number.isFinite,
            message: 'Pemasukan harus berupa angka valid'
        }
    },
    tanggalGajian: {
        type: Number,
        required: [true, 'Tanggal gajian wajib diisi'],
        min: [1, 'Tanggal gajian minimal tanggal 1'],
        max: [31, 'Tanggal gajian maksimal tanggal 31'],
        validate: {
            validator: Number.isInteger,
            message: 'Tanggal gajian harus berupa bilangan bulat'
        }
    },
    tagihanNama: { type: String, trim: true },
    tagihanNominal: {
        type: Number,
        min: [0, 'Nominal tagihan tidak boleh negatif'],
        validate: {
            validator: isOptionalFiniteNumber,
            message: 'Nominal tagihan harus berupa angka valid'
        }
    },
    cicilanNama: { type: String, trim: true },
    cicilanNominal: {
        type: Number,
        min: [0, 'Nominal cicilan tidak boleh negatif'],
        validate: {
            validator: isOptionalFiniteNumber,
            message: 'Nominal cicilan harus berupa angka valid'
        }
    },
    targetTabungan: {
        type: Number,
        min: [0, 'Target tabungan tidak boleh negatif'],
        validate: {
            validator: isOptionalFiniteNumber,
            message: 'Target tabungan harus berupa angka valid'
        }
    },
    impian: { type: String, trim: true },

    // ProfileRisk (batas maksimum riskScore & enum riskCategory dicek di Tahap 2)
    riskScore: {
        type: Number,
        required: [true, 'Skor risiko wajib diisi'],
        min: [0, 'Skor risiko tidak boleh negatif'],
        validate: {
            validator: Number.isFinite,
            message: 'Skor risiko harus berupa angka valid'
        }
    },
    riskCategory: {
        type: String,
        required: [true, 'Kategori risiko wajib diisi'],
        trim: true,
        enum: {
            values: ['Konservatif', 'Moderat', 'Agresif'],
            message: 'Kategori risiko harus Konservatif, Moderat, atau Agresif'
        }
    }
}, { timestamps: true });

// Cukup daftarkan model SATU kali dengan nama konsisten ('FinancialProfile')
const FinancialProfile = mongoose.model('FinancialProfile', financialProfileSchema);

export default FinancialProfile;