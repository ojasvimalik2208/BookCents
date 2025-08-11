from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth.decorators import login_required
from django.utils.decorators import method_decorator
from django.views import View
from django.db import models
import json
import re
from .models import User, BlacklistedPAN


@require_http_methods(["POST"])
@csrf_exempt
def validate_pan(request):
    """Enhanced API endpoint to validate PAN number with blacklist checking"""
    try:
        data = json.loads(request.body)
        pan_number = data.get('pan_number', '').upper().strip()
        user_id = data.get('user_id')  # For edit scenarios
        
        # Validate PAN format (AAAAA9999A)
        pan_pattern = re.compile(r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$')
        if not pan_pattern.match(pan_number):
            return JsonResponse({
                'valid': False,
                'message': 'Invalid PAN format. Should be AAAAA9999A (5 letters, 4 digits, 1 letter)'
            })
        
        # CRITICAL: Check if PAN is permanently blacklisted
        if BlacklistedPAN.is_pan_blacklisted(pan_number):
            # Record the blocked attempt
            try:
                blacklisted_pan = BlacklistedPAN.objects.get(pan_number=pan_number)
                blacklisted_pan.record_blocked_attempt()
            except BlacklistedPAN.DoesNotExist:
                pass
            
            return JsonResponse({
                'valid': False,
                'message': 'This PAN number is permanently blacklisted and cannot be used for registration. Contact support if you believe this is an error.',
                'blacklisted': True
            })
        
        # Check for duplicates in existing users (both client and professional PAN fields)
        duplicate_query = User.objects.filter(
            models.Q(pan_number=pan_number) | models.Q(professional_pan_number=pan_number)
        )
        if user_id:
            duplicate_query = duplicate_query.exclude(id=user_id)
        
        if duplicate_query.exists():
            existing_user = duplicate_query.first()
            return JsonResponse({
                'valid': False,
                'message': f'PAN number already registered with user {existing_user.code or existing_user.username}. Each PAN can only be used once.'
            })
        
        return JsonResponse({
            'valid': True,
            'message': 'PAN number is valid and available'
        })
        
    except json.JSONDecodeError:
        return JsonResponse({
            'valid': False,
            'message': 'Invalid JSON data'
        })
    except Exception as e:
        return JsonResponse({
            'valid': False,
            'message': 'Server error occurred'
        })


@require_http_methods(["POST"])
@csrf_exempt
def validate_aadhar(request):
    """Function-based API endpoint to validate Aadhar number"""
    try:
        data = json.loads(request.body)
        aadhar_number = data.get('aadhar_number', '').strip()
        user_id = data.get('user_id')  # For edit scenarios
        
        # Remove spaces and validate format (12 digits)
        aadhar_clean = re.sub(r'\s+', '', aadhar_number)
        if not re.match(r'^\d{12}$', aadhar_clean):
            return JsonResponse({
                'valid': False,
                'message': 'Invalid Aadhar format. Should be 12 digits'
            })
        
        # Basic Aadhar validation
        if aadhar_clean == '000000000000' or len(set(aadhar_clean)) == 1:
            return JsonResponse({
                'valid': False,
                'message': 'Invalid Aadhar number'
            })
        
        # Check for duplicates
        duplicate_query = User.objects.filter(aadhar_number=aadhar_clean)
        if user_id:
            duplicate_query = duplicate_query.exclude(id=user_id)
        
        if duplicate_query.exists():
            existing_user = duplicate_query.first()
            return JsonResponse({
                'valid': False,
                'message': f'Aadhar number already registered with user {existing_user.code or existing_user.username}'
            })
        
        return JsonResponse({
            'valid': True,
            'message': 'Aadhar number is valid and available'
        })
        
    except json.JSONDecodeError:
        return JsonResponse({
            'valid': False,
            'message': 'Invalid JSON data'
        })
    except Exception as e:
        return JsonResponse({
            'valid': False,
            'message': 'Server error occurred'
        })


class ValidatePANView(View):
    """API endpoint to validate PAN number for duplicates and format"""
    
    @method_decorator(csrf_exempt)
    def dispatch(self, *args, **kwargs):
        return super().dispatch(*args, **kwargs)
    
    def post(self, request):
        try:
            data = json.loads(request.body)
            pan_number = data.get('pan_number', '').upper().strip()
            user_id = data.get('user_id')  # For edit scenarios
            
            # Validate PAN format (AAAAA9999A)
            pan_pattern = re.compile(r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$')
            if not pan_pattern.match(pan_number):
                return JsonResponse({
                    'valid': False,
                    'message': 'Invalid PAN format. Should be AAAAA9999A (5 letters, 4 digits, 1 letter)'
                })
            
            # Check for duplicates
            duplicate_query = User.objects.filter(professional_pan_number=pan_number)
            if user_id:
                duplicate_query = duplicate_query.exclude(id=user_id)
            
            if duplicate_query.exists():
                existing_user = duplicate_query.first()
                return JsonResponse({
                    'valid': False,
                    'message': f'PAN number already registered with user {existing_user.code or existing_user.username}'
                })
            
            return JsonResponse({
                'valid': True,
                'message': 'PAN number is valid and available'
            })
            
        except json.JSONDecodeError:
            return JsonResponse({
                'valid': False,
                'message': 'Invalid JSON data'
            })
        except Exception as e:
            return JsonResponse({
                'valid': False,
                'message': 'Server error occurred'
            })


class ValidateAadharView(View):
    """API endpoint to validate Aadhar number for duplicates and format"""
    
    @method_decorator(csrf_exempt)
    def dispatch(self, *args, **kwargs):
        return super().dispatch(*args, **kwargs)
    
    def post(self, request):
        try:
            data = json.loads(request.body)
            aadhar_number = data.get('aadhar_number', '').strip()
            user_id = data.get('user_id')  # For edit scenarios
            
            # Remove spaces and validate format (12 digits)
            aadhar_clean = re.sub(r'\s+', '', aadhar_number)
            if not re.match(r'^\d{12}$', aadhar_clean):
                return JsonResponse({
                    'valid': False,
                    'message': 'Invalid Aadhar format. Should be 12 digits'
                })
            
            # Basic Aadhar validation (Verhoeff algorithm would be ideal, but simplified for now)
            if aadhar_clean == '000000000000' or len(set(aadhar_clean)) == 1:
                return JsonResponse({
                    'valid': False,
                    'message': 'Invalid Aadhar number'
                })
            
            # Check for duplicates
            duplicate_query = User.objects.filter(professional_aadhar_number=aadhar_clean)
            if user_id:
                duplicate_query = duplicate_query.exclude(id=user_id)
            
            if duplicate_query.exists():
                existing_user = duplicate_query.first()
                return JsonResponse({
                    'valid': False,
                    'message': f'Aadhar number already registered with user {existing_user.code or existing_user.username}'
                })
            
            return JsonResponse({
                'valid': True,
                'message': 'Aadhar number is valid and available'
            })
            
        except json.JSONDecodeError:
            return JsonResponse({
                'valid': False,
                'message': 'Invalid JSON data'
            })
        except Exception as e:
            return JsonResponse({
                'valid': False,
                'message': 'Server error occurred'
            })


@require_http_methods(["POST"])
@csrf_exempt
@login_required
def add_team_member(request):
    """API endpoint for main professionals to add team members"""
    try:
        if not request.user.can_manage_team():
            return JsonResponse({
                'success': False,
                'message': 'You do not have permission to manage a team'
            })
        
        data = json.loads(request.body)
        username = data.get('username', '').strip()
        
        if not username:
            return JsonResponse({
                'success': False,
                'message': 'Username is required'
            })
        
        # Check if username already exists
        if User.objects.filter(username=username).exists():
            return JsonResponse({
                'success': False,
                'message': 'Username already exists'
            })
        
        # Create subprofessional user with unique placeholder values
        # This prevents UNIQUE and NOT NULL constraint violations for incomplete profiles
        import uuid
        unique_suffix = str(uuid.uuid4())[:8]  # Generate unique 8-character suffix
        
        subprofessional = User.objects.create_user(
            username=username,
            role='subprofessional',
            main_professional=request.user,
            first_name='',  # Will be filled during profile completion
            last_name='',   # Will be filled during profile completion
            email=f'temp_{username}_{unique_suffix}@placeholder.temp',  # Unique placeholder email
            phone=f'000{unique_suffix[:7]}',  # Unique placeholder phone (10 digits)
            pan_number=None,  # NULL is allowed for these fields
            aadhar_number=None,  # NULL is allowed for these fields
        )
        
        # Generate temporary password
        temp_password = subprofessional.generate_temporary_password()
        subprofessional.save()
        
        return JsonResponse({
            'success': True,
            'message': 'Team member added successfully',
            'data': {
                'username': username,
                'temporary_password': temp_password,
                'code': subprofessional.code
            }
        })
        
    except json.JSONDecodeError:
        return JsonResponse({
            'success': False,
            'message': 'Invalid JSON data'
        })
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error creating team member: {str(e)}'
        })


