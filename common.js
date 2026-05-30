// common.js - Top-Right Animated Toast Notification System

// ========== TOAST NOTIFICATION ==========
function showToast(message, type = 'success') {
    // Remove existing toast with same message? (optional, avoid duplicates)
    // const existingToast = document.querySelector('.custom-toast');
    // if (existingToast && existingToast.querySelector('.toast-message')?.innerText === message) return;

    // Icon mapping
    const icons = {
        success: '✔',
        error: '❌',
        warning: '⚠️',
        info: '🔍'
    };

    const icon = icons[type] || 'ℹ️';
    
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `custom-toast toast-${type}`;
    toast.setAttribute('data-type', type);
    
    toast.innerHTML = `
        <div class="toast-icon">${icon}</div>
        <div class="toast-message">${message}</div>
        <button class="toast-close">&times;</button>
        <div class="toast-progress"></div>
    `;
    
    document.body.appendChild(toast);
    
    // Add close button functionality
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => {
        removeToast(toast);
    });
    
    // Auto remove after 4 seconds, with pause on hover
    let timeoutId = setTimeout(() => {
        removeToast(toast);
    }, 4000);
    
    // Pause timer on hover
    toast.addEventListener('mouseenter', () => {
        clearTimeout(timeoutId);
    });
    
    toast.addEventListener('mouseleave', () => {
        timeoutId = setTimeout(() => {
            removeToast(toast);
        }, 1000); // Resume with 1 second remaining feel
    });
    
    // Trigger animation (class already has animation, but ensure it plays)
    toast.style.animation = 'slideInRight 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55) forwards';
}

function removeToast(toast) {
    if (!toast || !toast.parentNode) return;
    toast.style.animation = 'fadeOutRight 0.3s ease forwards';
    setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
}

// Inject CSS dynamically
(function injectToastStyles() {
    if (document.getElementById('toast-styles')) return;
    
    const style = document.createElement('style');
    style.id = 'toast-styles';
    style.textContent = `
        /* Toast Container - Fixed top-right */
        .custom-toast {
            position: fixed;
            top: 20px;
            right: 20px;
            background: white;
            border-radius: 12px;
            padding: 14px 20px;
            padding-right: 45px;
            display: flex;
            align-items: center;
            gap: 14px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.02);
            z-index: 10000;
            min-width: 280px;
            max-width: 380px;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            border-left: 5px solid;
            backdrop-filter: blur(2px);
            cursor: default;
            transition: all 0.2s ease;
        }
        
        /* Border-left colors */
        .toast-success { border-left-color: #10b981; background: #f0fdf4; }
        .toast-error { border-left-color: #ef4444; background: #fef2f2; }
        .toast-warning { border-left-color: #f59e0b; background: #fffbeb; }
        .toast-info { border-left-color: #3b82f6; background: #eff6ff; }
        
        /* Icon styling */
        .toast-icon {
            font-size: 24px;
            font-weight: 600;
            width: 32px;
            text-align: center;
            filter: drop-shadow(0 2px 4px rgba(0,0,0,0.1));
        }
        
        /* Message */
        .toast-message {
            flex: 1;
            font-size: 14px;
            font-weight: 500;
            color: #1e293b;
            line-height: 1.4;
            word-break: break-word;
        }
        
        /* Close button */
        .toast-close {
            position: absolute;
            top: 12px;
            right: 12px;
            background: none;
            border: none;
            font-size: 20px;
            cursor: pointer;
            color: #94a3b8;
            padding: 0;
            width: 24px;
            height: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
            transition: all 0.2s;
        }
        .toast-close:hover {
            background: rgba(0,0,0,0.05);
            color: #475569;
            transform: scale(1.1);
        }
        
        /* Progress bar */
        .toast-progress {
            position: absolute;
            bottom: 0;
            left: 0;
            height: 3px;
            width: 100%;
            background: rgba(0,0,0,0.1);
            border-radius: 0 0 12px 12px;
            overflow: hidden;
        }
        .toast-progress::after {
            content: '';
            display: block;
            height: 100%;
            width: 100%;
            background: currentColor;
            animation: progressShrink 4s linear forwards;
            transform-origin: left;
        }
        .toast-success .toast-progress::after { background: #10b981; }
        .toast-error .toast-progress::after { background: #ef4444; }
        .toast-warning .toast-progress::after { background: #f59e0b; }
        .toast-info .toast-progress::after { background: #3b82f6; }
        
        /* Pause progress on hover */
        .custom-toast:hover .toast-progress::after {
            animation-play-state: paused;
        }
        
        /* Animations */
        @keyframes slideInRight {
            0% {
                opacity: 0;
                transform: translateX(100px) scale(0.9);
            }
            60% {
                opacity: 1;
                transform: translateX(-10px) scale(1.02);
            }
            100% {
                opacity: 1;
                transform: translateX(0) scale(1);
            }
        }
        
        @keyframes fadeOutRight {
            0% {
                opacity: 1;
                transform: translateX(0) scale(1);
            }
            100% {
                opacity: 0;
                transform: translateX(100px) scale(0.8);
            }
        }
        
        @keyframes progressShrink {
            from { transform: scaleX(1); }
            to { transform: scaleX(0); }
        }
        
        /* Responsive: mobile pe thoda adjust */
        @media (max-width: 480px) {
            .custom-toast {
                top: 10px;
                right: 10px;
                left: 10px;
                max-width: none;
                min-width: auto;
                padding: 12px 16px;
                padding-right: 40px;
            }
            .toast-icon { font-size: 20px; width: 28px; }
            .toast-message { font-size: 13px; }
        }
    `;
    document.head.appendChild(style);
})();

