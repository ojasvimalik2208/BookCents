/* Vue Black Dashboard - Task Detail JavaScript */

document.addEventListener('DOMContentLoaded', function() {
    // Initialize task detail functionality
    initializeTaskDetail();
    initializeProgressBar();
    initializeStatusUpdate();
    initializeComments();
    initializeRatingSystem();
    initializeNotifications();
});

// Task Detail Initialization
function initializeTaskDetail() {
    // Add smooth animations to cards
    const cards = document.querySelectorAll('.task-info-card, .task-comments-card, .task-sidebar-card');
    cards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            card.style.transition = 'all 0.6s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, index * 100);
    });

    // Initialize tooltips for badges and codes
    initializeTooltips();
}

// Progress Bar Animation
function initializeProgressBar() {
    const progressBar = document.querySelector('.task-progress-bar[data-progress]');
    if (progressBar) {
        const progress = parseInt(progressBar.getAttribute('data-progress'));
        
        // Animate progress bar
        setTimeout(() => {
            progressBar.style.width = progress + '%';
        }, 500);

        // Update progress text
        const progressText = document.querySelector('.task-progress-text');
        if (progressText) {
            animateNumber(progressText, 0, progress, 1000, '%');
        }
    }
}

// Status Update Functionality
function initializeStatusUpdate() {
    const statusForm = document.getElementById('status-form');
    if (statusForm) {
        statusForm.addEventListener('submit', handleStatusUpdate);
    }
}

