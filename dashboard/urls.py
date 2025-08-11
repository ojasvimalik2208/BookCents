from django.urls import path
from . import views
from . import analytics_views

urlpatterns = [
    path('', views.home, name='home'),
    path('register/', views.register, name='register'),
    path('register-professional/', views.register_professional, name='register_professional'),
    path('dashboard/', views.dashboard, name='dashboard'),
    path('admin-dashboard/', views.admin_dashboard, name='admin_dashboard'),
    path('admin-dashboard-vue-black-preview/', views.admin_dashboard_vue_black_preview, name='admin_dashboard_vue_black_preview'),
    path('create-task/', views.create_task, name='create_task'),
    path('task/<str:task_id>/', views.task_detail, name='task_detail'),
    path('task/<str:task_id>/update-status/', views.update_task_status, name='update_task_status'),
    path('task/<str:task_id>/add-comment/', views.add_comment, name='add_comment'),
    path('verify-user/<int:user_id>/', views.verify_user, name='verify_user'),
    path('logout/', views.custom_logout, name='logout'),
    
    # Analytics URLs
    path('analytics/', analytics_views.analytics_dashboard, name='analytics_dashboard'),
    path('analytics/live-metrics/', analytics_views.live_metrics, name='live_metrics'),
    path('analytics/activity-feed/', analytics_views.user_activity_feed, name='user_activity_feed'),
    path('analytics/task-analytics/', analytics_views.task_analytics, name='task_analytics'),
    path('analytics/performance-report/', analytics_views.performance_report, name='performance_report'),
    path('analytics/export/', analytics_views.export_report, name='export_report'),
    
    # Admin Management URLs
    path('admin-panel/documents/', views.admin_document_verification, name='admin_document_verification'),
    path('admin-panel/verify-document/<int:document_id>/', views.verify_document, name='verify_document'),
    path('admin-panel/users/', views.admin_user_management, name='admin_user_management'),
    path('admin-panel/blacklist-user/<int:user_id>/', views.blacklist_user, name='blacklist_user'),
    path('admin-panel/task-assignment/', views.admin_task_assignment, name='admin_task_assignment'),
    path('admin-panel/assign-task/<str:task_id>/', views.assign_task_to_professional, name='assign_task_to_professional'),
    path('admin-panel/unassign-task/<str:task_id>/', views.unassign_task, name='unassign_task'),
    
    # Admin Dashboard API Endpoints
    path('admin-panel/api/clients/', views.admin_get_clients_data, name='admin_get_clients_data'),
    path('admin-panel/api/professionals/', views.admin_get_professionals_data, name='admin_get_professionals_data'),
    path('admin-panel/api/tasks/', views.admin_get_tasks_data, name='admin_get_tasks_data'),
    path('admin-panel/api/verify-user/', views.admin_verify_user, name='admin_verify_user'),
    path('admin-panel/api/toggle-blacklist/', views.admin_toggle_blacklist, name='admin_toggle_blacklist'),
    path('admin-panel/api/notifications/', views.admin_get_notifications, name='admin_get_notifications'),
    path('admin-panel/api/mark-notification-read/', views.admin_mark_notification_read, name='admin_mark_notification_read'),
    path('admin-panel/api/verify-user/<int:user_id>/', views.admin_verify_user, name='admin_verify_user'),
    path('admin-panel/api/blacklist-user/<int:user_id>/', views.admin_blacklist_user, name='admin_blacklist_user'),
    
    # Professional Rating URLs
    path('ratings/', views.professional_ratings_view, name='professional_ratings'),
    path('rate-professional/<str:task_id>/', views.rate_professional, name='rate_professional'),
    
    # Task Assignment URLs
    path('admin/trigger-assignment/', views.trigger_task_assignment, name='trigger_task_assignment'),
    
    # API endpoints
    path('api/check-username/', views.check_username_availability, name='check_username_availability'),
    
    # HTMX endpoints
    path('htmx/task/<str:task_id>/quick-update/', views.quick_task_update, name='quick_task_update'),
    path('logout/', views.custom_logout, name='logout'),
]
