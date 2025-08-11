from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone
import uuid

class User(AbstractUser):
    ROLE_CHOICES = [
        ('client', 'Client'),
        ('professional', 'Professional'),
        ('subprofessional', 'Sub-Professional'),
        ('admin', 'Admin'),
    ]
    
    SPECIALIZATION_CHOICES = [
        ('property', 'Property Services'),
        ('tax', 'Tax Filing & Advisory'),
        ('legal', 'Legal Consulting'),
        ('investment', 'Investment Advisory'),
        ('all', 'All Services'),
    ]
    
    # Name fields
    first_name = models.CharField(max_length=50, help_text="First name (required)")
    middle_name = models.CharField(max_length=50, blank=True, null=True, help_text="Middle name (optional)")
    last_name = models.CharField(max_length=50, help_text="Last name (required)")
    
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='client')
    phone = models.CharField(max_length=15, unique=True)
    
    # Client-specific fields (PAN/Aadhar optional for clients)
    pan_number = models.CharField(max_length=10, blank=True, null=True)
    aadhar_number = models.CharField(max_length=12, blank=True, null=True)
    is_verified = models.BooleanField(default=False)
    
    # Professional-specific mandatory fields (PAN/Aadhar required for professionals and subprofessionals)
    professional_pan_number = models.CharField(max_length=10, blank=True, null=True, unique=True, help_text="PAN number (mandatory for professionals)")
    professional_aadhar_number = models.CharField(max_length=12, blank=True, null=True, unique=True, help_text="Aadhar number (mandatory for professionals)")
    
    # Professional-specific fields
    code = models.CharField(max_length=10, blank=True, null=True, unique=True)
    specialization = models.CharField(max_length=50, choices=SPECIALIZATION_CHOICES, blank=True, null=True)
    experience_years = models.PositiveIntegerField(blank=True, null=True)
    qualification = models.CharField(max_length=200, blank=True, null=True)
    license_number = models.CharField(max_length=100, blank=True, null=True, unique=True)
    professional_availability = models.BooleanField(default=True, help_text="Professional is available for task assignments")
    max_concurrent_tasks = models.PositiveIntegerField(default=5)  # for professionals
    
    # Team management fields
    main_professional = models.ForeignKey('self', on_delete=models.CASCADE, null=True, blank=True, 
                                         related_name='team_members', 
                                         help_text="Main professional for subprofessionals")
    is_team_lead = models.BooleanField(default=False, help_text="Can this professional manage a team")
    
    # Temporary password and onboarding fields
    has_temporary_password = models.BooleanField(default=False, help_text="User has a temporary password")
    temporary_password = models.CharField(max_length=20, blank=True, null=True, help_text="Temporary password for first login")
    temp_password_expires_at = models.DateTimeField(null=True, blank=True, help_text="Temporary password expiry timestamp")
    profile_completed = models.BooleanField(default=False, help_text="Profile details completed after first login")
    details_verified_by_superior = models.BooleanField(default=False, help_text="Details verified by main professional")
    
    # Blacklisting and admin management fields
    is_blacklisted = models.BooleanField(default=False, help_text="User is blacklisted by admin")
    blacklist_reason = models.TextField(blank=True, null=True, help_text="Reason for blacklisting")
    blacklisted_by = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='blacklisted_users')
    blacklisted_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def get_average_rating(self):
        """Calculate average rating for professionals"""
        if self.role != 'professional':
            return None
        ratings = self.received_ratings.all()
        if not ratings.exists():
            return None
        return round(sum(r.rating for r in ratings) / ratings.count(), 1)
    
    def get_total_ratings(self):
        """Get total number of ratings for professionals"""
        if self.role != 'professional':
            return 0
        return self.received_ratings.count()
    
    def get_active_tasks_count(self):
        """Get count of active tasks assigned to this professional"""
        if self.role != 'professional':
            return 0
        from tasks.models import Task
        return Task.objects.filter(
            professional=self,
            status__in=['initiated', 'docs_received', 'in_progress']
        ).count()
    
    def is_free(self):
        """Check if professional is free (has less than 5 active tasks)"""
        if self.role != 'professional':
            return False
        return self.get_active_tasks_count() < 5
    
    def is_busy(self):
        """Check if professional is busy (has 5 or more active tasks)"""
        if self.role != 'professional':
            return False
        return self.get_active_tasks_count() >= 5
    
    def get_workload_status(self):
        """Get workload status as string"""
        if self.role not in ['professional', 'subprofessional']:
            return 'N/A'
        active_count = self.get_active_tasks_count()
        if active_count < 3:
            return 'Light'
        elif active_count < 5:
            return 'Moderate'
        else:
            return 'Heavy'
    
    def can_manage_team(self):
        """Check if user can manage a team (only main professionals)"""
        return self.role == 'professional' and self.is_team_lead
    
    def is_subprofessional(self):
        """Check if user is a subprofessional"""
        return self.role == 'subprofessional'
    
    def get_team_members(self):
        """Get all team members for main professionals"""
        if not self.can_manage_team():
            return User.objects.none()
        return self.team_members.all()
    
    def get_main_professional(self):
        """Get main professional for subprofessionals"""
        return self.main_professional
    
    def needs_profile_completion(self):
        """Check if user needs to complete profile (subprofessionals on first login)"""
        return (self.has_temporary_password and 
                not self.profile_completed and 
                self.role == 'subprofessional')
    
    def generate_temporary_password(self):
        """Generate a temporary password for subprofessionals with 24-hour expiry"""
        import secrets
        import string
        from django.utils import timezone
        from datetime import timedelta
        
        alphabet = string.ascii_letters + string.digits
        temp_password = ''.join(secrets.choice(alphabet) for _ in range(12))
        self.temporary_password = temp_password
        self.has_temporary_password = True
        self.temp_password_expires_at = timezone.now() + timedelta(hours=24)
        return temp_password
    
    def is_temp_password_expired(self):
        """Check if temporary password has expired"""
        if not self.has_temporary_password or not self.temp_password_expires_at:
            return False
        from django.utils import timezone
        return timezone.now() > self.temp_password_expires_at
    
    def get_temp_password_time_remaining(self):
        """Get time remaining for temporary password in hours"""
        if not self.has_temporary_password or not self.temp_password_expires_at:
            return None
        from django.utils import timezone
        remaining = self.temp_password_expires_at - timezone.now()
        if remaining.total_seconds() <= 0:
            return 0
        return round(remaining.total_seconds() / 3600, 1)  # Return hours with 1 decimal
    
    def regenerate_temporary_password(self):
        """Regenerate temporary password with new 24-hour expiry"""
        return self.generate_temporary_password()
    
    def requires_professional_fields(self):
        """Check if user requires professional fields (PAN, Aadhar)"""
        return self.role in ['professional', 'subprofessional']
    
    def save(self, *args, **kwargs):
        if not self.code:
            # Generate unique code based on role
            if self.role == 'client':
                prefix = 'CL'
            elif self.role == 'professional':
                prefix = 'PR'
            elif self.role == 'subprofessional':
                prefix = 'SP'
            else:
                prefix = 'AD'
            
            # Find next available number
            existing_codes = User.objects.filter(code__startswith=prefix).values_list('code', flat=True)
            numbers = [int(code[2:]) for code in existing_codes if code[2:].isdigit()]
            next_number = max(numbers) + 1 if numbers else 1
            self.code = f"{prefix}{next_number:04d}"
        
        # Set team lead status for main professionals
        if self.role == 'professional' and not hasattr(self, '_skip_team_lead_update'):
            self.is_team_lead = True
        elif self.role == 'subprofessional':
            self.is_team_lead = False
        
        super().save(*args, **kwargs)
    
    def __str__(self):
        if self.role == 'professional' and self.code:
            return f"{self.code} - {self.username}"
        return f"{self.username} ({self.role})"
    
    class Meta:
        db_table = 'auth_user'


