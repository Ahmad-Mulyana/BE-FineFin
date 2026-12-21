import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    username: { 
        type: String, 
        required: [true, 'Username wajib diisi'],
        trim: true,
        minlength: [3, 'Username minimal 3 karakter'],
        maxlength: [50, 'Username maksimal 50 karakter']
    },
    email: { 
        type: String, 
        required: [true, 'Email wajib diisi'], 
        unique: true, // Mencegah 1 email dipakai 2 kali
        trim: true,
        lowercase: true, // Ryan@mail.com dan ryan@mail.com dianggap sama
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Format email tidak valid']
    },
    password: { 
        type: String, 
        required: [true, 'Password wajib diisi']
        // Catatan Sprint 1: aktifkan `select: false` hanya SETELAH kita cek
        // authRepository.js / authService (Login wajib memakai .select('+password'))
    },
    isOnboarded: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true 
});

export default mongoose.model('User', userSchema);