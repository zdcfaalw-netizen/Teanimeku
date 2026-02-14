// panel.js - NanimeX Owner Panel
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
    getFirestore, 
    collection, 
    doc, 
    setDoc,
    getDoc, 
    getDocs, 
    query, 
    orderBy, 
    limit,
    where,
    addDoc,
    serverTimestamp,
    updateDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { 
    getStorage,
    ref,
    uploadBytes,
    getDownloadURL 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

const CONFIG = {
    firebase: {
        apiKey: "AIzaSyDT8VfyUR374ed-1bcPDaYoNLFVi0DDad8",
        authDomain: "tanimeid-fb2cc.firebaseapp.com",
        projectId: "tanimeid-fb2cc",
        storageBucket: "tanimeid-fb2cc.firebasestorage.app",
        messagingSenderId: "856350366442",
        appId: "1:856350366442:web:234070bcada01941315593"
    },
    ownerCode: 'NANIMEX2024'
};

// Initialize
const app = initializeApp(CONFIG.firebase);
const db = getFirestore(app);
const storage = getStorage(app);

// Global functions
window.panelLogin = async () => {
    const code = document.getElementById('owner-code').value;
    if (code === CONFIG.ownerCode) {
        document.getElementById('panel-login').style.display = 'none';
        document.getElementById('panel-container').style.display = 'block';
        loadStats();
        IOSComponents.Toast({ message: 'Welcome, Owner!' });
    } else {
        IOSComponents.Toast({ message: 'Kode salah!' });
    }
};

window.panelLogout = () => {
    document.getElementById('panel-container').style.display = 'none';
    document.getElementById('panel-login').style.display = 'flex';
    document.getElementById('owner-code').value = '';
};

// Stats
async function loadStats() {
    const usersSnap = await getDocs(collection(db, 'users'));
    const animeSnap = await getDocs(collection(db, 'anime'));
    
    let totalViews = 0;
    animeSnap.forEach(doc => {
        totalViews += doc.data().views || 0;
    });
    
    document.getElementById('stat-users').textContent = usersSnap.size;
    document.getElementById('stat-anime').textContent = animeSnap.size;
    document.getElementById('stat-views').textContent = formatNumber(totalViews);
}

function formatNumber(num) {
    if (num >= 1000000) return (num/1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num/1000).toFixed(1) + 'K';
    return num;
}

// ==================== ANIME MANAGEMENT ====================
window.showAddAnime = () => {
    const content = document.createElement('div');
    content.innerHTML = `
        <div class="panel-form-group">
            <label>Judul Anime</label>
            <input type="text" id="anime-title" placeholder="Masukkan judul">
        </div>
        <div class="panel-form-row">
            <div class="panel-form-group">
                <label>Genre</label>
                <select id="anime-genre">
                    <option>Action</option>
                    <option>Adventure</option>
                    <option>Comedy</option>
                    <option>Drama</option>
                    <option>Fantasy</option>
                    <option>Horror</option>
                    <option>Romance</option>
                    <option>Sci-Fi</option>
                    <option>Slice of Life</option>
                </select>
            </div>
            <div class="panel-form-group">
                <label>Tahun</label>
                <input type="number" id="anime-year" value="2024">
            </div>
        </div>
        <div class="panel-form-group">
            <label>Deskripsi</label>
            <textarea id="anime-desc" placeholder="Sinopsis anime..."></textarea>
        </div>
        <div class="panel-form-group">
            <label>Poster URL</label>
            <input type="text" id="anime-poster" placeholder="https://...">
        </div>
        <div class="panel-form-group">
            <label>Tag</label>
            <select id="anime-tag">
                <option value="trending">🔥 Trending</option>
                <option value="newest">✨ Terbaru</option>
                <option value="popular">⭐ Populer</option>
            </select>
        </div>
        <div class="panel-form-group">
            <label>Episode 1 (Video URL)</label>
            <input type="text" id="anime-video" placeholder="https://...">
        </div>
    `;
    
    IOSComponents.Modal({
        title: 'Tambah Anime Baru',
        content: content,
        actions: [
            { title: 'Batal', variant: 'secondary', onClick: () => {} },
            { 
                title: 'Simpan', 
                onClick: async () => {
                    const data = {
                        title: document.getElementById('anime-title').value,
                        genre: [document.getElementById('anime-genre').value],
                        year: parseInt(document.getElementById('anime-year').value),
                        description: document.getElementById('anime-desc').value,
                        poster: document.getElementById('anime-poster').value,
                        tag: document.getElementById('anime-tag').value,
                        episodes: [{
                            number: 1,
                            title: 'Episode 1',
                            videoUrl: document.getElementById('anime-video').value
                        }],
                        views: 0,
                        rating: 0,
                        uploadedAt: serverTimestamp(),
                        status: 'ongoing'
                    };
                    
                    await addDoc(collection(db, 'anime'), data);
                    IOSComponents.Toast({ message: 'Anime berhasil ditambahkan!' });
                    loadStats();
                }
            }
        ]
    });
};

window.showManageAnime = async () => {
    const snapshot = await getDocs(query(collection(db, 'anime'), orderBy('uploadedAt', 'desc')));
    
    const content = document.createElement('div');
    content.className = 'panel-anime-list';
    
    snapshot.forEach(doc => {
        const anime = doc.data();
        const item = document.createElement('div');
        item.className = 'panel-anime-item';
        item.innerHTML = `
            <img src="${anime.poster}" alt="${anime.title}">
            <div class="panel-anime-item-info">
                <h6>${anime.title}</h6>
                <span>${anime.episodes?.length || 0} EP • ${anime.views || 0} views</span>
            </div>
            <div class="panel-anime-item-actions">
                <button onclick="editAnime('${doc.id}')">✏️</button>
                <button onclick="deleteAnime('${doc.id}')" style="color:var(--ios-red)">🗑️</button>
            </div>
        `;
        content.appendChild(item);
    });
    
    IOSComponents.Modal({
        title: 'Kelola Anime',
        content: content,
        actions: [{ title: 'Tutup', onClick: () => {} }]
    });
};

window.deleteAnime = async (id) => {
    if (confirm('Hapus anime ini?')) {
        await deleteDoc(doc(db, 'anime', id));
        IOSComponents.Toast({ message: 'Anime dihapus' });
        showManageAnime();
        loadStats();
    }
};

// ==================== ITEMS & VIP ====================
window.showManageItems = () => {
    const content = document.createElement('div');
    content.innerHTML = `
        <div class="panel-form-group">
            <label>Nama Item</label>
            <input type="text" id="item-name" placeholder="Contoh: Border Emas">
        </div>
        <div class="panel-form-row">
            <div class="panel-form-group">
                <label>Tipe</label>
                <select id="item-type">
                    <option value="border">Border</option>
                    <option value="badge">Badge</option>
                    <option value="banner">Banner</option>
                </select>
            </div>
            <div class="panel-form-group">
                <label>Harga (Coins)</label>
                <input type="number" id="item-price" value="1000">
            </div>
        </div>
        <div class="panel-form-group">
            <label>Icon URL</label>
            <input type="text" id="item-icon" placeholder="https://...">
        </div>
    `;
    
    IOSComponents.Modal({
        title: 'Tambah Item Shop',
        content: content,
        actions: [
            { title: 'Batal', variant: 'secondary', onClick: () => {} },
            {
                title: 'Tambah',
                onClick: async () => {
                    await addDoc(collection(db, 'shop_items'), {
                        name: document.getElementById('item-name').value,
                        type: document.getElementById('item-type').value,
                        price: parseInt(document.getElementById('item-price').value),
                        icon: document.getElementById('item-icon').value,
                        createdAt: serverTimestamp()
                    });
                    IOSComponents.Toast({ message: 'Item ditambahkan!' });
                }
            }
        ]
    });
};

window.showManageVIP = () => {
    const content = document.createElement('div');
    content.innerHTML = `
        <div class="panel-vip-grid">
            <div class="panel-vip-card" onclick="editVIP('bronze')">
                <h5>🥉 Bronze</h5>
                <p class="price">1K</p>
                <p style="font-size:12px;color:var(--ios-gray)">Badge + Border</p>
            </div>
            <div class="panel-vip-card" onclick="editVIP('silver')">
                <h5>🥈 Silver</h5>
                <p class="price">2.5K</p>
                <p style="font-size:12px;color:var(--ios-gray)">+ Nama Kuning</p>
            </div>
            <div class="panel-vip-card" onclick="editVIP('gold')">
                <h5>🥇 Gold</h5>
                <p class="price">5K</p>
                <p style="font-size:12px;color:var(--ios-gray)">+ Animasi</p>
            </div>
            <div class="panel-vip-card" onclick="editVIP('diamond')">
                <h5>💎 Diamond</h5>
                <p class="price">10K</p>
                <p style="font-size:12px;color:var(--ios-gray)">+ Prioritas</p>
            </div>
        </div>
    `;
    
    IOSComponents.Modal({
        title: 'Kelola VIP Tiers',
        content: content,
        actions: [{ title: 'Tutup', onClick: () => {} }]
    });
};

window.editVIP = (tier) => {
    IOSComponents.Toast({ message: `Edit VIP ${tier} - Coming soon` });
};

// ==================== EVENTS & NEWS ====================
window.showAddEvent = () => {
    const content = document.createElement('div');
    content.innerHTML = `
        <div class="panel-form-group">
            <label>Judul Event</label>
            <input type="text" id="event-title" placeholder="Nama event">
        </div>
        <div class="panel-form-group">
            <label>Deskripsi</label>
            <textarea id="event-desc" placeholder="Detail event..."></textarea>
        </div>
        <div class="panel-form-row">
            <div class="panel-form-group">
                <label>Status</label>
                <select id="event-status">
                    <option value="ongoing">Berlangsung</option>
                    <option value="upcoming">Akan Datang</option>
                </select>
            </div>
            <div class="panel-form-group">
                <label>Banner URL</label>
                <input type="text" id="event-image" placeholder="https://...">
            </div>
        </div>
    `;
    
    IOSComponents.Modal({
        title: 'Buat Event Baru',
        content: content,
        actions: [
            { title: 'Batal', variant: 'secondary', onClick: () => {} },
            {
                title: 'Publish',
                onClick: async () => {
                    await addDoc(collection(db, 'events'), {
                        title: document.getElementById('event-title').value,
                        description: document.getElementById('event-desc').value,
                        status: document.getElementById('event-status').value,
                        image: document.getElementById('event-image').value,
                        createdAt: serverTimestamp()
                    });
                    IOSComponents.Toast({ message: 'Event dipublish!' });
                }
            }
        ]
    });
};

window.showAddAnnouncement = () => {
    const content = document.createElement('div');
    content.innerHTML = `
        <div class="panel-form-group">
            <label>Judul</label>
            <input type="text" id="ann-title" placeholder="Pengumuman penting">
        </div>
        <div class="panel-form-group">
            <label>Isi</label>
            <textarea id="ann-content" placeholder="Isi pengumuman..."></textarea>
        </div>
        <div class="panel-form-group">
            <label>
                <input type="checkbox" id="ann-important"> Tandai sebagai penting
            </label>
        </div>
    `;
    
    IOSComponents.Modal({
        title: 'Buat Pengumuman',
        content: content,
        actions: [
            { title: 'Batal', variant: 'secondary', onClick: () => {} },
            {
                title: 'Kirim',
                onClick: async () => {
                    await addDoc(collection(db, 'announcements'), {
                        title: document.getElementById('ann-title').value,
                        content: document.getElementById('ann-content').value,
                        isImportant: document.getElementById('ann-important').checked,
                        createdAt: serverTimestamp(),
                        isNew: true
                    });
                    IOSComponents.Toast({ message: 'Pengumuman dikirim!' });
                }
            }
        ]
    });
};

// ==================== NOTIFICATIONS ====================
window.showSendNotification = () => {
    const content = document.createElement('div');
    content.innerHTML = `
        <div class="panel-form-group">
            <label>Judul Notifikasi</label>
            <input type="text" id="notif-title" placeholder="Judul push notif">
        </div>
        <div class="panel-form-group">
            <label>Pesan</label>
            <textarea id="notif-body" placeholder="Isi pesan..." maxlength="100"></textarea>
        </div>
        <div class="panel-form-group">
            <label>Target</label>
            <select id="notif-target">
                <option value="all">Semua User</option>
                <option value="vip">VIP Only</option>
                <option value="active">User Aktif</option>
            </select>
        </div>
        <div class="panel-notif-preview">
            <div class="panel-notif-preview-header">
                <div class="panel-notif-preview-icon">🔔</div>
                <div class="panel-notif-preview-content">
                    <h6 id="preview-title">NanimeX</h6>
                    <p id="preview-body">Preview notifikasi...</p>
                </div>
            </div>
        </div>
    `;
    
    // Live preview
    setTimeout(() => {
        document.getElementById('notif-title').addEventListener('input', (e) => {
            document.getElementById('preview-title').textContent = e.target.value || 'NanimeX';
        });
        document.getElementById('notif-body').addEventListener('input', (e) => {
            document.getElementById('preview-body').textContent = e.target.value || 'Preview notifikasi...';
        });
    }, 100);
    
    IOSComponents.Modal({
        title: 'Kirim Notifikasi',
        content: content,
        actions: [
            { title: 'Batal', variant: 'secondary', onClick: () => {} },
            {
                title: 'Kirim ke Semua',
                onClick: async () => {
                    await addDoc(collection(db, 'notifications'), {
                        title: document.getElementById('notif-title').value,
                        body: document.getElementById('notif-body').value,
                        target: document.getElementById('notif-target').value,
                        sentAt: serverTimestamp(),
                        sentBy: 'owner'
                    });
                    IOSComponents.Toast({ message: 'Notifikasi terkirim!' });
                }
            }
        ]
    });
};

// ==================== USER MANAGEMENT ====================
window.showUserManagement = async () => {
    const snapshot = await getDocs(query(collection(db, 'users'), limit(50)));
    
    const content = document.createElement('div');
    content.className = 'panel-anime-list';
    content.style.maxHeight = '400px';
    
    snapshot.forEach(doc => {
        const user = doc.data();
        const item = document.createElement('div');
        item.className = 'panel-anime-item';
        item.innerHTML = `
            <div class="ios-avatar" style="width:40px;height:40px;font-size:16px;">
                ${user.avatar ? `<img src="${user.avatar}">` : user.username?.[0]?.toUpperCase()}
            </div>
            <div class="panel-anime-item-info">
                <h6>${user.username}</h6>
                <span>Level ${user.level} • ${user.balance} Coins</span>
            </div>
            <div class="panel-anime-item-actions">
                <button onclick="editUser('${doc.id}')">✏️</button>
            </div>
        `;
        content.appendChild(item);
    });
    
    IOSComponents.Modal({
        title: 'Manajemen User',
        content: content,
        actions: [{ title: 'Tutup', onClick: () => {} }]
    });
};

window.editUser = async (userId) => {
    const userDoc = await getDoc(doc(db, 'users', userId));
    const user = userDoc.data();
    
    const content = document.createElement('div');
    content.innerHTML = `
        <div class="panel-form-group">
            <label>Username</label>
            <input type="text" id="edit-username" value="${user.username}">
        </div>
        <div class="panel-form-row">
            <div class="panel-form-group">
                <label>Balance</label>
                <input type="number" id="edit-balance" value="${user.balance}">
            </div>
            <div class="panel-form-group">
                <label>Level</label>
                <input type="number" id="edit-level" value="${user.level}">
            </div>
        </div>
        <div class="panel-form-group">
            <label>Tipe</label>
            <select id="edit-type">
                <option value="user" ${user.type === 'user' ? 'selected' : ''}>User</option>
                <option value="vip" ${user.type === 'vip' ? 'selected' : ''}>VIP</option>
                <option value="moderator" ${user.type === 'moderator' ? 'selected' : ''}>Moderator</option>
            </select>
        </div>
    `;
    
    IOSComponents.Modal({
        title: 'Edit User',
        content: content,
        actions: [
            { title: 'Batal', variant: 'secondary', onClick: () => {} },
            {
                title: 'Simpan',
                onClick: async () => {
                    await updateDoc(doc(db, 'users', userId), {
                        username: document.getElementById('edit-username').value,
                        balance: parseInt(document.getElementById('edit-balance').value),
                        level: parseInt(document.getElementById('edit-level').value),
                        type: document.getElementById('edit-type').value
                    });
                    IOSComponents.Toast({ message: 'User diupdate!' });
                }
            }
        ]
    });
};

// ==================== UI COMPONENTS COPY ====================
const IOSComponents = {
    Modal({ title, content, actions }) {
        const overlay = document.createElement('div');
        overlay.className = 'ios-modal-overlay';
        
        const modal = document.createElement('div');
        modal.className = 'ios-modal';
        modal.style.maxWidth = '500px';
        
        const header = document.createElement('div');
        header.className = 'ios-modal-header';
        header.innerHTML = `<h3>${title}</h3>`;
        
        const body = document.createElement('div');
        body.className = 'ios-modal-body';
        if (content instanceof HTMLElement) {
            body.appendChild(content);
        } else {
            body.innerHTML = content;
        }
        
        const footer = document.createElement('div');
        footer.className = 'ios-modal-footer';
        
        actions.forEach(action => {
            const btn = document.createElement('button');
            btn.className = `ios-btn ios-btn-${action.variant || 'primary'}`;
            btn.textContent = action.title;
            btn.onclick = () => {
                action.onClick();
                if (action.dismiss !== false) overlay.remove();
            };
            footer.appendChild(btn);
        });
        
        modal.appendChild(header);
        modal.appendChild(body);
        modal.appendChild(footer);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);
        
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.remove();
        });
    },
    
    Toast({ message, duration = 3000 }) {
        const existing = document.querySelector('.ios-toast');
        if (existing) existing.remove();
        
        const toast = document.createElement('div');
        toast.className = 'ios-toast';
        toast.innerHTML = `<span>${message}</span>`;
        document.body.appendChild(toast);
        
        requestAnimationFrame(() => toast.classList.add('show'));
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }
};

window.IOSComponents = IOSComponents;