// ========== CONFIRMATION MODAL (keep as is, optional) ==========
// ========== PERMANENT CONFIRMATION MODAL (Working) ==========
function showConfirm(message, onConfirm, onCancel) {
    // Remove existing modal if any
    const existingModal = document.getElementById('customConfirmModal');
    if (existingModal) existingModal.remove();

    // Create modal HTML
    const modalHtml = `
        <div class="custom-confirm-overlay" id="customConfirmModal">
            <div class="custom-confirm-card">
                <div class="custom-confirm-icon">⚠️</div>
                <h3>Confirm Action</h3>
                <p>${message}</p>
                <div class="custom-confirm-buttons">
                    <button class="custom-confirm-btn cancel" id="confirmCancel">Cancel</button>
                    <button class="custom-confirm-btn confirm" id="confirmOk">Yes, Proceed</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // Add CSS if not already present
    if (!document.getElementById('custom-confirm-styles')) {
        const style = document.createElement('style');
        style.id = 'custom-confirm-styles';
        style.textContent = `
            .custom-confirm-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0,0,0,0.5);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10001;
                animation: fadeIn 0.2s ease;
            }
            .custom-confirm-card {
                background: white;
                border-radius: 24px;
                padding: 32px;
                text-align: center;
                max-width: 380px;
                width: 90%;
                animation: slideUp 0.2s ease;
                box-shadow: 0 20px 40px rgba(0,0,0,0.2);
            }
            .custom-confirm-icon {
                font-size: 48px;
                margin-bottom: 16px;
            }
            .custom-confirm-card h3 {
                font-size: 20px;
                font-weight: 700;
                margin-bottom: 12px;
                color: #0f172a;
            }
            .custom-confirm-card p {
                color: #475569;
                margin-bottom: 24px;
                line-height: 1.5;
            }
            .custom-confirm-buttons {
                display: flex;
                gap: 12px;
                justify-content: center;
            }
            .custom-confirm-btn {
                padding: 10px 24px;
                border: none;
                border-radius: 40px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.2s;
                font-size: 14px;
            }
            .custom-confirm-btn.cancel {
                background: #f1f5f9;
                color: #475569;
            }
            .custom-confirm-btn.cancel:hover {
                background: #e2e8f0;
            }
            .custom-confirm-btn.confirm {
                background: #ef4444;
                color: white;
            }
            .custom-confirm-btn.confirm:hover {
                background: #dc2626;
                transform: translateY(-1px);
            }
            @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            @keyframes slideUp {
                from { transform: translateY(20px); opacity: 0; }
                to { transform: translateY(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Get modal element
    const modal = document.getElementById('customConfirmModal');
    const okBtn = document.getElementById('confirmOk');
    const cancelBtn = document.getElementById('confirmCancel');
    
    // Cleanup function
    const cleanup = () => {
        if (modal && modal.parentElement) modal.remove();
    };
    
    // Handle OK button
    okBtn.onclick = () => {
        cleanup();
        if (typeof onConfirm === 'function') onConfirm();
    };
    
    // Handle Cancel button
    cancelBtn.onclick = () => {
        cleanup();
        if (typeof onCancel === 'function') onCancel();
    };
    
    // Click outside to cancel
    modal.onclick = (e) => {
        if (e.target === modal) {
            cleanup();
            if (typeof onCancel === 'function') onCancel();
        }
    };
}