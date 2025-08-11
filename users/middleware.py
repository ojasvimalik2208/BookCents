from django.shortcuts import redirect
from django.urls import reverse
from django.contrib.auth import logout


class SubprofessionalOnboardingMiddleware:
    """
    Middleware to redirect subprofessionals to onboarding page if they haven't completed their profile.
    Also handles forced password change for users with temporary passwords.
    """
    
    def __init__(self, get_response):
        self.get_response = get_response
        # One-time configuration and initialization.

    def __call__(self, request):
        # Code to be executed for each request before
        # the view (and later middleware) are called.
        
        response = self.process_request(request)
        if response:
            return response

        response = self.get_response(request)

        # Code to be executed for each request/response after
        # the view is called.

        return response

    def process_request(self, request):
        """
        Process the request and redirect if necessary.
        """
        # Skip processing for anonymous users
        if not request.user.is_authenticated:
            return None
        
        # Skip processing for specific URLs to avoid redirect loops
        excluded_paths = [
            reverse('users:subprofessional_onboarding'),
            reverse('users:change_password'),
            reverse('logout'),
            '/admin/',
            '/static/',
            '/media/',
        ]
        
        # Check if current path should be excluded
        for path in excluded_paths:
            if request.path.startswith(path):
                return None
        
        # Skip API endpoints
        if request.path.startswith('/api/') or request.path.startswith('/users/api/'):
            return None
        
        user = request.user
        
        # Handle subprofessionals who haven't completed their profile
        if (user.role == 'subprofessional' and 
            not user.profile_completed and 
            request.path != reverse('users:subprofessional_onboarding')):
            
            return redirect('users:subprofessional_onboarding')
        
        # Handle users with temporary passwords who need to change them
        if (hasattr(user, 'temp_password_used') and 
            user.temp_password_used and 
            request.path != reverse('users:change_password')):
            
            return redirect('users:change_password')
        
        return None


class TeamManagementMiddleware:
    """
    Middleware to enforce team management rules and permissions.
    """
    
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.process_request(request)
        if response:
            return response

        response = self.get_response(request)
        return response

    def process_request(self, request):
        """
        Enforce team management rules.
        """
        # Skip processing for anonymous users
        if not request.user.is_authenticated:
            return None
        
        user = request.user
        
        # Prevent subprofessionals from accessing team management features
        if (user.role == 'subprofessional' and 
            '/team/' in request.path):
            
            return redirect('professional_dashboard')
        
        # Prevent non-team-leads from adding team members
        if (user.role == 'professional' and 
            not user.is_team_lead and 
            'add-team-member' in request.path):
            
            return redirect('professional_dashboard')
        
        return None
