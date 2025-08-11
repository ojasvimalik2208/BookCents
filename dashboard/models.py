from django.db import models
from django.conf import settings
from django.utils import timezone
from datetime import datetime, timedelta
from django.db.models import Count, Avg, Q

class UserActivity(models.Model):
    """Track user activities for analytics"""
    ACTIVITY_TYPES = [
        ('login', 'User Login'),
        ('logout', 'User Logout'),
        ('task_created', 'Task Created'),
        ('task_updated', 'Task Updated'),
        ('comment_added', 'Comment Added'),
        ('document_uploaded', 'Document Uploaded'),
        ('status_changed', 'Status Changed'),
        ('profile_updated', 'Profile Updated'),
    ]
    
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    activity_type = models.CharField(max_length=20, choices=ACTIVITY_TYPES)
    description = models.TextField(blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)
    
    # Related objects for context
    task_id = models.CharField(max_length=15, blank=True, null=True)
    additional_data = models.JSONField(default=dict, blank=True)
    
    class Meta:
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['user', 'timestamp']),
            models.Index(fields=['activity_type', 'timestamp']),
        ]
    
    def __str__(self):
        return f"{self.user.username} - {self.get_activity_type_display()} at {self.timestamp}"

class SystemMetrics(models.Model):
    """Store daily system metrics for reporting"""
    date = models.DateField(unique=True)
    
    # User metrics
    total_users = models.IntegerField(default=0)
    new_users = models.IntegerField(default=0)
    active_users = models.IntegerField(default=0)
    verified_users = models.IntegerField(default=0)
    
    # Task metrics
    total_tasks = models.IntegerField(default=0)
    new_tasks = models.IntegerField(default=0)
    completed_tasks = models.IntegerField(default=0)
    in_progress_tasks = models.IntegerField(default=0)
    
    # Performance metrics
    avg_task_completion_time = models.FloatField(null=True, blank=True)  # in hours
    avg_response_time = models.FloatField(null=True, blank=True)  # in hours
    
    # Professional metrics
    total_professionals = models.IntegerField(default=0)
    active_professionals = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-date']
    
    def __str__(self):
        return f"Metrics for {self.date}"
    
    @classmethod
    def generate_daily_metrics(cls, date=None):
        """Generate metrics for a specific date"""
        if date is None:
            date = timezone.now().date()
        
        from users.models import User
        from tasks.models import Task
        
        # Calculate metrics
        total_users = User.objects.count()
        new_users = User.objects.filter(created_at__date=date).count()
        active_users = UserActivity.objects.filter(
            timestamp__date=date
        ).values('user').distinct().count()
        verified_users = User.objects.filter(is_verified=True).count()
        
        total_tasks = Task.objects.count()
        new_tasks = Task.objects.filter(created_at__date=date).count()
        completed_tasks = Task.objects.filter(status='completed').count()
        in_progress_tasks = Task.objects.filter(status='in_progress').count()
        
        total_professionals = User.objects.filter(role='professional').count()
        active_professionals = User.objects.filter(
            role='professional',
            assigned_tasks__updated_at__date=date
        ).distinct().count()
        
        # Calculate average completion time
        completed_tasks_with_time = Task.objects.filter(
            status='completed',
            updated_at__isnull=False
        )
        
        avg_completion_time = None
        if completed_tasks_with_time.exists():
            total_time = 0
            count = 0
            for task in completed_tasks_with_time:
                time_diff = task.updated_at - task.created_at
                total_time += time_diff.total_seconds() / 3600  # Convert to hours
                count += 1
            avg_completion_time = total_time / count if count > 0 else None
        
        # Create or update metrics
        metrics, created = cls.objects.update_or_create(
            date=date,
            defaults={
                'total_users': total_users,
                'new_users': new_users,
                'active_users': active_users,
                'verified_users': verified_users,
                'total_tasks': total_tasks,
                'new_tasks': new_tasks,
                'completed_tasks': completed_tasks,
                'in_progress_tasks': in_progress_tasks,
                'avg_task_completion_time': avg_completion_time,
                'total_professionals': total_professionals,
                'active_professionals': active_professionals,
            }
        )
        
        return metrics

class TaskPerformance(models.Model):
    """Track task performance metrics"""
    task = models.OneToOneField('tasks.Task', on_delete=models.CASCADE, related_name='performance')
    
    # Time tracking
    assigned_at = models.DateTimeField(null=True, blank=True)
    first_response_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    # Metrics
    response_time_hours = models.FloatField(null=True, blank=True)
    completion_time_hours = models.FloatField(null=True, blank=True)
    
    # Quality metrics
    client_satisfaction = models.IntegerField(null=True, blank=True)  # 1-5 rating
    professional_rating = models.IntegerField(null=True, blank=True)  # 1-5 rating
    
    # Interaction metrics
    total_comments = models.IntegerField(default=0)
    total_documents = models.IntegerField(default=0)
    status_changes = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def calculate_metrics(self):
        """Calculate and update performance metrics"""
        if self.task.professional and self.assigned_at:
            # Calculate response time
            first_comment = self.task.comments.filter(
                user=self.task.professional
            ).first()
            
            if first_comment and self.assigned_at:
                response_time = first_comment.timestamp - self.assigned_at
                self.response_time_hours = response_time.total_seconds() / 3600
                self.first_response_at = first_comment.timestamp
        
        # Calculate completion time
        if self.task.status == 'completed' and self.task.created_at:
            completion_time = self.task.updated_at - self.task.created_at
            self.completion_time_hours = completion_time.total_seconds() / 3600
            self.completed_at = self.task.updated_at
        
        # Update interaction metrics
        self.total_comments = self.task.comments.count()
        self.total_documents = self.task.documents.count()
        
        # Count status changes from activity log
        self.status_changes = UserActivity.objects.filter(
            task_id=self.task.task_id,
            activity_type='status_changed'
        ).count()
        
        self.save()
    
    def __str__(self):
        return f"Performance metrics for {self.task.task_id}"
