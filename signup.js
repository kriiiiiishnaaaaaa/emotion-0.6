// Signup functionality - Using localStorage for GitHub Pages
document.addEventListener('DOMContentLoaded', () => {
    const signupForm = document.getElementById('signupForm');
    const signupBtn = document.getElementById('signupBtn');
    const errorMessage = document.getElementById('errorMessage');
    const successMessage = document.getElementById('successMessage');

    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        // Hide previous messages
        errorMessage.style.display = 'none';
        successMessage.style.display = 'none';

        // Validate passwords match
        if (password !== confirmPassword) {
            errorMessage.textContent = 'Passwords do not match!';
            errorMessage.style.display = 'block';
            return;
        }

        // Validate password length
        if (password.length < 6) {
            errorMessage.textContent = 'Password must be at least 6 characters!';
            errorMessage.style.display = 'block';
            return;
        }

        // Disable button
        signupBtn.disabled = true;
        signupBtn.textContent = 'Creating Account...';

        try {
            // Get existing users from localStorage
            let users = JSON.parse(localStorage.getItem('users') || '[]');
            
            // Check if email already exists
            const existingUser = users.find(u => u.email === email);
            if (existingUser) {
                errorMessage.textContent = 'An account with this email already exists.';
                errorMessage.style.display = 'block';
                signupBtn.disabled = false;
                signupBtn.textContent = 'Create Account';
                return;
            }

            // Create new user
            const newUser = {
                id: Date.now().toString(),
                name: name,
                email: email,
                password: btoa(password), // Simple encoding (not secure for production)
                createdAt: new Date().toISOString()
            };

            // Add user to array
            users.push(newUser);
            
            // Save to localStorage
            localStorage.setItem('users', JSON.stringify(users));

            // Auto-login the user
            const currentUser = {
                id: newUser.id,
                name: newUser.name,
                email: newUser.email,
                createdAt: newUser.createdAt
            };
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            localStorage.setItem('isLoggedIn', 'true');

            successMessage.textContent = 'Account created successfully! Redirecting...';
            successMessage.style.display = 'block';

            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);

        } catch (error) {
            console.error('Signup error:', error);
            
            errorMessage.textContent = 'Signup failed. Please try again.';
            errorMessage.style.display = 'block';
            
            signupBtn.disabled = false;
            signupBtn.textContent = 'Create Account';
        }
    });
});