function handleStatusUpdate(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    // Show loading state
    submitBtn.innerHTML = '<i class="bi bi-arrow-clockwise spin"></i> Updating...';
    submitBtn.disabled = true;
    
    // Get task ID from URL or data attribute
    const taskId = getTaskId();
    
    fetch(`/task/${taskId}/update-status/`, {
        method: 'POST',
        body: formData,
        headers: {
            'X-CSRFToken': formData.get('csrfmiddlewaretoken')
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showNotification('Status updated successfully!', 'success');
            setTimeout(() => {
                location.reload();
            }, 1500);
        } else {
            showNotification('Error updating status: ' + data.error, 'error');
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showNotification('An error occurred while updating status.', 'error');
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    });
}

// Comments Functionality
function initializeComments() {
    const commentForm = document.getElementById('comment-form');
    if (commentForm) {
        commentForm.addEventListener('submit', handleCommentSubmission);
    }

    // Add hover effects to existing comments
    const comments = document.querySelectorAll('.task-comment');
    comments.forEach(comment => {
        comment.addEventListener('mouseenter', function() {
            this.style.transform = 'translateX(5px)';
        });
        
        comment.addEventListener('mouseleave', function() {
            this.style.transform = 'translateX(0)';
        });
    });
}

function handleCommentSubmission(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    const submitBtn = form.querySelector('button[type="submit"]');
    const textarea = form.querySelector('textarea');
    const originalText = submitBtn.innerHTML;
    
    // Validate comment content
    if (!textarea.value.trim()) {
        showNotification('Please enter a comment before submitting.', 'warning');
        return;
    }
    
    // Show loading state
    submitBtn.innerHTML = '<i class="bi bi-arrow-clockwise spin"></i> Posting...';
    submitBtn.disabled = true;
    
    // Get task ID
    const taskId = getTaskId();
    
    fetch(`/task/${taskId}/add-comment/`, {
        method: 'POST',
        body: formData,
        headers: {
            'X-CSRFToken': formData.get('csrfmiddlewaretoken')
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showNotification('Comment posted successfully!', 'success');
            setTimeout(() => {
                location.reload();
            }, 1500);
        } else {
            showNotification('Error posting comment: ' + data.error, 'error');
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showNotification('An error occurred while posting comment.', 'error');
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    });
}

// Rating System
function initializeRatingSystem() {
    const ratingStars = document.querySelectorAll('.task-rating-star');
    const ratingForm = document.getElementById('rating-form');
    let selectedRating = 0;

    // Star hover and click effects
    ratingStars.forEach((star, index) => {
        star.addEventListener('mouseenter', function() {
            highlightStars(index + 1);
        });
        
        star.addEventListener('mouseleave', function() {
            highlightStars(selectedRating, true);
        });
        
        star.addEventListener('click', function() {
            selectedRating = index + 1;
            highlightStars(selectedRating, true);
            
            // Update hidden input if exists
            const ratingInput = document.querySelector('input[name="rating"]');
            if (ratingInput) {
                ratingInput.value = selectedRating;
            }
        });
    });

    // Rating form submission
    if (ratingForm) {
        ratingForm.addEventListener('submit', handleRatingSubmission);
    }

    function highlightStars(count, permanent = false) {
        ratingStars.forEach((star, index) => {
            if (index < count) {
                star.classList.remove('bi-star');
                star.classList.add('bi-star-fill');
                star.style.color = '#ffc107';
            } else {
                star.classList.remove('bi-star-fill');
                star.classList.add('bi-star');
                star.style.color = permanent ? '#6c757d' : '#dee2e6';
            }
        });
    }
}

function handleRatingSubmission(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    // Validate rating
    const rating = formData.get('rating');
    if (!rating || rating === '0') {
        showNotification('Please select a rating before submitting.', 'warning');
        return;
    }
    
    // Show loading state
    submitBtn.innerHTML = '<i class="bi bi-arrow-clockwise spin"></i> Submitting...';
    submitBtn.disabled = true;
    
    // Get task ID
    const taskId = getTaskId();
    
    fetch(`/rate-professional/${taskId}/`, {
        method: 'POST',
        body: formData,
        headers: {
            'X-CSRFToken': formData.get('csrfmiddlewaretoken')
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showNotification('Rating submitted successfully!', 'success');
            setTimeout(() => {
                location.reload();
            }, 1500);
        } else {
            showNotification('Error submitting rating: ' + data.error, 'error');
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showNotification('An error occurred while submitting rating.', 'error');
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    });
}

// Notification System
function initializeNotifications() {
    // Remove any existing notifications after 5 seconds
    const existingNotifications = document.querySelectorAll('.task-notification');
    existingNotifications.forEach(notification => {
        setTimeout(() => {
            removeNotification(notification);
        }, 5000);
    });
}

function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.task-notification');
    existingNotifications.forEach(notification => {
        removeNotification(notification);
    });
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `task-notification ${type}`;
    notification.innerHTML = `
        <div class="d-flex align-items-center">
            <i class="bi bi-${getNotificationIcon(type)} me-2"></i>
            <span>${message}</span>
            <button type="button" class="btn-close btn-close-white ms-auto" onclick="removeNotification(this.parentElement.parentElement)"></button>
        </div>
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        removeNotification(notification);
    }, 5000);
}

function removeNotification(notification) {
    if (notification && notification.parentElement) {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }
}

function getNotificationIcon(type) {
    const icons = {
        success: 'check-circle-fill',
        error: 'exclamation-triangle-fill',
        warning: 'exclamation-circle-fill',
        info: 'info-circle-fill'
    };
    return icons[type] || icons.info;
}

// Utility Functions
function getTaskId() {
    // Try to get task ID from URL
    const pathParts = window.location.pathname.split('/');
    const taskIndex = pathParts.indexOf('task');
    if (taskIndex !== -1 && pathParts[taskIndex + 1]) {
        return pathParts[taskIndex + 1];
    }
    
    // Try to get from data attribute
    const taskElement = document.querySelector('[data-task-id]');
    if (taskElement) {
        return taskElement.getAttribute('data-task-id');
    }
    
    // Try to get from form action or other elements
    const forms = document.querySelectorAll('form[action*="/task/"]');
    if (forms.length > 0) {
        const action = forms[0].getAttribute('action');
        const match = action.match(/\/task\/(\d+)\//);
        if (match) {
            return match[1];
        }
    }
    
    return null;
}

function animateNumber(element, start, end, duration, suffix = '') {
    const range = end - start;
    const increment = range / (duration / 16);
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        if (current >= end) {
            current = end;
            clearInterval(timer);
        }
        element.textContent = Math.floor(current) + suffix;
    }, 16);
}

function initializeTooltips() {
    // Initialize Bootstrap tooltips if available
    if (typeof bootstrap !== 'undefined' && bootstrap.Tooltip) {
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
    }
}

// Timeline Animation
function animateTimeline() {
    const timelineItems = document.querySelectorAll('.task-timeline-item');
    timelineItems.forEach((item, index) => {
        setTimeout(() => {
            item.style.opacity = '1';
            item.style.transform = 'translateX(0)';
        }, index * 200);
    });
}

// Form Validation
function validateForm(form) {
    const requiredFields = form.querySelectorAll('[required]');
    let isValid = true;
    
    requiredFields.forEach(field => {
        if (!field.value.trim()) {
            field.classList.add('is-invalid');
            isValid = false;
        } else {
            field.classList.remove('is-invalid');
        }
    });
    
    return isValid;
}

// Auto-resize textareas
function initializeAutoResize() {
    const textareas = document.querySelectorAll('.task-comment-textarea, .task-rating-textarea');
    textareas.forEach(textarea => {
        textarea.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = this.scrollHeight + 'px';
        });
    });
}

// Initialize auto-resize on load
document.addEventListener('DOMContentLoaded', function() {
    initializeAutoResize();
    
    // Add CSS for spinning animation
    const style = document.createElement('style');
    style.textContent = `
        .spin {
            animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        
        @keyframes slideOutRight {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
});

// Export functions for global access
window.TaskDetail = {
    showNotification,
    removeNotification,
    animateNumber,
    validateForm,
    getTaskId
};
