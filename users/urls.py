from django.urls import path
from . import api_views, views

app_name = 'users'

urlpatterns = [
    # API endpoints for real-time validation
    path('api/validate-pan/', api_views.validate_pan, name='validate_pan'),
    path('api/validate-aadhar/', api_views.validate_aadhar, name='validate_aadhar'),
    
    # Team management API endpoints
    path('api/add-team-member/', api_views.add_team_member, name='add_team_member'),
    path('api/get-team-members/', api_views.get_team_members, name='get_team_members'),
    path('api/regenerate-temp-password/', api_views.regenerate_temp_password, name='regenerate_temp_password'),
    path('api/delete-team-member/', api_views.delete_team_member, name='delete_team_member'),
    
    # Subprofessional onboarding
    path('onboarding/', views.subprofessional_onboarding, name='subprofessional_onboarding'),
    
    # Password management
    path('change-password/', views.change_password, name='change_password'),
]
