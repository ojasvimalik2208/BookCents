from django.db import models
from django.conf import settings
import uuid
from datetime import datetime

class Task(models.Model):
    TASK_TYPE_CHOICES = [
        ('property', 'Property Assistance'),
        ('tax', 'Tax Filing'),
        ('legal', 'Legal Consulting'),
        ('investment', 'Investment Advisory'),
    ]
    
    STATUS_CHOICES = [
        ('initiated', 'Initiated'),
        ('docs_received', 'Documents Received'),
        ('in_progress', 'In Progress'),
        ('deliverables_ready', 'Deliverables Ready'),
        ('completed', 'Completed'),
    ]
    
    task_id = models.CharField(max_length=15, unique=True, editable=False)
    client = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='client_tasks')
    professional = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_tasks')
    task_type = models.CharField(max_length=30, choices=TASK_TYPE_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='initiated')
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    due_date = models.DateTimeField(null=True, blank=True)
    
    def save(self, *args, **kwargs):
        if not self.task_id:
            # Generate unique task ID: T2025-001 format
            year = datetime.now().year
            count = Task.objects.filter(task_id__startswith=f'T{year}').count() + 1
            self.task_id = f'T{year}-{count:03d}'
        super().save(*args, **kwargs)
    
    def get_progress_percentage(self):
        status_progress = {
            'initiated': 20,
            'docs_received': 40,
            'in_progress': 60,
            'deliverables_ready': 80,
            'completed': 100,
        }
        return status_progress.get(self.status, 0)
    
    def __str__(self):
        return f"{self.task_id} - {self.get_task_type_display()}"
    
    class Meta:
        ordering = ['-created_at']

class Document(models.Model):
    VERIFICATION_STATUS_CHOICES = [
        ('pending', 'Pending Verification'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('requires_resubmission', 'Requires Resubmission'),
    ]
    
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='documents')
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    file = models.FileField(upload_to='documents/%Y/%m/')
    filename = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    
    # Admin verification fields
    verification_status = models.CharField(max_length=25, choices=VERIFICATION_STATUS_CHOICES, default='pending')
    verified_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='verified_documents')
    verified_at = models.DateTimeField(null=True, blank=True)
    admin_feedback = models.TextField(blank=True, null=True, help_text="Admin feedback for document verification")
    
    def __str__(self):
        return f"{self.filename} - {self.task.task_id} ({self.get_verification_status_display()})"
    
    class Meta:
        ordering = ['-uploaded_at']

class Comment(models.Model):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    content = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)
    is_internal = models.BooleanField(default=True)  # For future external comments
    
    def get_user_display_name(self):
        """Return appropriate display name based on user role and privacy settings"""
        if self.user.role == 'professional':
            return "Your Assigned Professional"
        elif self.user.role == 'admin':
            return "Support Team"
        else:
            return "You"
    
    def __str__(self):
        return f"Comment by {self.user.username} on {self.task.task_id}"
    
    class Meta:
        ordering = ['timestamp']

class ProfessionalRating(models.Model):
    """Model for clients to rate professionals after task completion"""
    RATING_CHOICES = [
        (1, '1 Star - Poor'),
        (2, '2 Stars - Fair'),
        (3, '3 Stars - Good'),
        (4, '4 Stars - Very Good'),
        (5, '5 Stars - Excellent'),
    ]
    
    task = models.OneToOneField(Task, on_delete=models.CASCADE, related_name='rating')
    client = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='given_ratings')
    professional = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='received_ratings')
    rating = models.IntegerField(choices=RATING_CHOICES)
    feedback = models.TextField(blank=True, null=True, help_text="Optional feedback about the professional's work")
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.rating} stars for {self.professional.code} by {self.client.code} (Task: {self.task.task_id})"
    
    class Meta:
        ordering = ['-created_at']
        unique_together = ['task', 'client']  # One rating per task per client
