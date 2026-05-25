import { auth, db } from './api.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { collection, getDocs, query, where, addDoc, serverTimestamp, updateDoc, doc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

let currentUser = null;
let allUsers = [];

// Auth State Listener
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = '../login.html';
        return;
    }
    
    currentUser = user;
    loadAdminData();
});

// Load all admin data
async function loadAdminData() {
    try {
        // Fetch all users from Firestore
        const usersSnapshot = await getDocs(collection(db, 'users'));
        allUsers = usersSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        updateStatistics();
        renderUsersTable(allUsers);
    } catch (error) {
        console.error('Error loading admin data:', error);
        alert('خطأ في تحميل البيانات');
    }
}

// Update statistics
function updateStatistics() {
    const totalUsers = allUsers.length;
    const freeUsers = allUsers.filter(u => u.plan === 'free').length;
    const proUsers = allUsers.filter(u => u.plan === 'pro').length;
    const ultraUsers = allUsers.filter(u => u.plan === 'ultra').length;
    const totalCredits = allUsers.reduce((sum, u) => sum + (u.credits || 0), 0);
    const avgCredits = totalUsers > 0 ? Math.floor(totalCredits / totalUsers) : 0;

    document.getElementById('totalUsers').textContent = totalUsers;
    document.getElementById('freeUsers').textContent = freeUsers;
    document.getElementById('proUsers').textContent = proUsers;
    document.getElementById('ultraUsers').textContent = ultraUsers;
    document.getElementById('totalCreditsUsed').textContent = totalCredits;
    document.getElementById('avgCreditsPerUser').textContent = avgCredits;
}

// Render users table
function renderUsersTable(users) {
    const tbody = document.getElementById('usersTableBody');
    const emptyState = document.getElementById('emptyState');

    if (users.length === 0) {
        tbody.classList.add('hidden');
        emptyState.classList.remove('hidden');
        return;
    }

    tbody.classList.remove('hidden');
    emptyState.classList.add('hidden');

    tbody.innerHTML = users.map(u => {
        const planBadgeClass = {
            'free': 'badge-free',
            'pro': 'badge-pro',
            'ultra': 'badge-ultra'
        }[u.plan] || 'badge-free';

        const createdDate = u.createdAt ? new Date(u.createdAt.toDate()).toLocaleDateString('ar-EG') : 'N/A';
        const planName = { 'free': 'Free', 'pro': 'Pro', 'ultra': 'Ultra' }[u.plan] || 'Free';

        return `
            <tr class="user-row">
                <td class="py-4 px-4 text-gray-900 font-semibold">${u.displayName || 'مستخدم'}</td>
                <td class="py-4 px-4 text-gray-600">${u.email}</td>
                <td class="py-4 px-4">
                    <span class="px-3 py-1 rounded-full text-sm font-bold ${planBadgeClass}">
                        ${planName}
                    </span>
                </td>
                <td class="py-4 px-4 text-gray-900 font-semibold">${u.credits || 0}</td>
                <td class="py-4 px-4 text-gray-600">${createdDate}</td>
                <td class="py-4 px-4">
                    <button onclick="editUser('${u.id}')" class="text-blue-600 hover:text-blue-800 font-bold">
                        <i class="fa-solid fa-edit"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Search users
document.getElementById('searchUsers').addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    const filtered = allUsers.filter(u => 
        u.email.toLowerCase().includes(searchTerm) || 
        (u.displayName && u.displayName.toLowerCase().includes(searchTerm))
    );
    renderUsersTable(filtered);
});

// Send message to specific user
window.sendMessageToUser = async () => {
    const email = document.getElementById('specificUserEmail').value.trim();
    const message = document.getElementById('specificUserMessage').value.trim();

    if (!email || !message) {
        alert('يرجى ملء جميع الحقول');
        return;
    }

    try {
        const user = allUsers.find(u => u.email === email);
        if (!user) {
            alert('المستخدم غير موجود');
            return;
        }

        // Add notification to user's notifications collection
        await addDoc(collection(db, 'users', user.id, 'notifications'), {
            title: 'رسالة من الإدارة',
            message: message,
            type: 'info',
            createdAt: serverTimestamp(),
            read: false
        });

        alert('تم إرسال الرسالة بنجاح');
        document.getElementById('specificUserEmail').value = '';
        document.getElementById('specificUserMessage').value = '';
    } catch (error) {
        console.error('Error sending message:', error);
        alert('خطأ في إرسال الرسالة');
    }
};

// Send update to all users
window.sendUpdateToAll = async () => {
    const title = document.getElementById('updateTitle').value.trim();
    const message = document.getElementById('updateMessage').value.trim();

    if (!title || !message) {
        alert('يرجى ملء جميع الحقول');
        return;
    }

    try {
        // Send notification to all users
        for (const user of allUsers) {
            await addDoc(collection(db, 'users', user.id, 'notifications'), {
                title: title,
                message: message,
                type: 'info',
                createdAt: serverTimestamp(),
                read: false
            });
        }

        alert(`تم إرسال التحديث إلى ${allUsers.length} مستخدم بنجاح`);
        document.getElementById('updateTitle').value = '';
        document.getElementById('updateMessage').value = '';
    } catch (error) {
        console.error('Error sending update:', error);
        alert('خطأ في إرسال التحديث');
    }
};

// Edit user (placeholder)
window.editUser = (userId) => {
    alert('سيتم فتح صفحة تحرير المستخدم قريباً');
};