class Notification(models.Model):
    """Model for admin notifications about system activities"""
    
    NOTIFICATION_TYPES = [
        ('task_created', 'New Task Created'),
        ('user_registered', 'New User Registered'),
        ('subprofessional_added', 'Subprofessional Added'),
        ('task_completed', 'Task Completed'),
        ('user_verified', 'User Verified'),
        ('user_blacklisted', 'User Blacklisted'),
        ('assignment_changed', 'Task Assignment Changed'),
        ('document_uploaded', 'Document Uploaded'),
        ('system_alert', 'System Alert'),
    ]
    
    PRIORITY_LEVELS = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ]
    
    # Core notification fields
    notification_type = models.CharField(max_length=30, choices=NOTIFICATION_TYPES)
    title = models.CharField(max_length=200, help_text="Brief notification title")
    message = models.TextField(help_text="Detailed notification message")
    priority = models.CharField(max_length=10, choices=PRIORITY_LEVELS, default='medium')
    
    # Related objects
    related_user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True,
                                   related_name='notifications_about',
                                   help_text="User this notification is about")
    related_task_id = models.CharField(max_length=20, null=True, blank=True,
                                     help_text="Task ID if notification is task-related")
    
    # Admin interaction
    is_read = models.BooleanField(default=False, help_text="Has admin read this notification")
    is_archived = models.BooleanField(default=False, help_text="Is notification archived")
    read_at = models.DateTimeField(null=True, blank=True, help_text="When admin read the notification")
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(null=True, blank=True, help_text="When notification expires (optional)")
    
    # Additional data (JSON field for flexible data storage)
    additional_data = models.JSONField(default=dict, blank=True,
                                     help_text="Additional data for the notification")
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['notification_type', 'created_at']),
            models.Index(fields=['is_read', 'created_at']),
            models.Index(fields=['priority', 'created_at']),
        ]
    
    def __str__(self):
        return f"{self.get_notification_type_display()}: {self.title}"
    
    def mark_as_read(self):
        """Mark notification as read"""
        if not self.is_read:
            from django.utils import timezone
            self.is_read = True
            self.read_at = timezone.now()
            self.save(update_fields=['is_read', 'read_at'])
    
    def get_priority_badge_class(self):
        """Get Bootstrap badge class for priority"""
        priority_classes = {
            'low': 'bg-secondary',
            'medium': 'bg-info',
            'high': 'bg-warning',
            'urgent': 'bg-danger'
        }
        return priority_classes.get(self.priority, 'bg-secondary')
    
    def get_type_icon(self):
        """Get Bootstrap icon for notification type"""
        type_icons = {
            'task_created': 'bi-plus-circle',
            'user_registered': 'bi-person-plus',
            'subprofessional_added': 'bi-people',
            'task_completed': 'bi-check-circle',
            'user_verified': 'bi-shield-check',
            'user_blacklisted': 'bi-exclamation-triangle',
            'assignment_changed': 'bi-arrow-left-right',
            'document_uploaded': 'bi-file-earmark-arrow-up',
            'system_alert': 'bi-bell',
        }
        return type_icons.get(self.notification_type, 'bi-info-circle')
    
    def is_expired(self):
        """Check if notification has expired"""
        if not self.expires_at:
            return False
        from django.utils import timezone
        return timezone.now() > self.expires_at
    
    @classmethod
    def create_notification(cls, notification_type, title, message, related_user=None, 
                          related_task_id=None, priority='medium', additional_data=None):
        """Helper method to create notifications"""
        return cls.objects.create(
            notification_type=notification_type,
            title=title,
            message=message,
            related_user=related_user,
            related_task_id=related_task_id,
            priority=priority,
            additional_data=additional_data or {}
        )


