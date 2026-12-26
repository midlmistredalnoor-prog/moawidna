// ===== إعدادات Firebase الخاصة بمشروعك =====
const firebaseConfig = {
    apiKey: "AIzaSyCvtS5ZF_9c3WUTydA-5TFQvH341LGy2oQ",
    authDomain: "appointments-941bd.firebaseapp.com",
    databaseURL: "https://appointments-941bd-default-rtdb.firebaseio.com",
    projectId: "appointments-941bd",
    storageBucket: "appointments-941bd.firebasestorage.app",
    messagingSenderId: "1076852056771",
    appId: "1:1076852056771:web:981b9bab42262cf384f876"
};

// تهيئة Firebase وربطه بقاعدة البيانات
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// ===== المتغيرات الأساسية =====
const DAYS_OF_WEEK = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const MOTIVATIONAL_MESSAGES = [
    'المواعين تخلص بسرعة لما نتعاون 🌷',
    'كل واحدة ودورها، والبيت يبقى نظيف ومرتب 💖',
    'التعاون بين الأخوات بركة 🌸',
    'شغل اليوم هين لو اتقسم بيننا ✨',
    'أنتِ نجمة البيت، استمري 💫',
    'الترتيب بيخلي الحياة أحلى 🎀',
    'لمة أخوات = سعادة وبركة 💕'
];

// عناصر DOM
const nameInput = document.getElementById('nameInput');
const addBtn = document.getElementById('addBtn');
const namesList = document.getElementById('namesList');
const generateBtn = document.getElementById('generateBtn');
const scheduleContainer = document.getElementById('scheduleContainer');
const weekSchedule = document.getElementById('weekSchedule');
const statsSection = document.getElementById('statsSection');
const currentName = document.getElementById('currentName');
const progressFill = document.getElementById('progressFill');
const progressPercent = document.getElementById('progressPercent');
const completedCount = document.getElementById('completedCount');
const remainingCount = document.getElementById('remainingCount');
const resetBtn = document.getElementById('resetBtn');
const motivationalEl = document.getElementById('motivational');
const celebrationContainer = document.getElementById('celebrationContainer');

// حالة التطبيق
let state = {
    names: [],
    schedule: [],
    rotationIndex: 0
};

// ===== الاستماع للتغييرات من Firebase (المزامنة الفورية) =====
function listenToChanges() {
    database.ref('schedule').on('value', (snapshot) => {
        const data = snapshot.val();
        if (data) {
            state = data;
            renderNames();
            renderSchedule();
        }
    }, (error) => {
        console.error('خطأ في الاتصال بـ Firebase:', error);
        showNotification('⚠️ تأكدي من اتصال الإنترنت', 'warning');
    });
}

// ===== حفظ البيانات في Firebase =====
function saveState() {
    database.ref('schedule').set(state)
        .catch((error) => {
            console.error('خطأ في الحفظ:', error);
            showNotification('⚠️ فشل حفظ البيانات', 'warning');
        });
}

// ===== عرض الأسماء =====
function renderNames() {
    namesList.innerHTML = '';
    
    if (state.names.length === 0) {
        namesList.innerHTML = '<p class="empty-state">✨ أضيفي أسماء الأخوات للبدء ✨</p>';
        return;
    }
    
    state.names.forEach((name, index) => {
        const card = document.createElement('div');
        card.className = 'name-card';
        card.innerHTML = `
            <span class="name-text">${escapeHtml(name)}</span>
            <div class="name-actions">
                <button class="icon-btn" onclick="editName(${index})" title="تعديل">✏️</button>
                <button class="icon-btn" onclick="deleteName(${index})" title="حذف">🗑️</button>
            </div>
        `;
        namesList.appendChild(card);
    });
}

// ===== إضافة اسم =====
function addName() {
    const name = nameInput.value.trim();
    
    if (!name) {
        showNotification('⚠️ اكتبي اسم الأخت أولاً', 'warning');
        nameInput.focus();
        return;
    }
    
    if (state.names.some(n => n.toLowerCase() === name.toLowerCase())) {
        showNotification('⚠️ هذا الاسم موجود بالفعل', 'warning');
        nameInput.focus();
        return;
    }
    
    state.names.push(name);
    nameInput.value = '';
    saveState();
    showNotification('💖 تم إضافة الاسم بنجاح', 'success');
}

// ===== تعديل اسم =====
function editName(index) {
    const oldName = state.names[index];
    const newName = prompt('اكتبي الاسم الجديد:', oldName);
    
    if (newName === null) return;
    
    const trimmed = newName.trim();
    if (!trimmed) {
        showNotification('⚠️ الاسم لا يمكن أن يكون فارغًا', 'warning');
        return;
    }
    
    if (state.names.some((n, i) => i !== index && n.toLowerCase() === trimmed.toLowerCase())) {
        showNotification('⚠️ هذا الاسم موجود بالفعل', 'warning');
        return;
    }
    
    state.schedule.forEach(item => {
        if (item.name === oldName) item.name = trimmed;
    });
    
    state.names[index] = trimmed;
    saveState();
    showNotification('✅ تم تعديل الاسم', 'success');
}

// ===== حذف اسم =====
function deleteName(index) {
    const name = state.names[index];
    if (!confirm(`هل تريدين حذف "${name}"؟`)) return;
    
    state.names.splice(index, 1);
    state.schedule = state.schedule.filter(item => item.name !== name);
    saveState();
    showNotification('🗑️ تم حذف الاسم', 'info');
}

