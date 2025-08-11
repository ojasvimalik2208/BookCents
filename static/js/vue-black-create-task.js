// Vue Black Dashboard - Create Task Template JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Initialize form validation and interactions
    initializeCreateTaskForm();
    
    // Add smooth animations
    initializeAnimations();
    
    // Add form enhancements
    initializeFormEnhancements();
});

// Initialize create task form functionality
function initializeCreateTaskForm() {
    const form = document.querySelector('form');
    const taskTypeSelect = document.getElementById('task_type');
    const descriptionTextarea = document.getElementById('description');
    const submitButton = document.querySelector('button[type="submit"]');
    
    if (!form || !taskTypeSelect || !descriptionTextarea || !submitButton) {
        return;
    }
    
    // Add form validation
    form.addEventListener('submit', function(e) {
        if (!validateForm()) {
            e.preventDefault();
            return false;
        }
        
        // Show loading state
        showLoadingState(submitButton);
    });
    
    // Add real-time validation
    taskTypeSelect.addEventListener('change', function() {
        validateField(this);
        updateServiceInfo(this.value);
    });
    
    descriptionTextarea.addEventListener('input', function() {
        validateField(this);
        updateCharacterCount(this);
    });
}

// Validate form fields
function validateForm() {
    const taskType = document.getElementById('task_type');
    const description = document.getElementById('description');
    let isValid = true;
    
    // Validate task type
    if (!taskType.value.trim()) {
        showFieldError(taskType, 'Please select a service type');
        isValid = false;
    } else {
        clearFieldError(taskType);
    }
    
    // Validate description (optional but recommended)
    if (description.value.trim().length < 10) {
        showFieldError(description, 'Please provide a more detailed description (at least 10 characters)');
        isValid = false;
    } else {
        clearFieldError(description);
    }
    
    return isValid;
}

// Validate individual field
function validateField(field) {
    if (field.id === 'task_type') {
        if (!field.value.trim()) {
            showFieldError(field, 'Please select a service type');
            return false;
        }
    } else if (field.id === 'description') {
        if (field.value.trim().length > 0 && field.value.trim().length < 10) {
            showFieldError(field, 'Please provide a more detailed description');
            return false;
        }
    }
    
    clearFieldError(field);
    return true;
}

// Show field error
function showFieldError(field, message) {
    clearFieldError(field);
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'vue-black-field-error';
    errorDiv.textContent = message;
    errorDiv.style.cssText = `
        color: #dc3545;
        font-size: 0.875rem;
        margin-top: 0.5rem;
        display: flex;
        align-items: center;
    `;
    
    const icon = document.createElement('i');
    icon.className = 'bi bi-exclamation-circle me-2';
    errorDiv.insertBefore(icon, errorDiv.firstChild);
    
    field.parentNode.appendChild(errorDiv);
    field.style.borderColor = '#dc3545';
}

// Clear field error
function clearFieldError(field) {
    const existingError = field.parentNode.querySelector('.vue-black-field-error');
    if (existingError) {
        existingError.remove();
    }
    field.style.borderColor = 'rgba(255, 255, 255, 0.1)';
}

// Update service information based on selected type
function updateServiceInfo(serviceType) {
    const serviceCards = document.querySelectorAll('.vue-black-card h-100');
    
    // Reset all cards
    serviceCards.forEach(card => {
        card.style.opacity = '0.7';
        card.style.transform = 'scale(0.98)';
    });
    
    // Highlight relevant card
    let targetIndex = -1;
    switch(serviceType) {
        case 'property':
            targetIndex = 0;
            break;
        case 'tax':
            targetIndex = 1;
            break;
        case 'legal':
            targetIndex = 2;
            break;
        case 'investment':
            targetIndex = 3;
            break;
    }
    
    if (targetIndex >= 0 && serviceCards[targetIndex]) {
        serviceCards[targetIndex].style.opacity = '1';
        serviceCards[targetIndex].style.transform = 'scale(1.02)';
        serviceCards[targetIndex].style.boxShadow = '0 12px 35px rgba(102, 126, 234, 0.3)';
        
        // Smooth scroll to highlighted card
        setTimeout(() => {
            serviceCards[targetIndex].scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        }, 300);
    }
}

