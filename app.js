// app.js - NanimeX Full Application
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
    getAuth, 
    onAuthStateChanged, 
    GoogleAuthProvider, 
    signInWithPopup,
    signOut as firebaseSignOut 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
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
    onSnapshot,
    updateDoc,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { 
    getStorage,
    ref,
    uploadBytes,
    getDownloadURL 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

// ==================== CONFIGURATION ====================
const CONFIG = {
    firebase: {
        apiKey: "AIzaSyDT8VfyUR374ed-1bcPDaYoNLFVi0DDad8",
        authDomain: "tanimeid-fb2cc.firebaseapp.com",
        projectId: "tanimeid-fb2cc",
        storageBucket: "tanimeid-fb2cc.firebasestorage.app",
        messagingSenderId: "856350366442",
        appId: "1:856350366442:web:234070bcada01941315593",
        measurementId: "G-YF0VQDLSEQ"
    },
    appName: 'NanimeX',
    version: '2.0.0',
    ownerCode: 'NANIMEX2024'
};

// ==================== STATE MANAGEMENT ====================
class AppState {
    constructor() {
        this.user = null;
        this.animeList = [];
        this.currentPage = 'home';
        this.notifications = [];
        this.unreadCount = 0;
        this.listeners = [];
    }

    subscribe(callback) {
        this.listeners.push(callback);
    }

    notify() {
        this.listeners.forEach(cb => cb(this));
    }

    setUser(user) {
        this.user = user;
        this.notify();
    }

    setPage(page) {
        this.currentPage = page;
        this.notify();
    }
}

const state = new AppState();

// ==================== IOS UI COMPONENTS ====================
class IOSComponents {
    static Button({ title, onClick, variant = 'primary', icon = null, fullWidth = true }) {
        const btn = document.createElement('button');
        btn.className = `ios-btn ios-btn-${variant}`;
        if (fullWidth) btn.classList.add('ios-btn-full');
        
        if (icon) {
            btn.innerHTML = `<span class="ios-icon">${icon}</span><span>${title}</span>`;
        } else {
            btn.textContent = title;
        }
        
        btn.addEventListener('click', onClick);
        return btn;
    }

    static Card({ children, padding = true, onClick = null }) {
        const card = document.createElement('div');
        card.className = `ios-card${padding ? ' ios-card-padding' : ''}`;
        if (onClick) {
            card.classList.add('ios-card-clickable');
            card.addEventListener('click', onClick);
        }
        if (children instanceof HTMLElement) {
            card.appendChild(children);
        } else {
            card.innerHTML = children;
        }
        return card;
    }

    static ListItem({ title, subtitle = null, icon = null, onClick = null, accessory = 'chevron' }) {
        const item = document.createElement('div');
        item.className = 'ios-list-item';
        if (onClick) item.addEventListener('click', onClick);

        let html = '';
        if (icon) html += `<div class="ios-list-icon">${icon}</div>`;
        html += `<div class="ios-list-content">
            <div class="ios-list-title">${title}</div>
            ${subtitle ? `<div class="ios-list-subtitle">${subtitle}</div>` : ''}
        </div>`;
        
        if (accessory === 'chevron') html += `<div class="ios-list-accessory">›</div>`;
        else if (accessory === 'toggle') html += `<div class="ios-toggle"><div class="ios-toggle-knob"></div></div>`;
        else if (accessory) html += `<div class="ios-list-accessory-text">${accessory}</div>`;
        
        item.innerHTML = html;
        return item;
    }

    static NavigationBar({ title, leftButton = null, rightButton = null }) {
        const nav = document.createElement('div');
        nav.className = 'ios-navigation-bar';
        
        let html = '<div class="ios-nav-left">';
        if (leftButton) html += leftButton;
        html += '</div>';
        
        html += `<div class="ios-nav-title">${title}</div>`;
        
        html += '<div class="ios-nav-right">';
        if (rightButton) html += rightButton;
        html += '</div>';
        
        nav.innerHTML = html;
        return nav;
    }

    static TabBar({ tabs, activeTab, onChange }) {
        const container = document.createElement('div');
        container.className = 'ios-tab-bar';
        
        tabs.forEach(tab => {
            const btn = document.createElement('button');
            btn.className = `ios-tab-item${tab.id === activeTab ? ' active' : ''}`;
            btn.innerHTML = `
                <span class="ios-tab-icon">${tab.icon}</span>
                <span class="ios-tab-label">${tab.label}</span>
            `;
            btn.addEventListener('click', () => onChange(tab.id));
            container.appendChild(btn);
        });
        
        return container;
    }

    static SearchBar({ placeholder = 'Cari anime...', onSearch, value = '' }) {
        const container = document.createElement('div');
        container.className = 'ios-search-container';
        
        const searchWrapper = document.createElement('div');
        searchWrapper.className = 'ios-search-bar';
        
        const icon = document.createElement('span');
        icon.className = 'ios-search-icon';
        icon.textContent = '🔍';
        
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'ios-search-input';
        input.placeholder = placeholder;
        input.value = value;
        
        input.addEventListener('input', (e) => onSearch(e.target.value));
        
        searchWrapper.appendChild(icon);
        searchWrapper.appendChild(input);
        container.appendChild(searchWrapper);
        
        return container;
    }

    static Badge({ text, variant = 'default' }) {
        const badge = document.createElement('span');
        badge.className = `ios-badge ios-badge-${variant}`;
        badge.textContent = text;
        return badge;
    }

    static Skeleton({ type = 'card', count = 1 }) {
        const container = document.createElement('div');
        container.className = 'ios-skeleton-container';
        
        for (let i = 0; i < count; i++) {
            const skeleton = document.createElement('div');
            skeleton.className = `ios-skeleton ios-skeleton-${type}`;
            container.appendChild(skeleton);
        }
        
        return container;
    }

    static Toast({ message, duration = 3000 }) {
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

    static Modal({ title, content, actions = [] }) {
        const overlay = document.createElement('div');
        overlay.className = 'ios-modal-overlay';
        
        const modal = document.createElement('div');
        modal.className = 'ios-modal';
        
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
            const btn = this.Button({
                title: action.title,
                variant: action.variant || 'primary',
                onClick: () => {
                    action.onClick();
                    if (action.dismiss !== false) overlay.remove();
                }
            });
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
        
        return overlay;
    }
}

// ==================== SERVICES ====================
class AnimeService {
    constructor(db) {
        this.db = db;
        this.cache = new Map();
    }

    async getFeatured() {
        const trending = await this.getByTag('trending', 6);
        const newest = await this.getByTag('newest', 6);
        const popular = await this.getPopular(6);
        return { trending, newest, popular };
    }

    async getByTag(tag, limitCount = 10) {
        const q = query(
            collection(this.db, 'anime'),
            where('tag', '==', tag),
            orderBy('uploadedAt', 'desc'),
            limit(limitCount)
        );
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    async getPopular(limitCount = 10) {
        const q = query(
            collection(this.db, 'anime'),
            orderBy('views', 'desc'),
            limit(limitCount)
        );
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    async getById(id) {
        const docRef = doc(this.db, 'anime', id);
        const docSnap = await getDoc(docRef);
        return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
    }

    async search(queryText) {
        const q = query(
            collection(this.db, 'anime'),
            orderBy('title'),
            limit(50)
        );
        const snapshot = await getDocs(q);
        return snapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .filter(anime => anime.title.toLowerCase().includes(queryText.toLowerCase()));
    }

    subscribeToUpdates(callback) {
        const q = query(collection(this.db, 'anime'), orderBy('uploadedAt', 'desc'), limit(20));
        return onSnapshot(q, (snapshot) => {
            const anime = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            callback(anime);
        });
    }
}

class EventService {
    constructor(db) {
        this.db = db;
    }

    async getActive() {
        const q = query(
            collection(this.db, 'events'),
            where('status', 'in', ['ongoing', 'upcoming']),
            orderBy('createdAt', 'desc'),
            limit(5)
        );
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
}

class FeedService {
    constructor(db) {
        this.db = db;
    }

    async getRecent(limitCount = 5) {
        const q = query(
            collection(this.db, 'feed'),
            orderBy('createdAt', 'desc'),
            limit(limitCount)
        );
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    async post(content, user) {
        await addDoc(collection(this.db, 'feed'), {
            content,
            username: user.username || user.displayName || 'Anonymous',
            userAvatar: user.avatar || user.photoURL,
            userId: user.uid,
            createdAt: serverTimestamp(),
            likes: 0,
            replies: 0
        });
    }

    subscribeToFeed(callback) {
        const q = query(collection(this.db, 'feed'), orderBy('createdAt', 'desc'), limit(50));
        return onSnapshot(q, (snapshot) => {
            const posts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            callback(posts);
        });
    }
}

// ==================== AUTHENTICATION ====================
class AuthManager {
    constructor(auth, db) {
        this.auth = auth;
        this.db = db;
    }

    async init() {
        return new Promise((resolve) => {
            onAuthStateChanged(this.auth, async (user) => {
                if (user) {
                    const userData = await this.loadUserData(user.uid);
                    state.setUser({ ...user, ...userData });
                } else {
                    state.setUser(null);
                }
                resolve();
            });
        });
    }

    async loadUserData(uid) {
        const docRef = doc(this.db, 'users', uid);
        const docSnap = await getDoc(docRef);
        return docSnap.exists() ? docSnap.data() : null;
    }

    async signInWithGoogle() {
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(this.auth, provider);
        await this.createUserIfNotExists(result.user);
        return result.user;
    }

    async createUserIfNotExists(user) {
        const userRef = doc(this.db, 'users', user.uid);
        const docSnap = await getDoc(userRef);
        
        if (!docSnap.exists()) {
            const allUsers = await getDocs(collection(this.db, 'users'));
            const userCount = allUsers.size + 1;
            
            await setDoc(userRef, {
                uid: user.uid,
                email: user.email,
                username: user.displayName || `User${userCount}`,
                avatar: user.photoURL,
                type: 'user',
                balance: 1000,
                level: 1,
                xp: 0,
                xpNeeded: 100,
                userId: userCount,
                createdAt: new Date().toISOString(),
                inventory: [],
                usernameTier: 'F',
                vipBadge: null,
                watchHistory: []
            });
        }
    }

    async signOut() {
        await firebaseSignOut(this.auth);
        state.setUser(null);
    }

    isOwner() {
        return state.user?.type === 'owner';
    }
}

// ==================== PAGES ====================
class AuthScreen {
    constructor(container, app) {
        this.container = container;
        this.app = app;
    }

    render() {
        this.container.innerHTML = '';
        
        const wrapper = document.createElement('div');
        wrapper.className = 'ios-auth-screen';
        
        const logo = document.createElement('div');
        logo.className = 'ios-auth-logo';
        logo.innerHTML = '<h1>NanimeX</h1><p>Streaming Anime Terbaik</p>';
        
        const form = document.createElement('div');
        form.className = 'ios-auth-form';
        
        const googleBtn = IOSComponents.Button({
            title: 'Masuk dengan Google',
            icon: '🔍',
            variant: 'primary',
            onClick: () => this.handleGoogleLogin()
        });
        
        const ownerBtn = IOSComponents.Button({
            title: 'Masuk sebagai Owner',
            variant: 'secondary',
            onClick: () => this.showOwnerLogin()
        });
        
        form.appendChild(googleBtn);
        form.appendChild(document.createElement('br'));
        form.appendChild(document.createElement('br'));
        form.appendChild(ownerBtn);
        
        wrapper.appendChild(logo);
        wrapper.appendChild(form);
        this.container.appendChild(wrapper);
    }

    async handleGoogleLogin() {
        try {
            await this.app.auth.signInWithGoogle();
            IOSComponents.Toast({ message: 'Login berhasil!' });
        } catch (error) {
            IOSComponents.Toast({ message: 'Login gagal: ' + error.message });
        }
    }

    showOwnerLogin() {
        const content = document.createElement('div');
        content.innerHTML = `
            <input type="text" id="owner-username" class="ios-input" placeholder="Username" style="margin-bottom: 12px;">
            <input type="password" id="owner-code" class="ios-input" placeholder="Kode Owner">
        `;
        
        IOSComponents.Modal({
            title: 'Login Owner',
            content: content,
            actions: [
                {
                    title: 'Batal',
                    variant: 'secondary',
                    onClick: () => {}
                },
                {
                    title: 'Masuk',
                    onClick: () => {
                        const code = document.getElementById('owner-code').value;
                        if (code === CONFIG.ownerCode) {
                            IOSComponents.Toast({ message: 'Login Owner berhasil!' });
                            // Set user as owner
                        } else {
                            IOSComponents.Toast({ message: 'Kode salah!' });
                        }
                    }
                }
            ]
        });
    }
}

class HomePage {
    constructor(container) {
        this.container = container;
    }

    async render() {
        this.container.innerHTML = '';
        
        const wrapper = document.createElement('div');
        wrapper.className = 'ios-pull-refresh';
        
        // Loading
        wrapper.appendChild(IOSComponents.Skeleton({ type: 'banner', count: 1 }));
        wrapper.appendChild(IOSComponents.Skeleton({ type: 'card', count: 3 }));
        
        this.container.appendChild(wrapper);
        
        try {
            const [events, anime] = await Promise.all([
                this.app.eventService.getActive(),
                this.app.animeService.getFeatured()
            ]);
            
            wrapper.innerHTML = '';
            
            if (events.length > 0) {
                wrapper.appendChild(this.renderEvents(events));
            }
            
            wrapper.appendChild(this.renderAnimeSection('Trending', anime.trending));
            wrapper.appendChild(this.renderAnimeSection('Terbaru', anime.newest));
            wrapper.appendChild(this.renderAnimeSection('Populer', anime.popular));
            
        } catch (error) {
            wrapper.innerHTML = '<p style="text-align:center;padding:40px;">Gagal memuat data</p>';
        }
    }

    renderEvents(events) {
        const container = document.createElement('div');
        container.className = 'ios-event-carousel';
        
        events.forEach(event => {
            const card = IOSComponents.Card({
                children: (() => {
                    const div = document.createElement('div');
                    div.innerHTML = `<h3>${event.title}</h3><p>${event.description}</p>`;
                    return div;
                })(),
                onClick: () => {}
            });
            container.appendChild(card);
        });
        
        return container;
    }

    renderAnimeSection(title, animeList) {
        const section = document.createElement('div');
        section.className = 'ios-anime-section';
        
        const header = document.createElement('div');
        header.className = 'ios-section-header';
        header.innerHTML = `<h3>${title}</h3>`;
        
        const grid = document.createElement('div');
        grid.className = 'ios-anime-grid';
        
        animeList.forEach(anime => {
            const card = document.createElement('div');
            card.className = 'ios-anime-card';
            card.innerHTML = `
                <div class="ios-anime-poster">
                    <img src="${anime.poster || 'https://via.placeholder.com/300x400'}" alt="${anime.title}">
                </div>
                <div class="ios-anime-info">
                    <h4>${anime.title}</h4>
                </div>
            `;
            card.addEventListener('click', () => this.app.openAnime(anime.id));
            grid.appendChild(card);
        });
        
        section.appendChild(header);
        section.appendChild(grid);
        return section;
    }
}

class SearchPage {
    constructor(container) {
        this.container = container;
    }

    render() {
        this.container.innerHTML = '';
        
        const searchBar = IOSComponents.SearchBar({
            onSearch: (query) => this.handleSearch(query)
        });
        
        this.resultsContainer = document.createElement('div');
        this.resultsContainer.className = 'ios-search-results';
        
        this.container.appendChild(searchBar);
        this.container.appendChild(this.resultsContainer);
    }

    async handleSearch(query) {
        if (!query) {
            this.resultsContainer.innerHTML = '';
            return;
        }
        
        this.resultsContainer.innerHTML = '<p style="text-align:center;padding:20px;">Mencari...</p>';
        
        try {
            const results = await this.app.animeService.search(query);
            
            this.resultsContainer.innerHTML = '';
            if (results.length === 0) {
                this.resultsContainer.innerHTML = '<p style="text-align:center;padding:20px;">Tidak ditemukan</p>';
                return;
            }
            
            const grid = document.createElement('div');
            grid.className = 'ios-anime-grid';
            
            results.forEach(anime => {
                const card = document.createElement('div');
                card.className = 'ios-anime-card';
                card.innerHTML = `
                    <div class="ios-anime-poster">
                        <img src="${anime.poster || 'https://via.placeholder.com/300x400'}" alt="${anime.title}">
                    </div>
                    <div class="ios-anime-info">
                        <h4>${anime.title}</h4>
                    </div>
                `;
                card.addEventListener('click', () => this.app.openAnime(anime.id));
                grid.appendChild(card);
            });
            
            this.resultsContainer.appendChild(grid);
        } catch (error) {
            this.resultsContainer.innerHTML = '<p style="text-align:center;padding:20px;">Error mencari</p>';
        }
    }
}

class FeedPage {
    constructor(container) {
        this.container = container;
    }

    async render() {
        this.container.innerHTML = '';
        
        const input = document.createElement('div');
        input.className = 'ios-feed-input';
        input.innerHTML = `
            <input type="text" class="ios-input" id="feed-input" placeholder="Apa yang kamu pikirkan?">
            <button class="ios-btn ios-btn-primary" onclick="app.postFeed()">Kirim</button>
        `;
        
        this.feedList = document.createElement('div');
        this.feedList.className = 'ios-feed-list';
        
        this.container.appendChild(input);
        this.container.appendChild(this.feedList);
        
        await this.loadFeed();
    }

    async loadFeed() {
        const posts = await this.app.feedService.getRecent(20);
        this.renderPosts(posts);
    }

    renderPosts(posts) {
        this.feedList.innerHTML = '';
        posts.forEach(post => {
            const item = document.createElement('div');
            item.className = 'ios-feed-item';
            item.innerHTML = `
                <div class="ios-feed-header">
                    <span class="ios-username">${post.username}</span>
                    <span class="ios-feed-time">${this.formatTime(post.createdAt)}</span>
                </div>
                <p>${post.content}</p>
                <div class="ios-feed-actions">
                    <button>❤️ ${post.likes || 0}</button>
                    <button>💬 ${post.replies || 0}</button>
                </div>
            `;
            this.feedList.appendChild(item);
        });
    }

    formatTime(timestamp) {
        if (!timestamp) return 'Baru saja';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date.toLocaleDateString('id-ID');
    }
}

class ProfilePage {
    constructor(container) {
        this.container = container;
    }

    render() {
        this.container.innerHTML = '';
        
        if (!state.user) {
            this.container.innerHTML = '<p style="text-align:center;padding:40px;">Silakan login</p>';
            return;
        }
        
        const profile = document.createElement('div');
        profile.className = 'ios-profile';
        
        const header = document.createElement('div');
        header.className = 'ios-profile-header';
        header.innerHTML = `
            <div class="ios-avatar ios-avatar-large">
                ${state.user.avatar ? `<img src="${state.user.avatar}" alt="">` : state.user.username[0].toUpperCase()}
            </div>
            <h2>${state.user.username}</h2>
            <p>Level ${state.user.level || 1} • ${state.user.balance || 0} Coins</p>
        `;
        
        const stats = document.createElement('div');
        stats.className = 'ios-profile-stats';
        stats.innerHTML = `
            <div><span>${state.user.watchHistory?.length || 0}</span><label>Tontonan</label></div>
            <div><span>${state.user.xp || 0}</span><label>XP</label></div>
            <div><span>${state.user.inventory?.length || 0}</span><label>Item</label></div>
        `;
        
        const menu = document.createElement('div');
        menu.className = 'ios-list';
        
        const items = [
            { title: 'Edit Profil', icon: '✏️', onClick: () => {} },
            { title: 'Toko', icon: '🛒', onClick: () => this.app.navigate('store') },
            { title: 'Pengaturan', icon: '⚙️', onClick: () => this.app.navigate('settings') },
            { title: 'Keluar', icon: '🚪', onClick: () => this.app.auth.signOut() }
        ];
        
        items.forEach(item => {
            menu.appendChild(IOSComponents.ListItem(item));
        });
        
        profile.appendChild(header);
        profile.appendChild(stats);
        profile.appendChild(menu);
        
        this.container.appendChild(profile);
    }
}

class SettingsPage {
    constructor(container) {
        this.container = container;
    }

    render() {
        this.container.innerHTML = '';
        
        const nav = IOSComponents.NavigationBar({ title: 'Pengaturan' });
        
        const list = document.createElement('div');
        list.className = 'ios-list';
        
        const items = [
            { title: 'Notifikasi', icon: '🔔', accessory: 'toggle' },
            { title: 'Tema Gelap', icon: '🌙', accessory: 'toggle' },
            { title: 'Bahasa', icon: '🌐', accessory: 'Indonesia' },
            { title: 'Tentang', icon: 'ℹ️', onClick: () => this.showAbout() }
        ];
        
        items.forEach(item => {
            list.appendChild(IOSComponents.ListItem(item));
        });
        
        this.container.appendChild(nav);
        this.container.appendChild(list);
    }

    showAbout() {
        IOSComponents.Modal({
            title: 'Tentang NanimeX',
            content: `<p>Versi ${CONFIG.version}</p><p>Platform streaming anime modern</p>`,
            actions: [{ title: 'OK', onClick: () => {} }]
        });
    }
}

class StorePage {
    constructor(container) {
        this.container = container;
    }

    render() {
        this.container.innerHTML = '';
        
        const nav = IOSComponents.NavigationBar({ title: 'Toko' });
        
        const balance = document.createElement('div');
        balance.className = 'ios-store-balance';
        balance.innerHTML = `
            <span>Saldo Anda</span>
            <h2>${state.user?.balance || 0} Coins</h2>
        `;
        
        const items = document.createElement('div');
        items.className = 'ios-store-items';
        
        const products = [
            { name: 'VIP Bronze', price: 1000, icon: '🥉' },
            { name: 'VIP Silver', price: 2500, icon: '🥈' },
            { name: 'VIP Gold', price: 5000, icon: '🥇' }
        ];
        
        products.forEach(product => {
            const card = IOSComponents.Card({
                children: (() => {
                    const div = document.createElement('div');
                    div.className = 'ios-store-item';
                    div.innerHTML = `
                        <span class="ios-store-icon">${product.icon}</span>
                        <div class="ios-store-info">
                            <h4>${product.name}</h4>
                            <p>${product.price} Coins</p>
                        </div>
                        <button class="ios-btn ios-btn-small ios-btn-primary">Beli</button>
                    `;
                    return div;
                })()
            });
            items.appendChild(card);
        });
        
        this.container.appendChild(nav);
        this.container.appendChild(balance);
        this.container.appendChild(items);
    }
}

class WatchPage {
    constructor(container) {
        this.container = container;
    }

    async render(params = {}) {
        this.container.innerHTML = '';
        
        if (!params.animeId) {
            this.container.innerHTML = '<p style="text-align:center;padding:40px;">Pilih anime dulu</p>';
            return;
        }
        
        const anime = await this.app.animeService.getById(params.animeId);
        
        if (!anime) {
            this.container.innerHTML = '<p style="text-align:center;padding:40px;">Anime tidak ditemukan</p>';
            return;
        }
        
        const nav = IOSComponents.NavigationBar({
            title: anime.title,
            leftButton: '<button class="ios-text-btn" onclick="app.navigate(\'home\')">‹ Kembali</button>'
        });
        
        const video = document.createElement('div');
        video.className = 'ios-video-player';
        video.innerHTML = `
            <video controls poster="${anime.poster}">
                <source src="${anime.videoUrl || anime.episodes?.[0]?.videoUrl}" type="video/mp4">
            </video>
        `;
        
        const info = document.createElement('div');
        info.className = 'ios-anime-detail';
        info.innerHTML = `
            <h2>${anime.title}</h2>
            <p>${anime.description || 'Tidak ada deskripsi'}</p>
            <div class="ios-anime-meta">
                <span>⭐ ${anime.rating || 'N/A'}</span>
                <span>👁️ ${anime.views || 0}</span>
                <span>📅 ${anime.year || 'N/A'}</span>
            </div>
        `;
        
        this.container.appendChild(nav);
        this.container.appendChild(video);
        this.container.appendChild(info);
    }
}

// ==================== MAIN APPLICATION ====================
class NanimeXApp {
    constructor() {
        this.container = document.getElementById('app');
        this.pages = {};
    }

    async init() {
        // Initialize Firebase
        const app = initializeApp(CONFIG.firebase);
        const auth = getAuth(app);
        const db = getFirestore(app);
        const storage = getStorage(app);
        
        // Initialize Services
        this.auth = new AuthManager(auth, db);
        this.animeService = new AnimeService(db);
        this.eventService = new EventService(db);
        this.feedService = new FeedService(db);
        
        // Initialize Pages
        this.pages = {
            home: new HomePage(this.container),
            feed: new FeedPage(this.container),
            search: new SearchPage(this.container),
            profile: new ProfilePage(this.container),
            settings: new SettingsPage(this.container),
            store: new StorePage(this.container),
            watch: new WatchPage(this.container)
        };
        
        // Set app reference to pages
        Object.values(this.pages).forEach(page => page.app = this);
        
        // Setup UI
        this.setupNavigation();
        
        // Check auth
        await this.auth.init();
        
        if (state.user) {
            this.showMainApp();
        } else {
            this.showAuthScreen();
        }
        
        // Subscribe state
        state.subscribe((newState) => this.onStateChange(newState));
    }

    setupNavigation() {
        const tabs = [
            { id: 'home', label: 'Beranda', icon: '🏠' },
            { id: 'feed', label: 'Feed', icon: '💬' },
            { id: 'search', label: 'Cari', icon: '🔍' },
            { id: 'profile', label: 'Profil', icon: '👤' }
        ];
        
        this.tabBar = IOSComponents.TabBar({
            tabs,
            activeTab: 'home',
            onChange: (tabId) => this.navigate(tabId)
        });
        
        document.body.appendChild(this.tabBar);
    }

    showAuthScreen() {
        this.container.innerHTML = '';
        if (this.tabBar) this.tabBar.style.display = 'none';
        const authScreen = new AuthScreen(this.container, this);
        authScreen.render();
    }

    showMainApp() {
        this.container.innerHTML = '';
        if (this.tabBar) this.tabBar.style.display = 'flex';
        this.navigate('home');
    }

    navigate(pageId, params = {}) {
        if (this.currentPage === pageId && !params.animeId) return;
        
        // Update tab
        if (this.tabBar) {
            const items = this.tabBar.querySelectorAll('.ios-tab-item');
            items.forEach((item, idx) => {
                const tabs = ['home', 'feed', 'search', 'profile'];
                item.classList.toggle('active', tabs[idx] === pageId);
            });
        }
        
        // Render page
        const page = this.pages[pageId];
        if (page) {
            page.render(params);
            this.currentPage = pageId;
            state.setPage(pageId);
        }
        
        window.scrollTo(0, 0);
    }

    onStateChange(newState) {
        if (!newState.user && this.currentPage !== 'auth') {
            this.showAuthScreen();
        } else if (newState.user && !this.currentPage) {
            this.showMainApp();
        }
    }

    openAnime(animeId) {
        this.navigate('watch', { animeId });
    }

    async postFeed() {
        const input = document.getElementById('feed-input');
        if (!input || !input.value.trim()) return;
        
        try {
            await this.feedService.post(input.value, state.user);
            input.value = '';
            IOSComponents.Toast({ message: 'Posted!' });
            if (this.currentPage === 'feed') {
                this.pages.feed.loadFeed();
            }
        } catch (error) {
            IOSComponents.Toast({ message: 'Gagal post: ' + error.message });
        }
    }
}

// ==================== INITIALIZATION ====================
const app = new NanimeXApp();

// Register Service Worker
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
        .then(() => console.log('SW registered'))
        .catch(() => console.log('SW registration failed'));
}

// Start app
document.addEventListener('DOMContentLoaded', () => {
    const splash = document.getElementById('splash-screen');
    
    setTimeout(() => {
        splash.classList.add('fade-out');
        setTimeout(() => {
            splash.remove();
            app.init();
        }, 500);
    }, 2000);
});
