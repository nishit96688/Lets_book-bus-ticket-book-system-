// profile.js - Lets Book

let currentUser = null;

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadProfile();
});

function checkAuth() {
    const user = localStorage.getItem('user');
    if (!user) {
        window.location.href = '/login?redirect=' + encodeURIComponent(window.location.href);
    } else {
        currentUser = JSON.parse(user);
    }
}

async function loadProfile() {
    try {
        const response = await fetch('/api/profile', {
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            }
        });
        
        if (response.ok) {
            const user = await response.json();
            displayProfile(user);
        } else {
            showAlert('Failed to load profile', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showAlert('Network error', 'error');
    }
}

function displayProfile(user) {
    document.getElementById('fullName').value = user.full_name || '';
    document.getElementById('email').value = user.email || '';
    document.getElementById('phone').value = user.phone || '';
    
    // Update avatar
    const avatar = document.getElementById('profileAvatar');
    const initial = (user.full_name || 'U').charAt(0).toUpperCase();
    avatar.textContent = initial;
    
    document.getElementById('profileName').textContent = user.full_name || 'User';
    
    const roleText = user.role === 'user' ? 'Passenger' : (user.role === 'operator' ? 'Bus Operator' : 'Admin');
    document.getElementById('profileRole').textContent = roleText;
}

function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const button = input.nextElementSibling;
    const icon = button.querySelector('i');
    
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    } else {
        input.type = 'password';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    }
}

async function saveProfile() {
    const fullName = document.getElementById('fullName').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    // Validation
    if (!fullName) {
        showAlert('Please enter your full name', 'error');
        return;
    }
    
    if (!phone) {
        showAlert('Please enter your phone number', 'error');
        return;
    }
    
    // Phone number validation
    if (!/^\d{10}$/.test(phone)) {
        showAlert('Please enter a valid 10-digit phone number', 'error');
        return;
    }
    
    // Password change validation (if user wants to change password)
    if (currentPassword || newPassword || confirmPassword) {
        if (!currentPassword) {
            showAlert('Please enter current password to change password', 'error');
            return;
        }
        
        if (!newPassword) {
            showAlert('Please enter new password', 'error');
            return;
        }
        
        if (newPassword.length < 6) {
            showAlert('New password must be at least 6 characters', 'error');
            return;
        }
        
        if (newPassword !== confirmPassword) {
            showAlert('New passwords do not match', 'error');
            return;
        }
    }
    
    const requestData = {
        full_name: fullName,
        phone: phone
    };
    
    if (currentPassword && newPassword) {
        requestData.current_password = currentPassword;
        requestData.new_password = newPassword;
    }
    
    try {
        const response = await fetch('/api/profile/update', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            },
            body: JSON.stringify(requestData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert('Profile updated successfully!', 'success');
            
            // Clear password fields
            document.getElementById('currentPassword').value = '';
            document.getElementById('newPassword').value = '';
            document.getElementById('confirmPassword').value = '';
            
            // Update local storage user data
            if (currentUser) {
                currentUser.full_name = fullName;
                localStorage.setItem('user', JSON.stringify(currentUser));
            }
            
            // Reload profile display
            loadProfile();
            
            // Update header profile name
            updateHeaderProfile(fullName);
            
            setTimeout(() => {
                window.location.href = '/';
            }, 1500);
        } else {
            showAlert(data.error || 'Failed to update profile', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showAlert('Network error. Please try again.', 'error');
    }
}

function updateHeaderProfile(fullName) {
    const profileNameSpan = document.getElementById('profileFullName');
    const profileInitial = document.getElementById('profileInitial');
    
    if (profileNameSpan) {
        profileNameSpan.textContent = fullName;
    }
    
    if (profileInitial) {
        const initial = fullName.charAt(0).toUpperCase();
        profileInitial.textContent = initial;
    }
}

function showAlert(message, type) {
    const alertDiv = document.getElementById('alertMessage');
    alertDiv.style.display = 'block';
    alertDiv.className = `alert alert-${type}`;
    alertDiv.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : (type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle')}"></i> ${message}`;
    
    setTimeout(() => {
        alertDiv.style.display = 'none';
    }, 3000);
}