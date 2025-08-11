from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.html import format_html
from .models import User

# Custom Admin Filters
class AvailabilityFilter(admin.SimpleListFilter):
    title = 'Professional Availability'
    parameter_name = 'availability'
    
    def lookups(self, request, model_admin):
        return (
            ('yes', 'Available (Yes)'),
            ('no', 'Not Available (No)'),
        )
    
    def queryset(self, request, queryset):
        if self.value() == 'yes':
            return queryset.filter(role='professional', professional_availability=True)
        if self.value() == 'no':
            return queryset.filter(role='professional', professional_availability=False)
        return queryset

class WorkloadFilter(admin.SimpleListFilter):
    title = 'Professional Workload'
    parameter_name = 'workload'
    
    def lookups(self, request, model_admin):
        return (
            ('free', 'Free (<5 tasks)'),
            ('busy', 'Busy (≥5 tasks)'),
            ('light', 'Light (1-2 tasks)'),
            ('moderate', 'Moderate (3-4 tasks)'),
            ('heavy', 'Heavy (≥5 tasks)'),
        )
    
    def queryset(self, request, queryset):
        if self.value() == 'free':
            # Filter professionals with less than 5 active tasks
            from tasks.models import Task
            professional_ids = []
            for user in queryset.filter(role='professional'):
                if user.is_free():
                    professional_ids.append(user.id)
            return queryset.filter(id__in=professional_ids)
        elif self.value() == 'busy':
            # Filter professionals with 5 or more active tasks
            from tasks.models import Task
            professional_ids = []
            for user in queryset.filter(role='professional'):
                if user.is_busy():
                    professional_ids.append(user.id)
            return queryset.filter(id__in=professional_ids)
        elif self.value() in ['light', 'moderate', 'heavy']:
            from tasks.models import Task
            professional_ids = []
            for user in queryset.filter(role='professional'):
                status = user.get_workload_status().lower()
                if status == self.value():
                    professional_ids.append(user.id)
            return queryset.filter(id__in=professional_ids)
        return queryset

@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('username', 'email', 'phone', 'role', 'specialization', 'is_verified', 'code', 'assigned_tasks_count', 'availability_status', 'workload_status', 'created_at')
    list_filter = ('role', 'specialization', 'is_verified', 'is_blacklisted', 'is_staff', 'is_active', AvailabilityFilter, WorkloadFilter)
    search_fields = ('username', 'email', 'phone', 'pan_number', 'aadhar_number', 'code', 'qualification', 'license_number')
    ordering = ('-created_at',)
    
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Client Information', {
            'fields': ('phone', 'role', 'pan_number', 'aadhar_number', 'is_verified', 'code')
        }),
        ('Professional Information', {
            'fields': ('specialization', 'experience_years', 'qualification', 'license_number', 'professional_availability', 'max_concurrent_tasks'),
            'classes': ('collapse',),
        }),
    )
    
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ('Basic Information', {
            'fields': ('phone', 'role', 'pan_number', 'aadhar_number')
        }),
        ('Professional Information', {
            'fields': ('specialization', 'experience_years', 'qualification', 'license_number'),
            'classes': ('collapse',),
        }),
    )
    
    actions = ['verify_users', 'unverify_users']
    
    def assigned_tasks_count(self, obj):
        """Display number of assigned tasks for professionals"""
        if obj.role == 'professional':
            count = obj.get_active_tasks_count()
            if count == 0:
                return format_html('<span style="color: green;">0 tasks</span>')
            elif count < 3:
                return format_html('<span style="color: blue;">{} tasks</span>', count)
            elif count < 5:
                return format_html('<span style="color: orange;">{} tasks</span>', count)
            else:
                return format_html('<span style="color: red;">{} tasks</span>', count)
        return '-'
    assigned_tasks_count.short_description = 'Active Tasks'
    assigned_tasks_count.admin_order_field = 'assigned_tasks'
    
    def availability_status(self, obj):
        """Display availability status with Yes/No format"""
        if obj.role == 'professional':
            if obj.professional_availability:
                return format_html('<span style="color: green; font-weight: bold;">✓ Yes</span>')
            else:
                return format_html('<span style="color: red; font-weight: bold;">✗ No</span>')
        return '-'
    availability_status.short_description = 'Available'
    availability_status.admin_order_field = 'professional_availability'
    
    def workload_status(self, obj):
        """Display workload status for professionals"""
        if obj.role == 'professional':
            status = obj.get_workload_status()
            if status == 'Light':
                return format_html('<span style="color: green; font-weight: bold;">{}</span>', status)
            elif status == 'Moderate':
                return format_html('<span style="color: orange; font-weight: bold;">{}</span>', status)
            elif status == 'Heavy':
                return format_html('<span style="color: red; font-weight: bold;">{}</span>', status)
            else:
                return status
        return '-'
    workload_status.short_description = 'Workload'
    
    def verify_users(self, request, queryset):
        updated = queryset.update(is_verified=True)
        self.message_user(request, f'{updated} users were successfully verified.')
    verify_users.short_description = "Mark selected users as verified"
    
    def unverify_users(self, request, queryset):
        updated = queryset.update(is_verified=False)
        self.message_user(request, f'{updated} users were marked as unverified.')
    unverify_users.short_description = "Mark selected users as unverified"
