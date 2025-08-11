from django.contrib.auth.backends import ModelBackend
from django.contrib.auth import get_user_model
from django.contrib import messages
from .models import BlacklistedPAN

User = get_user_model()


class BlacklistCheckBackend(ModelBackend):
    """
    Custom authentication backend that prevents blacklisted users from logging in.
    This backend checks if a user is blacklisted or deactivated before allowing login.
    """
    
    def authenticate(self, request, username=None, password=None, **kwargs):
        """
        Authenticate user with blacklist checking.
        """
        # First, use the default authentication
        user = super().authenticate(request, username, password, **kwargs)
        
        if user is None:
            return None
        
        # Check if user is blacklisted
        if user.is_blacklisted:
            if request:
                messages.error(request, 
                    "Your account has been permanently suspended. "
                    "Please contact support if you believe this is an error."
                )
            return None
        
        # Check if user account is deactivated
        if not user.is_active:
            if request:
                messages.error(request, 
                    "Your account has been deactivated. "
                    "Please contact support for assistance."
                )
            return None
        
        # Additional check: verify PAN is not in blacklist
        # This prevents users who might have been blacklisted after their last login
        user_pan = user.professional_pan_number or user.pan_number
        if user_pan and BlacklistedPAN.is_pan_blacklisted(user_pan):
            # If PAN is blacklisted but user account isn't marked as blacklisted,
            # update the user account to reflect the blacklist status
            user.is_blacklisted = True
            user.is_active = False
            user.blacklist_reason = "PAN number is permanently blacklisted"
            user.save()
            
            if request:
                messages.error(request, 
                    "Your account has been permanently suspended due to blacklisted credentials. "
                    "Please contact support if you believe this is an error."
                )
            return None
        
        return user
    
    def get_user(self, user_id):
        """
        Get user by ID with blacklist checking.
        """
        try:
            user = User.objects.get(pk=user_id)
            
            # Additional security check during session validation
            if user.is_blacklisted or not user.is_active:
                return None
                
            return user
        except User.DoesNotExist:
            return None


class SecureLoginMiddleware:
    """
    Middleware to ensure blacklisted users are logged out if they somehow get through.
    This provides an additional layer of security.
    """
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        # Check if user is authenticated and blacklisted
        if request.user.is_authenticated:
            if request.user.is_blacklisted or not request.user.is_active:
                from django.contrib.auth import logout
                logout(request)
                messages.error(request, 
                    "Your session has been terminated due to account suspension."
                )
        
        response = self.get_response(request)
        return response
