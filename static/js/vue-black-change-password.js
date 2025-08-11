/* Vue Black Dashboard - Change Password Page JavaScript */

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('passwordForm');
    const submitBtn = document.getElementById('submitBtn');
    
    // Add Vue Black Dashboard classes to Django form fields
    const formControls = form.querySelectorAll('input[type="password"]');
    formControls.forEach(input => {
        input.classList.add('vue-black-input');
        
        // Add error styling if field has errors
        const errorDiv = input.parentNode.querySelector('.vue-black-invalid-feedback');
        if (errorDiv && errorDiv.textContent.trim()) {
            input.classList.add('is-invalid');
        }
    });
    
    // Form submission handling with loading state
    form.addEventListener('submit', function(e) {
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="vue-black-spinner me-2"></span>Changing Password...';
        }
    });
    
    // Real-time password validation
    const newPassword1 = document.querySelector('input[name="new_password1"]');
    const newPassword2 = document.querySelector('input[name="new_password2"]');
    
    if (newPassword1 && newPassword2) {
        // Password strength validation
        newPassword1.addEventListener('input', function() {
            validatePasswordStrength(newPassword1);
            if (newPassword2.value) {
                validatePasswordMatch();
            }
        });
        
        // Password confirmation validation
        newPassword2.addEventListener('input', function() {
            validatePasswordMatch();
        });
    }
    
    // Password strength validation function
    function validatePasswordStrength(passwordField) {
        const password = passwordField.value;
        const minLength = 8;
        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumbers = /\d/.test(password);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
        
        // Remove existing validation classes
        passwordField.classList.remove('is-valid', 'is-invalid');
        
        // Check password strength
        if (password.length >= minLength && hasUpperCase && hasLowerCase && hasNumbers) {
            passwordField.classList.add('is-valid');
            showFieldSuccess(passwordField, 'Strong password!');
            return true;
        } else if (password.length >= minLength) {
            passwordField.classList.add('is-invalid');
            showFieldError(passwordField, 'Password needs uppercase, lowercase, and numbers');
            return false;
        } else if (password.length > 0) {
            passwordField.classList.add('is-invalid');
            showFieldError(passwordField, `Password must be at least ${minLength} characters`);
            return false;
        }
        
        return false;
    }
    
    // Password match validation function
    function validatePasswordMatch() {
        if (!newPassword1 || !newPassword2) return false;
        
        const password1 = newPassword1.value;
        const password2 = newPassword2.value;
        
        // Remove existing validation classes
        newPassword2.classList.remove('is-valid', 'is-invalid');
        
        if (password2.length === 0) {
            return false;
        }
        
        if (password1 === password2) {
            newPassword2.classList.add('is-valid');
            showFieldSuccess(newPassword2, 'Passwords match!');
            return true;
        } else {
            newPassword2.classList.add('is-invalid');
            showFieldError(newPassword2, 'Passwords do not match');
            return false;
        }
    }
    
    // Show field error function
    function showFieldError(field, message) {
        clearFieldFeedback(field);
        
        const errorDiv = document.createElement('div');
        errorDiv.className = 'vue-black-invalid-feedback';
        errorDiv.textContent = message;
        
        field.parentNode.appendChild(errorDiv);
    }
    
    // Show field success function
    function showFieldSuccess(field, message) {
        clearFieldFeedback(field);
        
        const successDiv = document.createElement('div');
        successDiv.className = 'vue-black-valid-feedback';
        successDiv.textContent = message;
        
        field.parentNode.appendChild(successDiv);
    }
    
    // Clear field feedback function
    function clearFieldFeedback(field) {
        const existingFeedback = field.parentNode.querySelectorAll('.vue-black-invalid-feedback, .vue-black-valid-feedback');
        existingFeedback.forEach(feedback => {
            if (!feedback.textContent.includes('required') && !feedback.textContent.includes('error')) {
                feedback.remove();
            }
        });
    }
    
    // Enhanced form validation on submit
    form.addEventListener('submit', function(e) {
        let isValid = true;
        
        // Validate all password fields
        formControls.forEach(input => {
            if (!input.value.trim()) {
                input.classList.add('is-invalid');
                showFieldError(input, 'This field is required');
                isValid = false;
            }
        });
        
        // Validate password strength and match
        if (newPassword1 && newPassword2) {
            const strengthValid = validatePasswordStrength(newPassword1);
            const matchValid = validatePasswordMatch();
            
            if (!strengthValid || !matchValid) {
                isValid = false;
            }
        }
        
        // If validation fails, prevent submission and show errors
        if (!isValid) {
            e.preventDefault();
            
            // Scroll to first error
            const firstError = form.querySelector('.is-invalid');
            if (firstError) {
                firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
                firstError.focus();
            }
            
            // Reset submit button
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = 'Change Password';
            }
        }
    });
    
    // Add focus effects to inputs
    formControls.forEach(input => {
        input.addEventListener('focus', function() {
            this.parentNode.classList.add('focused');
        });
        
        input.addEventListener('blur', function() {
            this.parentNode.classList.remove('focused');
        });
    });
    
    // Initialize form state
    initializeFormState();
    
    function initializeFormState() {
        // Add proper classes to existing Django form errors
        const djangoErrors = form.querySelectorAll('.errorlist, .invalid-feedback');
        djangoErrors.forEach(error => {
            error.classList.add('vue-black-invalid-feedback');
            
            // Find associated input and mark as invalid
            const input = error.parentNode.querySelector('input');
            if (input) {
                input.classList.add('is-invalid');
            }
        });
        
        // Style Django messages
        const messages = document.querySelectorAll('.messages .alert');
        messages.forEach(message => {
            if (message.classList.contains('alert-success')) {
                message.className = 'vue-black-alert vue-black-alert-success';
            } else if (message.classList.contains('alert-error') || message.classList.contains('alert-danger')) {
                message.className = 'vue-black-alert vue-black-alert-danger';
            }
        });
    }
    
    // Keyboard navigation enhancement
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
            const inputs = Array.from(formControls);
            const currentIndex = inputs.indexOf(e.target);
            
            if (currentIndex < inputs.length - 1) {
                e.preventDefault();
                inputs[currentIndex + 1].focus();
            }
        }
    });
});