class BlacklistedPAN(models.Model):
    """
    Model to track permanently blacklisted PAN numbers.
    This prevents banned users from creating new accounts with the same PAN.
    """
    pan_number = models.CharField(max_length=10, unique=True, help_text="Blacklisted PAN number")
    reason = models.TextField(help_text="Reason for blacklisting this PAN")
    blacklisted_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,
                                     related_name='pans_blacklisted',
                                     help_text="Admin who blacklisted this PAN")
    original_user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,
                                    related_name='original_pan_user',
                                    help_text="Original user who was blacklisted")
    blacklisted_at = models.DateTimeField(auto_now_add=True)
    
    # Additional tracking fields
    user_details = models.JSONField(default=dict, blank=True,
                                  help_text="Stored details of the original blacklisted user")
    attempts_blocked = models.PositiveIntegerField(default=0,
                                                 help_text="Number of signup attempts blocked")
    last_attempt_at = models.DateTimeField(null=True, blank=True,
                                         help_text="Last time someone tried to register with this PAN")
    
    class Meta:
        db_table = 'blacklisted_pans'
        ordering = ['-blacklisted_at']
        indexes = [
            models.Index(fields=['pan_number']),
            models.Index(fields=['blacklisted_at']),
        ]
    
    def __str__(self):
        return f"Blacklisted PAN: {self.pan_number}"
    
    def record_blocked_attempt(self):
        """Record a blocked signup attempt"""
        self.attempts_blocked += 1
        self.last_attempt_at = timezone.now()
        self.save(update_fields=['attempts_blocked', 'last_attempt_at'])
    
    @classmethod
    def is_pan_blacklisted(cls, pan_number):
        """Check if a PAN number is blacklisted"""
        return cls.objects.filter(pan_number=pan_number).exists()
    
    @classmethod
    def blacklist_pan(cls, pan_number, reason, blacklisted_by_user, original_user=None):
        """Add a PAN to the blacklist"""
        user_details = {}
        if original_user:
            user_details = {
                'username': original_user.username,
                'email': original_user.email,
                'phone': original_user.phone,
                'full_name': f"{original_user.first_name} {original_user.last_name}",
                'role': original_user.role,
                'blacklisted_at': timezone.now().isoformat()
            }
        
        blacklisted_pan, created = cls.objects.get_or_create(
            pan_number=pan_number,
            defaults={
                'reason': reason,
                'blacklisted_by': blacklisted_by_user,
                'original_user': original_user,
                'user_details': user_details
            }
        )
        return blacklisted_pan, created