// ===== توليد الجدول =====
function generateSchedule() {
    if (state.names.length === 0) {
        showNotification('⚠️ أضيفي أسماء الأخوات أولاً', 'warning');
        return;
    }
    
    state.schedule = DAYS_OF_WEEK.map((day, i) => {
        const nameIndex = (state.rotationIndex + i) % state.names.length;
        return {
            day: day,
            name: state.names[nameIndex],
            completed: false
        };
    });
    
    state.rotationIndex = (state.rotationIndex + 7) % state.names.length;
    
    saveState();
    showNotification('🌸 تم توزيع الأيام بنجاح', 'success');
}

// ===== عرض الجدول =====
function renderSchedule() {
    if (state.schedule.length === 0) {
        scheduleContainer.classList.add('hidden');
        statsSection.classList.add('hidden');
        return;
    }
    
    scheduleContainer.classList.remove('hidden');
    statsSection.classList.remove('hidden');
    
    weekSchedule.innerHTML = '';
    
    state.schedule.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = 'day-card' + (item.completed ? ' completed' : '');
        
        const statusIcon = item.completed ? '✅' : '🌸';
        const btnText = item.completed ? '✨ تم الإنجاز' : '💗 خلصت غسيل';
        const btnClass = 'complete-btn' + (item.completed ? ' done' : '');
        
        card.innerHTML = `
            <div class="day-info">
                <div class="day-name">${statusIcon} ${item.day}</div>
                <div class="assigned-name">👑 ${escapeHtml(item.name)}</div>
            </div>
            <button class="${btnClass}" ${item.completed ? 'disabled' : ''} onclick="completeTask(${index})">
                ${btnText}
            </button>
        `;
        
        weekSchedule.appendChild(card);
    });
    
    updateStats();
}

// ===== إكمال المهمة =====
function completeTask(index) {
    if (state.schedule[index].completed) return;
    
    state.schedule[index].completed = true;
    saveState();
    triggerCelebration();
    showNotification(`💖 أحسنتِ! ${state.schedule[index].name} أنجزت مهمتها`, 'success');
}

// ===== تحديث الإحصائيات =====
function updateStats() {
    const total = state.schedule.length;
    const completed = state.schedule.filter(item => item.completed).length;
    const remaining = total - completed;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    completedCount.textContent = completed;
    remainingCount.textContent = remaining;
    progressFill.style.width = percent + '%';
    progressPercent.textContent = percent + '%';
    
    const current = state.schedule.find(item => !item.completed);
    currentName.textContent = current ? current.name : '🎉 تم إنجاز كل شيء!';
}

// ===== إعادة ضبط الأسبوع =====
function resetWeek() {
    if (state.schedule.length === 0) {
        showNotification('⚠️ لا يوجد جدول لإعادة ضبطه', 'warning');
        return;
    }
    
    if (!confirm('هل تريدين إعادة ضبط إنجازات الأسبوع؟ (الأسماء والترتيب ستبقى كما هي)')) return;
    
    state.schedule.forEach(item => item.completed = false);
    
    state.schedule.forEach((item, i) => {
        const nameIndex = i % state.names.length;
        item.name = state.names[nameIndex];
    });
    
    state.rotationIndex = 0;
    
    saveState();
    showNotification('🔄 تم إعادة ضبط الأسبوع', 'info');
}

// ===== تأثير الاحتفال =====
function triggerCelebration() {
    const emojis = ['💖', '🌸', '✨', '💗', '🌷', '⭐', '💕', '🎀', '🌺'];
    const count = 25;
    
    for (let i = 0; i < count; i++) {
        setTimeout(() => {
            const item = document.createElement('div');
            item.className = 'celebration-item';
            item.textContent = emojis[Math.floor(Math.random() * emojis.length)];
            item.style.left = Math.random() * 100 + '%';
            item.style.top = '-50px';
            item.style.animationDuration = (2 + Math.random() * 2) + 's';
            item.style.fontSize = (1.5 + Math.random() * 1.5) + 'rem';
            celebrationContainer.appendChild(item);
            
            setTimeout(() => item.remove(), 4000);
        }, i * 60);
    }
}

// ===== الإشعارات =====
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        padding: 12px 24px;
        border-radius: 15px;
        color: white;
        font-weight: 600;
        z-index: 10000;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
        animation: slideDown 0.3s ease;
        background: ${type === 'success' ? 'linear-gradient(135deg, #6bcf6b, #4caf50)' : 
                     type === 'warning' ? 'linear-gradient(135deg, #ffb74d, #ff9800)' : 
                     'linear-gradient(135deg, #ffb6c9, #ff8fab)'};
    `;
    
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideDown {
            from { transform: translate(-50%, -100px); opacity: 0; }
            to { transform: translate(-50%, 0); opacity: 1; }
        }
    `;
    if (!document.querySelector('style[data-notification]')) {
        style.setAttribute('data-notification', 'true');
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.transition = 'all 0.3s ease';
        notification.style.opacity = '0';
        notification.style.transform = 'translate(-50%, -100px)';
        setTimeout(() => notification.remove(), 300);
    }, 2500);
}

// ===== تغيير العبارة التحفيزية =====
function rotateMotivational() {
    const msg = MOTIVATIONAL_MESSAGES[Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length)];
    motivationalEl.style.opacity = '0';
    setTimeout(() => {
        motivationalEl.textContent = msg;
        motivationalEl.style.opacity = '1';
    }, 300);
}

// ===== دالة مساعدة لحماية النصوص =====
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ===== ربط الأحداث =====
addBtn.addEventListener('click', addName);
nameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addName();
});
generateBtn.addEventListener('click', generateSchedule);
resetBtn.addEventListener('click', resetWeek);

// ===== التهيئة عند تحميل الصفحة =====
document.addEventListener('DOMContentLoaded', () => {
    listenToChanges();
    rotateMotivational();
    setInterval(rotateMotivational, 10000);
});