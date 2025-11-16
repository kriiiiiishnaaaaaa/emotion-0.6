// Profile page functionality
let currentUser = null;

// Check authentication
const isLoggedIn = localStorage.getItem('isLoggedIn');
if (isLoggedIn !== 'true') {
    window.location.href = 'login.html';
} else {
    currentUser = JSON.parse(localStorage.getItem('currentUser'));
    loadProfile();
    loadEmotionStats();
    loadActivity();
}

// Logout
document.getElementById('logoutBtn')?.addEventListener('click', async (e) => {
    e.preventDefault();
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
});

// Load profile info
function loadProfile() {
    document.getElementById('profileName').textContent = currentUser.name || 'User';
    document.getElementById('profileEmail').textContent = currentUser.email;
    
    const creationDate = new Date(currentUser.createdAt);
    document.getElementById('memberSince').textContent = creationDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Load emotion statistics
async function loadEmotionStats() {
    try {
        const emotionLogs = JSON.parse(localStorage.getItem('emotionLogs') || '[]');
        const userEmotions = emotionLogs.filter(log => log.userId === currentUser.id);
        
        if (userEmotions.length > 0) {
            const emotionCounts = {
                happy: 0,
                sad: 0,
                angry: 0,
                fearful: 0,
                neutral: 0,
                surprised: 0,
                disgusted: 0
            };
            
            userEmotions.forEach(log => {
                const emotion = log.emotion.toLowerCase();
                if (emotionCounts.hasOwnProperty(emotion)) {
                    emotionCounts[emotion]++;
                }
            });
            
            document.getElementById('happyCount').textContent = emotionCounts.happy;
            document.getElementById('sadCount').textContent = emotionCounts.sad;
            document.getElementById('angryCount').textContent = emotionCounts.angry;
            document.getElementById('fearCount').textContent = emotionCounts.fearful;
            document.getElementById('neutralCount').textContent = emotionCounts.neutral;
            document.getElementById('surpriseCount').textContent = emotionCounts.surprised;
        }
    } catch (error) {
        console.error('Error loading emotion stats:', error);
    }
}

// Load recent activity
async function loadActivity() {
    const activityList = document.getElementById('activityList');
    
    try {
        const chatLogs = JSON.parse(localStorage.getItem('chatLogs') || '[]');
        const userChats = chatLogs.filter(chat => chat.userId === currentUser.id);
        
        if (userChats.length > 0) {
            activityList.innerHTML = '';
            
            userChats.slice(-10).reverse().forEach(chat => {
                const activityItem = document.createElement('div');
                activityItem.className = 'activity-item';
                
                const date = new Date(chat.timestamp);
                const timeAgo = getTimeAgo(date);
                
                activityItem.innerHTML = `
                    <strong>${chat.emotion ? '😊' : '💬'} Chat Session</strong>
                    <p>${chat.message.substring(0, 50)}${chat.message.length > 50 ? '...' : ''}</p>
                    <small>${timeAgo}</small>
                `;
                
                activityList.appendChild(activityItem);
            });
        } else {
            activityList.innerHTML = '<p>No recent activity</p>';
        }
    } catch (error) {
        console.error('Error loading activity:', error);
        activityList.innerHTML = '<p>Error loading activity</p>';
    }
}

// Get time ago string
function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    
    return "Just now";
}
