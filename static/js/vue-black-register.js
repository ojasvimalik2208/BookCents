/**
 * Vue Black Dashboard Registration JavaScript
 * Handles form validation, user interactions, and API calls for client registration
 */

document.addEventListener('DOMContentLoaded', function() {
    // Initialize registration form
    initializeRegistrationForm();
    
    // Initialize animations
    initializeAnimations();
});

/**
 * Initialize the registration form with all validation and interactions
 */
function initializeRegistrationForm() {
    // Form elements
    const form = document.getElementById('registration-form');
    const errorContainer = document.getElementById('error-container');
    const errorList = document.getElementById('error-list');
    
    // Form fields
    const firstName = document.getElementById('first_name');
    const lastName = document.getElementById('last_name');
    const username = document.getElementById('username');
    const email = document.getElementById('email');
    const password = document.getElementById('password');
    const confirmPassword = document.getElementById('confirm_password');
    const countryCode = document.getElementById('country_code');
    const phoneNumber = document.getElementById('phone');
    const panNumber = document.getElementById('pan_number');
    const aadharNumber = document.getElementById('aadhar_number');
    
    let usernameCheckTimeout;
    
    // Utility functions
    function showFieldError(field, message) {
        field.classList.remove('is-valid');
        field.classList.add('is-invalid');
        const feedback = field.parentNode.querySelector('.invalid-feedback');
        if (feedback) feedback.textContent = message;
    }
    
    function showFieldSuccess(field, message = '') {
        field.classList.remove('is-invalid');
        field.classList.add('is-valid');
        const feedback = field.parentNode.querySelector('.valid-feedback');
        if (feedback && message) feedback.textContent = message;
    }
    
    function clearFieldValidation(field) {
        field.classList.remove('is-valid', 'is-invalid');
    }
    
    // Validation functions
    function validateName(field, fieldName) {
        const value = field.value.trim();
        const nameRegex = /^[a-zA-Z\s]{2,30}$/;
        
        if (!value) {
            showFieldError(field, `${fieldName} is required`);
            return false;
        } else if (!nameRegex.test(value)) {
            showFieldError(field, `${fieldName} should contain only letters and be 2-30 characters long`);
            return false;
        } else {
            showFieldSuccess(field);
            return true;
        }
    }
    
    function validateEmail() {
        const value = email.value.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        
        if (!value) {
            showFieldError(email, 'Email address is required');
            return false;
        } else if (!emailRegex.test(value)) {
            showFieldError(email, 'Please enter a valid email address');
            return false;
        } else {
            showFieldSuccess(email, 'Email format is valid!');
            return true;
        }
    }
    
    function validatePassword() {
        const value = password.value;
        const strengthIndicator = document.querySelector('.password-strength');
        const progressBar = strengthIndicator?.querySelector('.progress-bar');
        const strengthText = strengthIndicator?.querySelector('.strength-text');
        
        if (!value) {
            showFieldError(password, 'Password is required');
            updatePasswordStrength(0, 'Enter a password');
            return false;
        }
        
        let strength = 0;
        let feedback = [];
        
        // Length check
        if (value.length >= 8) strength += 1;
        else feedback.push('at least 8 characters');
        
        // Uppercase check
        if (/[A-Z]/.test(value)) strength += 1;
        else feedback.push('an uppercase letter');
        
        // Lowercase check
        if (/[a-z]/.test(value)) strength += 1;
        else feedback.push('a lowercase letter');
        
        // Number check
        if (/\d/.test(value)) strength += 1;
        else feedback.push('a number');
        
        // Special character check
        if (/[!@#$%^&*(),.?":{}|<>]/.test(value)) strength += 1;
        else feedback.push('a special character');
        
        updatePasswordStrength(strength, feedback);
        
        if (strength < 3) {
            showFieldError(password, `Password needs: ${feedback.join(', ')}`);
            return false;
        } else {
            showFieldSuccess(password);
            return true;
        }
    }
    
    function updatePasswordStrength(strength, feedback) {
        const strengthIndicator = document.querySelector('.password-strength');
        const progressBar = strengthIndicator?.querySelector('.progress-bar');
        const strengthText = strengthIndicator?.querySelector('.strength-text');
        
        if (!progressBar || !strengthText) return;
        
        const percentage = (strength / 5) * 100;
        progressBar.style.width = percentage + '%';
        
        if (strength === 0) {
            progressBar.className = 'progress-bar';
            strengthText.textContent = Array.isArray(feedback) ? 'Enter a password' : feedback;
            strengthText.className = 'strength-text text-muted';
        } else if (strength <= 2) {
            progressBar.className = 'progress-bar bg-danger';
            strengthText.textContent = 'Weak password';
            strengthText.className = 'strength-text text-danger';
        } else if (strength <= 3) {
            progressBar.className = 'progress-bar bg-warning';
            strengthText.textContent = 'Fair password';
            strengthText.className = 'strength-text text-warning';
        } else if (strength <= 4) {
            progressBar.className = 'progress-bar bg-success';
            strengthText.textContent = 'Good password';
            strengthText.className = 'strength-text text-success';
        } else {
            progressBar.className = 'progress-bar bg-success';
            strengthText.textContent = 'Strong password';
            strengthText.className = 'strength-text text-success';
        }
    }
    
    function validatePasswordMatch() {
        const value = confirmPassword.value;
        const passwordValue = password.value;
        
        if (!value) {
            showFieldError(confirmPassword, 'Please confirm your password');
            return false;
        } else if (value !== passwordValue) {
            showFieldError(confirmPassword, 'Passwords do not match');
            return false;
        } else {
            showFieldSuccess(confirmPassword, 'Passwords match!');
            return true;
        }
    }
    
    function updatePhoneField() {
        const selectedCode = countryCode.value;
        phoneNumber.placeholder = getPhonePlaceholder(selectedCode);
        phoneNumber.setAttribute('data-country', selectedCode);
        validatePhone();
    }
    
    function getPhonePlaceholder(countryCode) {
        const placeholders = {
            '+91': '9876543210',
            '+1': '5551234567',
            '+44': '7700900123',
            '+61': '412345678',
            '+81': '9012345678'
        };
        return placeholders[countryCode] || '1234567890';
    }
    
    function validatePhone() {
        const value = phoneNumber.value.trim();
        const selectedCountry = countryCode.value;
        
        if (!value) {
            showFieldError(phoneNumber, 'Phone number is required');
            return false;
        }
        
        let isValid = false;
        let errorMessage = 'Please enter a valid phone number';
        
        // Country-specific validation
        switch (selectedCountry) {
            case '+91': // India
                isValid = /^[6-9]\d{9}$/.test(value);
                errorMessage = 'Enter a valid 10-digit Indian mobile number';
                break;
            case '+1': // US/Canada
                isValid = /^\d{10}$/.test(value);
                errorMessage = 'Enter a valid 10-digit US/Canada phone number';
                break;
            case '+44': // UK
                isValid = /^7\d{9}$/.test(value);
                errorMessage = 'Enter a valid UK mobile number';
                break;
            case '+61': // Australia
                isValid = /^4\d{8}$/.test(value);
                errorMessage = 'Enter a valid Australian mobile number';
                break;
            case '+81': // Japan
                isValid = /^[789]0\d{8}$/.test(value);
                errorMessage = 'Enter a valid Japanese mobile number';
                break;
            default:
                isValid = /^\d{8,14}$/.test(value);
        }
        
        if (!isValid) {
            showFieldError(phoneNumber, errorMessage);
            return false;
        } else {
            showFieldSuccess(phoneNumber, 'Phone number format is valid!');
            return true;
        }
    }
    
    function validatePAN() {
        const value = panNumber.value.trim().toUpperCase();
        const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
        
        if (!value) {
            showFieldError(panNumber, 'PAN number is required');
            return false;
        } else if (!panRegex.test(value)) {
            showFieldError(panNumber, 'Please enter a valid PAN number (Format: ABCDE1234F)');
            return false;
        } else {
            showFieldSuccess(panNumber, 'PAN format is valid!');
            panNumber.value = value; // Update with uppercase
            return true;
        }
    }
    
    function validateAadhar() {
        const value = aadharNumber.value.trim();
        const aadharRegex = /^[0-9]{12}$/;
        
        if (!value) {
            showFieldError(aadharNumber, 'Aadhar number is required');
            return false;
        } else if (!aadharRegex.test(value)) {
            showFieldError(aadharNumber, 'Please enter a valid 12-digit Aadhar number');
            return false;
        } else {
            showFieldSuccess(aadharNumber, 'Aadhar format is valid!');
            return true;
        }
    }
    
    // Username uniqueness check
    function checkUsernameAvailability() {
        const value = username.value.trim();
        if (value.length < 3) {
            showFieldError(username, 'Username must be at least 3 characters');
            return;
        }
        
        document.getElementById('username-checking').classList.remove('d-none');
        
        fetch('/api/check-username/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]').value
            },
            body: JSON.stringify({username: value})
        })
        .then(response => response.json())
        .then(data => {
            document.getElementById('username-checking').classList.add('d-none');
            if (data.available) {
                showFieldSuccess(username, 'Username is available!');
            } else {
                showFieldError(username, 'This username is already taken');
            }
        })
        .catch(error => {
            document.getElementById('username-checking').classList.add('d-none');
            console.error('Error checking username:', error);
        });
    }
    
    // Event listeners
    firstName.addEventListener('blur', () => validateName(firstName, 'First name'));
    lastName.addEventListener('blur', () => validateName(lastName, 'Last name'));
    
    username.addEventListener('input', function() {
        clearTimeout(usernameCheckTimeout);
        usernameCheckTimeout = setTimeout(checkUsernameAvailability, 500);
    });
    
    email.addEventListener('blur', validateEmail);
    password.addEventListener('input', validatePassword);
    confirmPassword.addEventListener('input', validatePasswordMatch);
    
    countryCode.addEventListener('change', updatePhoneField);
    phoneNumber.addEventListener('input', validatePhone);
    
    panNumber.addEventListener('input', validatePAN);
    aadharNumber.addEventListener('input', validateAadhar);
    
    // Form submission
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Show loading state
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Creating Account...';
        submitBtn.disabled = true;
        
        // Validate all fields
        const validations = [
            validateName(firstName, 'First name'),
            validateName(lastName, 'Last name'),
            validateEmail(),
            validatePassword(),
            validatePasswordMatch(),
            validatePhone(),
            validatePAN(),
            validateAadhar()
        ];
        
        const isValid = validations.every(v => v);
        
        if (isValid) {
            updatePhoneField();
            // Add success animation
            form.classList.add('fade-out');
            setTimeout(() => {
                form.submit();
            }, 300);
        } else {
            // Reset button
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
            
            // Show errors
            errorContainer.classList.remove('d-none');
            errorList.innerHTML = '<li>Please fix the highlighted errors above</li>';
            window.scrollTo({top: 0, behavior: 'smooth'});
            
            // Shake animation for error
            form.classList.add('shake');
            setTimeout(() => form.classList.remove('shake'), 600);
        }
    });
    
    // Initialize phone field
    updatePhoneField();
}

/**
 * Initialize page animations
 */
function initializeAnimations() {
    // Add entrance animation to registration card
    const registrationCard = document.querySelector('.registration-card');
    if (registrationCard) {
        registrationCard.classList.add('slide-up');
    }
    
    // Add staggered animation to form sections
    const formSections = document.querySelectorAll('.row');
    formSections.forEach((section, index) => {
        section.style.animationDelay = `${index * 0.1}s`;
        section.classList.add('fade-in');
    });
}

// Add CSS animations dynamically
const style = document.createElement('style');
style.textContent = `
    .shake {
        animation: shake 0.6s ease-in-out;
    }
    
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
        20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
    
    .fade-out {
        animation: fadeOut 0.3s ease-out forwards;
    }
    
    @keyframes fadeOut {
        to {
            opacity: 0;
            transform: translateY(-20px);
        }
    }
    
    .pulse {
        animation: pulse 2s infinite;
    }
    
    @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.05); }
        100% { transform: scale(1); }
    }
`;
document.head.appendChild(style);