@require_http_methods(["GET"])
@login_required
def get_team_members(request):
    """API endpoint to get team members for main professionals"""
    try:
        if not request.user.can_manage_team():
            return JsonResponse({
                'success': False,
                'message': 'You do not have permission to view team members'
            })
        
        team_members = request.user.get_team_members()
        members_data = []
        
        for member in team_members:
            members_data.append({
                'id': member.id,
                'username': member.username,
                'code': member.code,
                'first_name': member.first_name,
                'last_name': member.last_name,
                'email': member.email,
                'phone': member.phone,
                'specialization': member.specialization,
                'profile_completed': member.profile_completed,
                'details_verified_by_superior': member.details_verified_by_superior,
                'is_verified': member.is_verified,
                'active_tasks_count': member.get_active_tasks_count(),
                'workload_status': member.get_workload_status(),
                'created_at': member.created_at.strftime('%Y-%m-%d %H:%M:%S')
            })
        
        return JsonResponse({
            'success': True,
            'data': members_data
        })
        
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error fetching team members: {str(e)}'
        })


@require_http_methods(["POST"])
@csrf_exempt
@login_required
def regenerate_temp_password(request):
    """API endpoint for main professionals to regenerate temporary password for team members"""
    try:
        if not request.user.can_manage_team():
            return JsonResponse({
                'success': False,
                'message': 'You do not have permission to manage team members'
            })
        
        data = json.loads(request.body)
        member_id = data.get('member_id')
        
        if not member_id:
            return JsonResponse({
                'success': False,
                'message': 'Member ID is required'
            })
        
        # Get the team member
        try:
            member = User.objects.get(
                id=member_id,
                main_professional=request.user,
                role='subprofessional'
            )
        except User.DoesNotExist:
            return JsonResponse({
                'success': False,
                'message': 'Team member not found or not authorized'
            })
        
        # Regenerate temporary password
        new_temp_password = member.regenerate_temporary_password()
        member.save()
        
        return JsonResponse({
            'success': True,
            'message': 'Temporary password regenerated successfully',
            'data': {
                'username': member.username,
                'temporary_password': new_temp_password,
                'expires_in_hours': 24,
                'code': member.code
            }
        })
        
    except json.JSONDecodeError:
        return JsonResponse({
            'success': False,
            'message': 'Invalid JSON data'
        })
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error regenerating password: {str(e)}'
        })


@require_http_methods(["POST"])
@csrf_exempt
@login_required
def delete_team_member(request):
    """API endpoint for main professionals to delete team members"""
    try:
        if not request.user.can_manage_team():
            return JsonResponse({
                'success': False,
                'message': 'You do not have permission to manage team members'
            })
        
        data = json.loads(request.body)
        member_id = data.get('member_id')
        
        if not member_id:
            return JsonResponse({
                'success': False,
                'message': 'Member ID is required'
            })
        
        # Get the team member
        try:
            member = User.objects.get(
                id=member_id,
                main_professional=request.user,
                role='subprofessional'
            )
        except User.DoesNotExist:
            return JsonResponse({
                'success': False,
                'message': 'Team member not found or not authorized'
            })
        
        # Store member info for response
        member_username = member.username
        member_code = member.code
        
        # Delete the team member (this will cascade and remove from database)
        member.delete()
        
        return JsonResponse({
            'success': True,
            'message': f'Team member {member_username} ({member_code}) has been removed from your team and deleted from the system'
        })
        
    except json.JSONDecodeError:
        return JsonResponse({
            'success': False,
            'message': 'Invalid JSON data'
        })
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error deleting team member: {str(e)}'
        })
