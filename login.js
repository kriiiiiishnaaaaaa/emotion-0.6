// Login functionality - Using localStorage for GitHub Pages
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const loginBtn = document.getElementById('loginBtn');
    const errorMessage = document.getElementById('errorMessage');
    const successMessage = document.getElementById('successMessage');

    // Check if user is already logged in
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    if (isLoggedIn === 'true') {
        window.location.href = 'dashboard.html';
    }

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        // Hide previous messages
        errorMessage.style.display = 'none';
        successMessage.style.display = 'none';
        
        // Disable button
        loginBtn.disabled = true;
        loginBtn.textContent = 'Logging in...';

        try {
            // Get users from localStorage
            const users = JSON.parse(localStorage.getItem('users') || '[]');
            
            // Find user
            const user = users.find(u => u.email === email);
            
            if (!user) {
                errorMessage.textContent = 'No account found with this email.';
                errorMessage.style.display = 'block';
                loginBtn.disabled = false;
                loginBtn.textContent = 'Login';
                return;
            }

            // Check password
            const decodedPassword = atob(user.password);
            if (decodedPassword !== password) {
                errorMessage.textContent = 'Incorrect password.';
                errorMessage.style.display = 'block';
                loginBtn.disabled = false;
                loginBtn.textContent = 'Login';
                return;
            }

            // Set current user
            const currentUser = {
                id: user.id,
                name: user.name,
                email: user.email,
                createdAt: user.createdAt
            };
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            localStorage.setItem('isLoggedIn', 'true');

            successMessage.textContent = 'Login successful! Redirecting...';
            successMessage.style.display = 'block';

            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);

        } catch (error) {
            console.error('Login error:', error);
            
            errorMessage.textContent = 'Login failed. Please try again.';
            errorMessage.style.display = 'block';
            
            loginBtn.disabled = false;
            loginBtn.textContent = 'Login';
        }
    });
});