// Update character count for description
function updateCharacterCount(textarea) {
    let countDiv = textarea.parentNode.querySelector('.character-count');
    
    if (!countDiv) {
        countDiv = document.createElement('div');
        countDiv.className = 'character-count';
        countDiv.style.cssText = `
            color: rgba(255, 255, 255, 0.6);
            font-size: 0.75rem;
            text-align: right;
            margin-top: 0.25rem;
        `;
        textarea.parentNode.appendChild(countDiv);
    }
    
    const count = textarea.value.length;
    const recommended = 50;
    
    if (count < recommended) {
        countDiv.innerHTML = `<i class="bi bi-info-circle me-1"></i>${count} characters (${recommended - count} more recommended)`;
        countDiv.style.color = 'rgba(255, 255, 255, 0.6)';
    } else {
        countDiv.innerHTML = `<i class="bi bi-check-circle me-1"></i>${count} characters (good detail level)`;
        countDiv.style.color = '#28a745';
    }
}

// Show loading state on form submission
function showLoadingState(button) {
    const originalText = button.innerHTML;
    button.innerHTML = '<i class="bi bi-hourglass-split me-2"></i>Creating Task...';
    button.disabled = true;
    
    // Restore button after timeout (in case of errors)
    setTimeout(() => {
        button.innerHTML = originalText;
        button.disabled = false;
    }, 10000);
}

// Initialize smooth animations
function initializeAnimations() {
    // Add stagger animation to service cards
    const serviceCards = document.querySelectorAll('.vue-black-card h-100');
    serviceCards.forEach((card, index) => {
        card.style.animationDelay = `${0.1 * (index + 2)}s`;
    });
    
    // Add hover effects to form elements
    const formElements = document.querySelectorAll('.vue-black-select, .vue-black-textarea');
    formElements.forEach(element => {
        element.addEventListener('focus', function() {
            this.parentNode.style.transform = 'translateY(-2px)';
            this.parentNode.style.transition = 'transform 0.3s ease';
        });
        
        element.addEventListener('blur', function() {
            this.parentNode.style.transform = 'translateY(0)';
        });
    });
}

// Initialize form enhancements
function initializeFormEnhancements() {
    // Add floating label effect
    const formGroups = document.querySelectorAll('.mb-4');
    formGroups.forEach(group => {
        const input = group.querySelector('.vue-black-select, .vue-black-textarea');
        const label = group.querySelector('.vue-black-form-label');
        
        if (input && label) {
            input.addEventListener('focus', function() {
                label.style.color = '#667eea';
                label.style.transform = 'translateY(-2px)';
                label.style.transition = 'all 0.3s ease';
            });
            
            input.addEventListener('blur', function() {
                if (!this.value) {
                    label.style.color = '#ffffff';
                    label.style.transform = 'translateY(0)';
                }
            });
        }
    });
    
    // Add success feedback
    const form = document.querySelector('form');
    if (form) {
        form.addEventListener('submit', function() {
            // Show success animation
            const submitButton = this.querySelector('button[type="submit"]');
            if (submitButton && validateForm()) {
                submitButton.style.background = 'linear-gradient(135deg, #28a745 0%, #20c997 100%)';
                submitButton.innerHTML = '<i class="bi bi-check-circle me-2"></i>Task Created!';
            }
        });
    }
}

// Utility function for smooth scrolling
function smoothScrollTo(element) {
    if (element) {
        element.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });
    }
}

// Add keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + Enter to submit form
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const form = document.querySelector('form');
        if (form && validateForm()) {
            form.submit();
        }
    }
    
    // Escape to cancel/go back
    if (e.key === 'Escape') {
        const cancelButton = document.querySelector('.btn-vue-secondary');
        if (cancelButton) {
            window.location.href = cancelButton.href;
        }
    }
});

// Add auto-save functionality (optional)
function initializeAutoSave() {
    const description = document.getElementById('description');
    const taskType = document.getElementById('task_type');
    
    if (description && taskType) {
        // Load saved data
        const savedDescription = localStorage.getItem('create_task_description');
        const savedTaskType = localStorage.getItem('create_task_type');
        
        if (savedDescription) description.value = savedDescription;
        if (savedTaskType) taskType.value = savedTaskType;
        
        // Save data on change
        description.addEventListener('input', function() {
            localStorage.setItem('create_task_description', this.value);
        });
        
        taskType.addEventListener('change', function() {
            localStorage.setItem('create_task_type', this.value);
        });
        
        // Clear saved data on successful submission
        document.querySelector('form').addEventListener('submit', function() {
            if (validateForm()) {
                localStorage.removeItem('create_task_description');
                localStorage.removeItem('create_task_type');
            }
        });
    }
}

// Initialize auto-save if needed
// initializeAutoSave();
