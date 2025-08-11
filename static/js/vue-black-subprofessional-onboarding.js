/* Vue Black Dashboard - Subprofessional Onboarding Page JavaScript */

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('onboardingForm');
    const submitBtn = document.getElementById('submitBtn');
    
    // Form field references
    const firstNameInput = document.getElementById('first_name');
    const middleNameInput = document.getElementById('middle_name');
    const lastNameInput = document.getElementById('last_name');
    const emailInput = document.getElementById('email');
    const phoneInput = document.getElementById('phone');
    const countryCodeSelect = document.getElementById('country_code');
    const specializationSelect = document.getElementById('specialization');
    const experienceInput = document.getElementById('experience_years');
    const qualificationInput = document.getElementById('qualification');
    const licenseInput = document.getElementById('license_number');
    const panInput = document.getElementById('pan_number');
    const aadharInput = document.getElementById('aadhar_number');
    
    // Add Vue Black Dashboard classes to form elements
    initializeFormElements();
    
    // Validation timeout references
    let panValidationTimeout;
    let aadharValidationTimeout;
    let emailValidationTimeout;
    
    // Event listeners
    setupEventListeners();
    
    function initializeFormElements() {
        // Add Vue Black Dashboard classes to inputs
        const inputs = form.querySelectorAll('input, select');
        inputs.forEach(input => {
            if (input.tagName === 'SELECT') {
                input.classList.add('vue-black-select');
            } else {
                input.classList.add('vue-black-input');
            }
            
            // Wrap inputs that need validation icons
            if (input.type === 'email' || input.name === 'pan_number' || input.name === 'aadhar_number') {
                wrapInputWithValidation(input);
            }
        });
        
        // Add Vue Black Dashboard classes to labels
        const labels = form.querySelectorAll('label');
        labels.forEach(label => {
            label.classList.add('vue-black-label');
        });
        
        // Update phone input group classes
        const phoneGroup = document.querySelector('.phone-input-group');
        if (phoneGroup) {
            phoneGroup.classList.add('vue-black-phone-input-group');
        }
        
        const countryCode = document.querySelector('.country-code');
        if (countryCode) {
            countryCode.classList.add('vue-black-country-code');
        }
        
        const phoneNumber = document.querySelector('.phone-number');
        if (phoneNumber) {
            phoneNumber.classList.add('vue-black-phone-number');
        }
    }
    
    function wrapInputWithValidation(input) {
        const wrapper = document.createElement('div');
        wrapper.className = 'vue-black-input-wrapper';
        
        input.parentNode.insertBefore(wrapper, input);
        wrapper.appendChild(input);
        
        const icon = document.createElement('i');
        icon.className = 'vue-black-validation-icon';
        wrapper.appendChild(icon);
    }
    
    function setupEventListeners() {
        // Name validation
        if (firstNameInput) {
            firstNameInput.addEventListener('blur', () => validateName(firstNameInput, 'First name'));
        }
        
        if (lastNameInput) {
            lastNameInput.addEventListener('blur', () => validateName(lastNameInput, 'Last name'));
        }
        
        // Email validation
        if (emailInput) {
            emailInput.addEventListener('input', debounce(() => {
                validateEmail(emailInput.value, emailInput);
            }, 500));
        }
        
        // Phone validation
        if (phoneInput) {
            phoneInput.addEventListener('input', () => validatePhone(phoneInput.value, phoneInput));
        }
        
        if (countryCodeSelect) {
            countryCodeSelect.addEventListener('change', updatePhoneField);
        }
        
        // Professional field validation
        if (specializationSelect) {
            specializationSelect.addEventListener('change', () => validateRequired(specializationSelect, 'Specialization'));
        }
        
        if (experienceInput) {
            experienceInput.addEventListener('input', () => validateExperience(experienceInput.value, experienceInput));
        }
        
        if (qualificationInput) {
            qualificationInput.addEventListener('blur', () => validateRequired(qualificationInput, 'Qualification'));
        }
        
        // PAN validation with debounce
        if (panInput) {
            panInput.addEventListener('input', debounce(() => {
                const pan = panInput.value.trim().toUpperCase();
                panInput.value = pan;
                if (pan.length === 10) {
                    validatePAN(pan, panInput);
                } else if (pan.length > 0) {
                    setFieldInvalid(panInput, 'PAN must be 10 characters');
                }
            }, 800));
        }
        
        // Aadhar validation with debounce
        if (aadharInput) {
            aadharInput.addEventListener('input', debounce(() => {
                const aadhar = aadharInput.value.trim();
                if (aadhar.length === 12) {
                    validateAadhar(aadhar, aadharInput);
                } else if (aadhar.length > 0) {
                    setFieldInvalid(aadharInput, 'Aadhar must be 12 digits');
                }
            }, 800));
        }
        
        // Form submission
        if (form) {
            form.addEventListener('submit', handleFormSubmission);
        }
    }
    
    function validateName(input, fieldName) {
        const value = input.value.trim();
        
        if (!value) {
            setFieldInvalid(input, `${fieldName} is required`);
            return false;
        } else if (value.length < 2) {
            setFieldInvalid(input, `${fieldName} must be at least 2 characters`);
            return false;
        } else if (!/^[a-zA-Z\s]+$/.test(value)) {
            setFieldInvalid(input, `${fieldName} should only contain letters`);
            return false;
        } else {
            setFieldValid(input, `Valid ${fieldName.toLowerCase()}`);
            return true;
        }
    }
    
    function validateEmail(email, input) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        
        if (!email) {
            clearFieldValidation(input);
            return false;
        } else if (!emailRegex.test(email)) {
            setFieldInvalid(input, 'Please enter a valid email address');
            return false;
        } else {
            setFieldValid(input, 'Valid email address');
            return true;
        }
    }
    
    function validatePhone(phone, input) {
        const phoneRegex = /^[0-9]{10}$/;
        
        if (!phone) {
            setFieldInvalid(input, 'Phone number is required');
            return false;
        } else if (!phoneRegex.test(phone)) {
            setFieldInvalid(input, 'Please enter a valid 10-digit phone number');
            return false;
        } else {
            setFieldValid(input, 'Valid phone number');
            updatePhoneField();
            return true;
        }
    }
    
    function validateExperience(experience, input) {
        const exp = parseInt(experience);
        
        if (isNaN(exp) || exp < 0) {
            setFieldInvalid(input, 'Experience must be a positive number');
            return false;
        } else if (exp > 50) {
            setFieldInvalid(input, 'Experience cannot exceed 50 years');
            return false;
        } else {
            setFieldValid(input, 'Valid experience');
            return true;
        }
    }
    
    function validateRequired(input, fieldName) {
        const value = input.value.trim();
        
        if (!value) {
            setFieldInvalid(input, `${fieldName} is required`);
            return false;
        } else {
            setFieldValid(input, `Valid ${fieldName.toLowerCase()}`);
            return true;
        }
    }
    
    function validatePAN(pan, input) {
        const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
        
        if (!panRegex.test(pan)) {
            setFieldInvalid(input, 'Invalid PAN format (e.g., ABCDE1234F)');
            return;
        }
        
        showLoadingSpinner('panSpinner');
        
        fetch('/users/api/validate-pan/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]').value,
            },
            body: JSON.stringify({ pan_number: pan })
        })
        .then(response => response.json())
        .then(data => {
            hideLoadingSpinner('panSpinner');
            if (data.valid) {
                setFieldValid(input, 'Valid PAN number');
            } else {
                setFieldInvalid(input, data.message || 'PAN number already exists');
            }
        })
        .catch(error => {
            hideLoadingSpinner('panSpinner');
            setFieldInvalid(input, 'Error validating PAN number');
            console.error('PAN validation error:', error);
        });
    }
    
    function validateAadhar(aadhar, input) {
        const aadharRegex = /^[0-9]{12}$/;
        
        if (!aadharRegex.test(aadhar)) {
            setFieldInvalid(input, 'Aadhar must be 12 digits');
            return;
        }
        
        showLoadingSpinner('aadharSpinner');
        
        fetch('/users/api/validate-aadhar/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]').value,
            },
            body: JSON.stringify({ aadhar_number: aadhar })
        })
        .then(response => response.json())
        .then(data => {
            hideLoadingSpinner('aadharSpinner');
            if (data.valid) {
                setFieldValid(input, 'Valid Aadhar number');
            } else {
                setFieldInvalid(input, data.message || 'Aadhar number already exists');
            }
        })
        .catch(error => {
            hideLoadingSpinner('aadharSpinner');
            setFieldInvalid(input, 'Error validating Aadhar number');
            console.error('Aadhar validation error:', error);
        });
    }
    
    function updatePhoneField() {
        if (countryCodeSelect && phoneInput) {
            const countryCode = countryCodeSelect.value;
            const phone = phoneInput.value;
            const fullPhone = countryCode + phone;
            
            // Update hidden field if exists
            const hiddenPhoneField = document.getElementById('full_phone');
            if (hiddenPhoneField) {
                hiddenPhoneField.value = fullPhone;
            }
        }
    }
    
    function handleFormSubmission(e) {
        e.preventDefault();
        
        // Show loading state
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="vue-black-loading-spinner show"></span>Completing Profile...';
        }
        
        // Validate all fields
        const isValid = validateForm();
        
        if (isValid) {
            // Update phone field before submission
            updatePhoneField();
            
            // Submit form
            const formData = new FormData(form);
            
            fetch(form.action || window.location.pathname, {
                method: 'POST',
                body: formData,
                headers: {
                    'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]').value,
                }
            })
            .then(response => {
                if (response.ok) {
                    return response.json();
                } else {
                    throw new Error('Form submission failed');
                }
            })
            .then(data => {
                if (data.success) {
                    showSuccessMessage('Profile completed successfully!');
                    // Redirect after success
                    setTimeout(() => {
                        window.location.href = data.redirect_url || '/dashboard/';
                    }, 2000);
                } else {
                    showFormErrors(data.errors || {});
                    resetSubmitButton();
                }
            })
            .catch(error => {
                showErrorMessage('An error occurred while submitting the form. Please try again.');
                resetSubmitButton();
                console.error('Form submission error:', error);
            });
        } else {
            resetSubmitButton();
            
            // Scroll to first error
            const firstError = form.querySelector('.is-invalid');
            if (firstError) {
                firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
                firstError.focus();
            }
        }
    }
    
    function validateForm() {
        let isValid = true;
        const requiredFields = form.querySelectorAll('[required]');
        
        requiredFields.forEach(field => {
            if (!field.value.trim()) {
                setFieldInvalid(field, 'This field is required');
                isValid = false;
            }
        });
        
        // Additional specific validations
        if (firstNameInput && !validateName(firstNameInput, 'First name')) isValid = false;
        if (lastNameInput && !validateName(lastNameInput, 'Last name')) isValid = false;
        if (emailInput && !validateEmail(emailInput.value, emailInput)) isValid = false;
        if (phoneInput && !validatePhone(phoneInput.value, phoneInput)) isValid = false;
        if (experienceInput && !validateExperience(experienceInput.value, experienceInput)) isValid = false;
        
        return isValid;
    }
    
    function setFieldValid(input, message) {
        input.classList.remove('is-invalid');
        input.classList.add('is-valid');
        
        const feedback = input.parentNode.querySelector('.vue-black-valid-feedback');
        if (feedback) feedback.textContent = message;
        
        const icon = input.parentNode.querySelector('.vue-black-validation-icon');
        if (icon) {
            icon.className = 'vue-black-validation-icon valid';
            icon.innerHTML = '✓';
        }
    }
    
    function setFieldInvalid(input, message) {
        input.classList.remove('is-valid');
        input.classList.add('is-invalid');
        
        const feedback = input.parentNode.querySelector('.vue-black-invalid-feedback');
        if (feedback) feedback.textContent = message;
        
        const icon = input.parentNode.querySelector('.vue-black-validation-icon');
        if (icon) {
            icon.className = 'vue-black-validation-icon invalid';
            icon.innerHTML = '✗';
        }
    }
    
    function clearFieldValidation(input) {
        input.classList.remove('is-valid', 'is-invalid');
        
        const validFeedback = input.parentNode.querySelector('.vue-black-valid-feedback');
        const invalidFeedback = input.parentNode.querySelector('.vue-black-invalid-feedback');
        
        if (validFeedback) validFeedback.textContent = '';
        if (invalidFeedback) invalidFeedback.textContent = '';
        
        const icon = input.parentNode.querySelector('.vue-black-validation-icon');
        if (icon) {
            icon.className = 'vue-black-validation-icon';
            icon.innerHTML = '';
        }
    }
    
    function showLoadingSpinner(spinnerId) {
        const spinner = document.getElementById(spinnerId);
        if (spinner) {
            spinner.classList.add('show');
        }
    }
    
    function hideLoadingSpinner(spinnerId) {
        const spinner = document.getElementById(spinnerId);
        if (spinner) {
            spinner.classList.remove('show');
        }
    }
    
    function showFormErrors(errors) {
        Object.keys(errors).forEach(fieldName => {
            const field = document.getElementById(fieldName);
            if (field && errors[fieldName] && errors[fieldName].length > 0) {
                setFieldInvalid(field, errors[fieldName][0]);
            }
        });
    }
    
    function showSuccessMessage(message) {
        // Create success toast
        const toast = document.createElement('div');
        toast.className = 'vue-black-toast vue-black-toast-success';
        toast.innerHTML = `
            <i class="bi bi-check-circle me-2"></i>
            ${message}
        `;
        
        document.body.appendChild(toast);
        
        // Show toast
        setTimeout(() => toast.classList.add('show'), 100);
        
        // Hide toast after 3 seconds
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
    
    function showErrorMessage(message) {
        // Create error toast
        const toast = document.createElement('div');
        toast.className = 'vue-black-toast vue-black-toast-error';
        toast.innerHTML = `
            <i class="bi bi-exclamation-triangle me-2"></i>
            ${message}
        `;
        
        document.body.appendChild(toast);
        
        // Show toast
        setTimeout(() => toast.classList.add('show'), 100);
        
        // Hide toast after 4 seconds
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }
    
    function resetSubmitButton() {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Complete Profile';
        }
    }
    
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
    
    // Initialize form state
    initializeFormState();
    
    function initializeFormState() {
        // Update phone field on load
        updatePhoneField();
        
        // Add focus effects to inputs
        const inputs = form.querySelectorAll('.vue-black-input, .vue-black-select');
        inputs.forEach(input => {
            input.addEventListener('focus', function() {
                this.parentNode.classList.add('focused');
            });
            
            input.addEventListener('blur', function() {
                this.parentNode.classList.remove('focused');
            });
        });
    }
    
    // Keyboard navigation enhancement
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'submit') {
            const inputs = Array.from(form.querySelectorAll('input, select'));
            const currentIndex = inputs.indexOf(e.target);
            
            if (currentIndex < inputs.length - 1) {
                e.preventDefault();
                inputs[currentIndex + 1].focus();
            }
        }
    });
});
