from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib.auth import update_session_auth_hash
from django.contrib import messages
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.contrib.auth.forms import PasswordChangeForm
from django.core.exceptions import ValidationError
from django.db import transaction
import json
import re
from .models import User


@login_required
def subprofessional_onboarding(request):
    """
    Handle subprofessional onboarding process.
    Shows form on GET, processes form data on POST.
    """
    # Check if user is a subprofessional who needs to complete profile
    if request.user.role != 'subprofessional':
        messages.error(request, 'Access denied. This page is only for subprofessionals.')
        return redirect('dashboard')
    
    if request.user.profile_completed:
        messages.info(request, 'Your profile is already completed.')
        return redirect('professional_dashboard')
    
    if request.method == 'POST':
        return handle_onboarding_submission(request)
    
    return render(request, 'auth/subprofessional_onboarding.html', {
        'user': request.user,
        'main_professional': request.user.main_professional
    })


def handle_onboarding_submission(request):
    """
    Process subprofessional onboarding form submission.
    """
    try:
        # Extract form data
        data = {
            'first_name': request.POST.get('first_name', '').strip(),
            'middle_name': request.POST.get('middle_name', '').strip(),
            'last_name': request.POST.get('last_name', '').strip(),
            'email': request.POST.get('email', '').strip(),
            'phone': request.POST.get('phone', '').strip(),
            'country_code': request.POST.get('country_code', '+91'),
            'specialization': request.POST.get('specialization', '').strip(),
            'experience_years': request.POST.get('experience_years', ''),
            'qualification': request.POST.get('qualification', '').strip(),
            'license_number': request.POST.get('license_number', '').strip(),
            'pan_number': request.POST.get('pan_number', '').strip().upper(),
            'aadhar_number': request.POST.get('aadhar_number', '').replace(' ', '').strip(),
        }
        
        # Validate required fields
        errors = validate_onboarding_data(data)
        
        if errors:
            return JsonResponse({
                'success': False,
                'errors': errors
            })
        
        # Update user profile
        with transaction.atomic():
            user = request.user
            user.first_name = data['first_name']
            user.middle_name = data['middle_name']
            user.last_name = data['last_name']
            user.email = data['email']
            user.phone = f"{data['country_code']}{data['phone']}"
            user.specialization = data['specialization']
            user.experience_years = int(data['experience_years'])
            user.qualification = data['qualification']
            user.license_number = data['license_number']
            user.pan_number = data['pan_number']
            user.aadhar_number = data['aadhar_number']
            user.profile_completed = True
            user.save()
        
        return JsonResponse({
            'success': True,
            'message': 'Profile completed successfully! Your details will be verified by your main professional.',
            'redirect_url': '/dashboard/professional/'
        })
        
    except Exception as e:
        return JsonResponse({
            'success': False,
            'errors': {'general': [str(e)]}
        })


def validate_onboarding_data(data):
    """
    Validate subprofessional onboarding form data.
    """
    errors = {}
    
    # Required field validation
    required_fields = {
        'first_name': 'First name is required',
        'last_name': 'Last name is required',
        'email': 'Email is required',
        'phone': 'Phone number is required',
        'specialization': 'Specialization is required',
        'experience_years': 'Years of experience is required',
        'qualification': 'Qualification is required',
        'pan_number': 'PAN number is required',
        'aadhar_number': 'Aadhar number is required',
    }
    
    for field, message in required_fields.items():
        if not data.get(field):
            errors[field] = [message]
    
    # Email validation
    if data.get('email'):
        email_regex = r'^[^\s@]+@[^\s@]+\.[^\s@]+$'
        if not re.match(email_regex, data['email']):
            errors['email'] = ['Please enter a valid email address']
        elif User.objects.filter(email=data['email']).exists():
            errors['email'] = ['This email is already registered']
    
    # Phone validation
    if data.get('phone'):
        if not re.match(r'^[0-9]{10}$', data['phone']):
            errors['phone'] = ['Please enter a valid 10-digit phone number']
    
    # Experience years validation
    if data.get('experience_years'):
        try:
            years = int(data['experience_years'])
            if years < 0 or years > 50:
                errors['experience_years'] = ['Experience years must be between 0 and 50']
        except ValueError:
            errors['experience_years'] = ['Please enter a valid number']
    
    # PAN validation
    if data.get('pan_number'):
        pan_regex = r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$'
        if not re.match(pan_regex, data['pan_number']):
            errors['pan_number'] = ['Please enter a valid PAN number (e.g., ABCDE1234F)']
        elif User.objects.filter(pan_number=data['pan_number']).exists():
            errors['pan_number'] = ['This PAN number is already registered']
    
    # Aadhar validation
    if data.get('aadhar_number'):
        if not re.match(r'^[0-9]{12}$', data['aadhar_number']):
            errors['aadhar_number'] = ['Please enter a valid 12-digit Aadhar number']
        elif User.objects.filter(aadhar_number=data['aadhar_number']).exists():
            errors['aadhar_number'] = ['This Aadhar number is already registered']
    
    # Specialization validation
    valid_specializations = ['property', 'tax', 'legal', 'investment']
    if data.get('specialization') and data['specialization'] not in valid_specializations:
        errors['specialization'] = ['Please select a valid specialization']
    
    return errors


@login_required
@require_http_methods(["GET", "POST"])
def change_password(request):
    """
    Handle password change for all user types.
    """
    if request.method == 'POST':
        form = PasswordChangeForm(request.user, request.POST)
        if form.is_valid():
            user = form.save()
            update_session_auth_hash(request, user)  # Important!
            
            # Mark temporary password as changed if applicable
            if hasattr(user, 'temp_password_used') and user.temp_password_used:
                user.temp_password_used = False
                user.save()
            
            if request.headers.get('Content-Type') == 'application/json':
                return JsonResponse({
                    'success': True,
                    'message': 'Password changed successfully!'
                })
            else:
                messages.success(request, 'Your password was successfully updated!')
                return redirect('dashboard')
        else:
            if request.headers.get('Content-Type') == 'application/json':
                return JsonResponse({
                    'success': False,
                    'errors': form.errors
                })
            else:
                messages.error(request, 'Please correct the errors below.')
    else:
        form = PasswordChangeForm(request.user)
    
    return render(request, 'auth/change_password.html', {
        'form': form
    })
